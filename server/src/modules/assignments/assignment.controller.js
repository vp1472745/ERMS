import Assignment from './assignment.model.js';
import Submission from '../submissions/submission.model.js';
import Product from '../products/product.model.js';
import Notification from '../notifications/notification.model.js';
import { sendSuccess, sendError } from '../../utils/apiResponse.js';

// Helper to notify assigned team members
async function notifyAssignees(assignment, io) {
  if (!assignment.assignedTo || assignment.assignedTo.length === 0) return;

  const notifications = assignment.assignedTo.map((memberId) => ({
    recipient: memberId,
    type: 'assignment',
    title: 'New Research Assignment',
    body: `You have been assigned "${assignment.title}" (Target: ${assignment.expectedDesigns} designs).`,
    referenceId: assignment._id,
    referenceModel: 'Assignment',
  }));

  await Notification.insertMany(notifications);

  if (io) {
    assignment.assignedTo.forEach((memberId) => {
      io.to(`user:${memberId}`).emit('new_notification', {
        title: 'New Research Assignment',
        type: 'assignment',
      });
    });
  }
}

// POST /api/assignments (Admin)
export async function createAssignment(req, res, next) {
  try {
    const {
      title,
      objective,
      category,
      instructions,
      expectedDesigns,
      requiredFields,
      dueDate,
      assignedTo,
      status,
    } = req.body;

    if (!title || !category || !instructions || !expectedDesigns || !dueDate) {
      return sendError(res, 400, 'Please fill in all required assignment fields.');
    }

    const assignmentStatus = status === 'published' ? 'published' : 'draft';

    const assignment = await Assignment.create({
      title: title.trim(),
      objective: objective ? objective.trim() : '',
      category,
      instructions: instructions.trim(),
      expectedDesigns: Number(expectedDesigns),
      requiredFields: requiredFields && requiredFields.length ? requiredFields : undefined,
      dueDate,
      assignedTo: assignedTo || [],
      status: assignmentStatus,
      createdBy: req.user._id,
      activityLog: [
        {
          action: assignmentStatus === 'published' ? 'created_and_published' : 'created_draft',
          by: req.user._id,
          note: `Assignment created with status ${assignmentStatus}`,
        },
      ],
    });

    if (assignmentStatus === 'published') {
      await notifyAssignees(assignment, req.app.get('io'));
    }

    const populated = await Assignment.findById(assignment._id)
      .populate('category', 'name')
      .populate('assignedTo', 'name email');

    return sendSuccess(res, 201, 'Assignment created successfully', { assignment: populated });
  } catch (error) {
    next(error);
  }
}

// GET /api/assignments (Admin: all; Member: only their own non-draft assignments)
export async function getAssignments(req, res, next) {
  try {
    const isAdmin = req.user.role === 'admin';
    const filter = {};

    if (!isAdmin) {
      filter.assignedTo = req.user._id;
      filter.status = { $ne: 'draft' };
    } else if (req.query.status) {
      filter.status = req.query.status;
    }

    const assignments = await Assignment.find(filter)
      .populate('category', 'name')
      .populate('assignedTo', 'name email isActive')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });

    const result = await Promise.all(
      assignments.map(async (assignment) => {
        const obj = assignment.toObject();

        if (isAdmin) {
          const submissions = await Submission.find({ assignment: assignment._id }).populate(
            'member',
            'name email'
          );

          const memberProgress = await Promise.all(
            assignment.assignedTo.map(async (member) => {
              const sub = submissions.find(
                (s) => s.member && s.member._id.toString() === member._id.toString()
              );
              const productCount = sub
                ? await Product.countDocuments({ submission: sub._id })
                : 0;

              return {
                memberId: member._id,
                memberName: member.name,
                memberEmail: member.email,
                submissionId: sub ? sub._id : null,
                submissionStatus: sub ? sub.status : 'not_started',
                submittedAt: sub ? sub.submittedAt : null,
                productCount,
                expectedDesigns: assignment.expectedDesigns,
              };
            })
          );

          obj.memberProgress = memberProgress;
        } else {
          const mySub = await Submission.findOne({
            assignment: assignment._id,
            member: req.user._id,
          });
          const myProductCount = mySub
            ? await Product.countDocuments({ submission: mySub._id })
            : 0;

          obj.mySubmission = mySub
            ? {
                _id: mySub._id,
                status: mySub.status,
                submittedAt: mySub.submittedAt,
                reviewComment: mySub.reviewComment,
              }
            : null;
          obj.myProductCount = myProductCount;
        }

        return obj;
      })
    );

    return sendSuccess(res, 200, 'Assignments fetched', { assignments: result });
  } catch (error) {
    next(error);
  }
}

