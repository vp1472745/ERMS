import Submission from './submission.model.js';
import Assignment from '../assignments/assignment.model.js';
import Product from '../products/product.model.js';
import Notification from '../notifications/notification.model.js';
import User from '../users/user.model.js';
import { sendSuccess, sendError } from '../../utils/apiResponse.js';

// POST /api/submissions/draft (Team Member gets or creates their draft submission for an assignment)
export async function getOrCreateDraft(req, res, next) {
  try {
    const { assignmentId } = req.body;

    if (!assignmentId) {
      return sendError(res, 400, 'Assignment ID is required.');
    }

    const assignment = await Assignment.findById(assignmentId);
    if (!assignment || assignment.status === 'draft' || assignment.status === 'cancelled') {
      return sendError(res, 404, 'Active assignment not found.');
    }

    const isAssigned = assignment.assignedTo.some(
      (id) => id.toString() === req.user._id.toString()
    );
    if (!isAssigned) {
      return sendError(res, 403, 'You are not assigned to this task.');
    }

    let submission = await Submission.findOne({
      assignment: assignmentId,
      member: req.user._id,
    });

    if (!submission) {
      submission = await Submission.create({
        assignment: assignmentId,
        member: req.user._id,
        status: 'draft',
      });

      if (assignment.status === 'published') {
        assignment.status = 'in_progress';
        await assignment.save();
      }
    }

    const products = await Product.find({ submission: submission._id })
      .populate('category', 'name')
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, 'Submission loaded', { submission, products });
  } catch (error) {
    next(error);
  }
}

// GET /api/submissions (Admin: all; Member: only own submissions)
export async function getSubmissions(req, res, next) {
  try {
    const filter = {};

    if (req.user.role === 'team_member') {
      filter.member = req.user._id;
    } else {
      if (req.query.member) filter.member = req.query.member;
      if (req.query.assignment) filter.assignment = req.query.assignment;
      if (req.query.status) filter.status = req.query.status;
    }

    const submissions = await Submission.find(filter)
      .populate({
        path: 'assignment',
        select: 'title category expectedDesigns dueDate status',
        populate: { path: 'category', select: 'name' },
      })
      .populate('member', 'name email')
      .populate('reviewedBy', 'name')
      .sort({ updatedAt: -1 });

    const withCounts = await Promise.all(
      submissions.map(async (sub) => {
        const productCount = await Product.countDocuments({ submission: sub._id });
        const approvedCount = await Product.countDocuments({
          submission: sub._id,
          reviewStatus: { $in: ['approved', 'shortlisted'] },
        });
        return {
          ...sub.toObject(),
          productCount,
          approvedCount,
        };
      })
    );

    return sendSuccess(res, 200, 'Submissions fetched', { submissions: withCounts });
  } catch (error) {
    next(error);
  }
}

// GET /api/submissions/:id
export async function getSubmissionById(req, res, next) {
  try {
    const submission = await Submission.findById(req.params.id)
      .populate({
        path: 'assignment',
        populate: { path: 'category', select: 'name' },
      })
      .populate('member', 'name email')
      .populate('reviewedBy', 'name')
      .populate('reviewHistory.reviewedBy', 'name');

    if (!submission) {
      return sendError(res, 404, 'Submission not found.');
    }

    if (
      req.user.role === 'team_member' &&
      submission.member._id.toString() !== req.user._id.toString()
    ) {
      return sendError(res, 403, 'You can only view your own submissions.');
    }

    const products = await Product.find({ submission: submission._id })
      .populate('category', 'name')
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, 'Submission details fetched', { submission, products });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/submissions/:id/submit (Team Member submits research batch)
export async function submitResearch(req, res, next) {
  try {
    const { notes } = req.body;
    const submission = await Submission.findById(req.params.id).populate('assignment', 'title');

    if (!submission) {
      return sendError(res, 404, 'Submission not found.');
    }

    if (submission.member.toString() !== req.user._id.toString()) {
      return sendError(res, 403, 'You can only submit your own research.');
    }

    const editableStatuses = ['draft', 'revision_requested', 'rejected'];
    if (!editableStatuses.includes(submission.status)) {
      const hasRejectedOrUpdated = await Product.exists({
        submission: submission._id,
        reviewStatus: { $in: ['rejected', 'pending'] },
      });
      if (!hasRejectedOrUpdated) {
        return sendError(res, 400, 'This submission has already been submitted.');
      }
    }

    const productCount = await Product.countDocuments({ submission: submission._id });
    if (productCount === 0) {
      return sendError(res, 400, 'Please add at least one earring design before submitting.');
    }

    const isResubmit = ['revision_requested', 'rejected'].includes(submission.status);
    submission.status = 'submitted';
    submission.submittedAt = new Date();
    if (notes !== undefined) submission.notes = notes.trim();
    await submission.save();

    const admins = await User.find({ role: 'admin', isActive: true });
    if (admins.length > 0) {
      const notifications = admins.map((admin) => ({
        recipient: admin._id,
        type: 'review',
        title: isResubmit ? 'Research Resubmitted for Approval' : 'New Research Submitted',
        body: `${req.user.name} ${isResubmit ? 'resubmitted' : 'submitted'} ${productCount} design(s) for "${submission.assignment.title}".`,
        referenceId: submission._id,
        referenceModel: 'Submission',
      }));
      await Notification.insertMany(notifications);

      const io = req.app.get('io');
      if (io) {
        admins.forEach((admin) => {
          io.to(`user:${admin._id}`).emit('new_notification', {
            title: isResubmit ? 'Research Resubmitted for Approval' : 'New Research Submitted',
            type: 'review',
          });
        });
      }
    }

    return sendSuccess(res, 200, 'Research batch submitted for review', { submission });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/submissions/:id/review (Admin reviews submission batch)
export async function reviewSubmission(req, res, next) {
  try {
    const { status, comment } = req.body;
    const allowedStatuses = ['under_review', 'revision_requested', 'approved', 'rejected'];

    if (!allowedStatuses.includes(status)) {
      return sendError(res, 400, 'Invalid review status.');
    }

    const submission = await Submission.findById(req.params.id).populate('assignment', 'title');
    if (!submission) {
      return sendError(res, 404, 'Submission not found.');
    }

    submission.status = status;
    submission.reviewedBy = req.user._id;
    submission.reviewedAt = new Date();
    submission.reviewComment = comment ? comment.trim() : '';

    submission.reviewHistory.push({
      status,
      comment: submission.reviewComment,
      reviewedBy: req.user._id,
      reviewedAt: new Date(),
    });

    await submission.save();

    await Notification.create({
      recipient: submission.member,
      type: 'review',
      title: 'Submission Review Update',
      body: `Your submission for "${submission.assignment.title}" was marked as "${status.replace('_', ' ')}".`,
      referenceId: submission._id,
      referenceModel: 'Submission',
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${submission.member}`).emit('new_notification', {
        title: 'Submission Review Update',
        type: 'review',
      });
    }

    return sendSuccess(res, 200, 'Submission review saved', { submission });
  } catch (error) {
    next(error);
  }
}
