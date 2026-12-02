import User from './user.model.js';
import Assignment from '../assignments/assignment.model.js';
import Submission from '../submissions/submission.model.js';
import Product from '../products/product.model.js';
import { sendSuccess, sendError } from '../../utils/apiResponse.js';

// POST /api/users (Admin creates a team member)
export async function createMember(req, res, next) {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      return sendError(res, 400, 'Name, email, and password are required.');
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return sendError(res, 400, 'A user with this email already exists.');
    }

    const member = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      phone: phone ? phone.trim() : '',
      role: 'team_member',
    });

    return sendSuccess(res, 201, 'Team member created successfully', {
      user: {
        _id: member._id,
        name: member.name,
        email: member.email,
        role: member.role,
        phone: member.phone,
        isActive: member.isActive,
        createdAt: member.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/users (Admin gets all team members with quick stats)
export async function getAllMembers(req, res, next) {
  try {
    const members = await User.find({ role: 'team_member' })
      .select('-password')
      .sort({ createdAt: -1 });

    const membersWithStats = await Promise.all(
      members.map(async (member) => {
        const assignedCount = await Assignment.countDocuments({
          assignedTo: member._id,
          status: { $ne: 'draft' },
        });
        const submissionCount = await Submission.countDocuments({
          member: member._id,
          status: { $ne: 'draft' },
        });
        const productCount = await Product.countDocuments({
          member: member._id,
        });

        return {
          ...member.toObject(),
          stats: {
            assignedCount,
            submissionCount,
            productCount,
          },
        };
      })
    );

    return sendSuccess(res, 200, 'Team members fetched', { members: membersWithStats });
  } catch (error) {
    next(error);
  }
}

// GET /api/users/:id (Admin views single member details + history)
export async function getMemberById(req, res, next) {
  try {
    const member = await User.findOne({ _id: req.params.id, role: 'team_member' }).select(
      '-password'
    );
    if (!member) {
      return sendError(res, 404, 'Team member not found.');
    }

    const assignments = await Assignment.find({ assignedTo: member._id })
      .populate('category', 'name')
      .sort({ createdAt: -1 });

    const submissions = await Submission.find({ member: member._id })
      .populate('assignment', 'title dueDate status')
      .sort({ updatedAt: -1 });

    return sendSuccess(res, 200, 'Member details fetched', {
      member,
      assignments,
      submissions,
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/users/:id (Admin edits a team member)
export async function updateMember(req, res, next) {
  try {
    const { name, email, phone, password, isActive } = req.body;

    const member = await User.findOne({ _id: req.params.id, role: 'team_member' });
    if (!member) {
      return sendError(res, 404, 'Team member not found.');
    }

    if (name) member.name = name.trim();
    if (email) member.email = email.toLowerCase().trim();
    if (phone !== undefined) member.phone = phone.trim();
    if (isActive !== undefined) member.isActive = isActive;
    if (password && password.length >= 6) {
      member.password = password;
    }

    await member.save();

    return sendSuccess(res, 200, 'Team member updated', {
      member: {
        _id: member._id,
        name: member.name,
        email: member.email,
        role: member.role,
        phone: member.phone,
        isActive: member.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/users/:id/toggle-status (Admin activates/deactivates member)
export async function toggleMemberStatus(req, res, next) {
  try {
    const member = await User.findOne({ _id: req.params.id, role: 'team_member' });
    if (!member) {
      return sendError(res, 404, 'Team member not found.');
    }

    member.isActive = !member.isActive;
    await member.save();

    return sendSuccess(
      res,
      200,
      `Member ${member.isActive ? 'activated' : 'deactivated'} successfully`,
      { isActive: member.isActive }
    );
  } catch (error) {
    next(error);
  }
}