// GET /api/assignments/:id
export async function getAssignmentById(req, res, next) {
  try {
    const assignment = await Assignment.findById(req.params.id)
      .populate('category', 'name')
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name');

    if (!assignment) {
      return sendError(res, 404, 'Assignment not found.');
    }

    if (req.user.role === 'team_member') {
      const isAssigned = assignment.assignedTo.some(
        (m) => m._id.toString() === req.user._id.toString()
      );
      if (!isAssigned || assignment.status === 'draft') {
        return sendError(res, 403, 'You do not have access to this assignment.');
      }

      const mySubmission = await Submission.findOne({
        assignment: assignment._id,
        member: req.user._id,
      });
      const myProducts = mySubmission
        ? await Product.find({ submission: mySubmission._id }).populate('category', 'name')
        : [];

      return sendSuccess(res, 200, 'Assignment fetched', {
        assignment,
        mySubmission,
        myProducts,
      });
    }

    const submissions = await Submission.find({ assignment: assignment._id }).populate(
      'member',
      'name email'
    );

    const memberProgress = await Promise.all(
      assignment.assignedTo.map(async (member) => {
        const sub = submissions.find(
          (s) => s.member && s.member._id.toString() === member._id.toString()
        );
        const productCount = sub
          ? await Product.countDocuments({ submission: sub._id })
          : 0;

        return {
          member,
          submission: sub || null,
          productCount,
        };
      })
    );

    return sendSuccess(res, 200, 'Assignment fetched', {
      assignment,
      memberProgress,
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/assignments/:id (Admin edits assignment)
export async function updateAssignment(req, res, next) {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return sendError(res, 404, 'Assignment not found.');
    }

    const oldStatus = assignment.status;
    const oldAssignees = assignment.assignedTo.map((id) => id.toString());

    const {
      title,
      objective,
      category,
      instructions,
      expectedDesigns,
      dueDate,
      assignedTo,
      status,
    } = req.body;

    if (title) assignment.title = title.trim();
    if (objective !== undefined) assignment.objective = objective.trim();
    if (category) assignment.category = category;
    if (instructions) assignment.instructions = instructions.trim();
    if (expectedDesigns) assignment.expectedDesigns = Number(expectedDesigns);
    if (dueDate) assignment.dueDate = dueDate;
    if (assignedTo) assignment.assignedTo = assignedTo;
    if (status) assignment.status = status;

    assignment.activityLog.push({
      action: 'updated',
      by: req.user._id,
      note: `Assignment updated (status: ${assignment.status})`,
    });

    await assignment.save();

    if (oldStatus === 'draft' && assignment.status === 'published') {
      await notifyAssignees(assignment, req.app.get('io'));
    } else if (assignment.status !== 'draft' && assignedTo) {
      const newlyAdded = assignedTo.filter((id) => !oldAssignees.includes(id.toString()));
      if (newlyAdded.length > 0) {
        const notifications = newlyAdded.map((memberId) => ({
          recipient: memberId,
          type: 'assignment',
          title: 'New Research Assignment',
          body: `You have been assigned "${assignment.title}".`,
          referenceId: assignment._id,
          referenceModel: 'Assignment',
        }));
        await Notification.insertMany(notifications);

        const io = req.app.get('io');
        if (io) {
          newlyAdded.forEach((memberId) => {
            io.to(`user:${memberId}`).emit('new_notification', {
              title: 'New Research Assignment',
              type: 'assignment',
            });
          });
        }
      }
    }

    const populated = await Assignment.findById(assignment._id)
      .populate('category', 'name')
      .populate('assignedTo', 'name email');

    return sendSuccess(res, 200, 'Assignment updated', { assignment: populated });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/assignments/:id/status (Admin changes assignment status)
export async function updateAssignmentStatus(req, res, next) {
  try {
    const { status } = req.body;
    const validStatuses = ['draft', 'published', 'in_progress', 'completed', 'cancelled'];

    if (!validStatuses.includes(status)) {
      return sendError(res, 400, 'Invalid assignment status.');
    }

    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return sendError(res, 404, 'Assignment not found.');
    }

    const previousStatus = assignment.status;
    assignment.status = status;
    assignment.activityLog.push({
      action: 'status_changed',
      by: req.user._id,
      note: `Status changed from ${previousStatus} to ${status}`,
    });

    await assignment.save();

    if (previousStatus === 'draft' && status === 'published') {
      await notifyAssignees(assignment, req.app.get('io'));
    }

    return sendSuccess(res, 200, `Assignment status updated to ${status}`, { assignment });
  } catch (error) {
    next(error);
  }
}
