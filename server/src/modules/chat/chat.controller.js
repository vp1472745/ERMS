import Conversation from './conversation.model.js';
import Message from './message.model.js';
import User from '../users/user.model.js';
import Notification from '../notifications/notification.model.js';
import { sendSuccess, sendError } from '../../utils/apiResponse.js';

function isConversationParticipant(conversation, userId) {
  const idStr = userId.toString();
  return (
    conversation.admin.toString() === idStr ||
    conversation.member.toString() === idStr
  );
}

// GET /api/chat/conversations
export async function getConversations(req, res, next) {
  try {
    if (req.user.role === 'admin') {
      const members = await User.find({ role: 'team_member' }).select('name email isActive');

      const conversations = await Promise.all(
        members.map(async (member) => {
          let conv = await Conversation.findOne({
            admin: req.user._id,
            member: member._id,
          });

          if (!conv) {
            conv = await Conversation.create({
              admin: req.user._id,
              member: member._id,
            });
          }

          const unreadCount = await Message.countDocuments({
            conversation: conv._id,
            sender: { $ne: req.user._id },
            isRead: false,
          });

          return {
            _id: conv._id,
            participant: member,
            lastMessage: conv.lastMessage,
            lastMessageAt: conv.lastMessageAt,
            unreadCount,
          };
        })
      );

      conversations.sort((a, b) => {
        const timeA = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
        const timeB = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
        return timeB - timeA;
      });

      return sendSuccess(res, 200, 'Conversations fetched', { conversations });
    }

    const admin = await User.findOne({ role: 'admin', isActive: true }).select('name email');
    if (!admin) {
      return sendSuccess(res, 200, 'No active admin found', { conversations: [] });
    }

    let conv = await Conversation.findOne({
      admin: admin._id,
      member: req.user._id,
    });

    if (!conv) {
      conv = await Conversation.create({
        admin: admin._id,
        member: req.user._id,
      });
    }

    const unreadCount = await Message.countDocuments({
      conversation: conv._id,
      sender: { $ne: req.user._id },
      isRead: false,
    });

    return sendSuccess(res, 200, 'Conversation fetched', {
      conversations: [
        {
          _id: conv._id,
          participant: admin,
          lastMessage: conv.lastMessage,
          lastMessageAt: conv.lastMessageAt,
          unreadCount,
        },
      ],
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/chat/conversations/:id/messages
export async function getMessages(req, res, next) {
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) {
      return sendError(res, 404, 'Conversation not found.');
    }

    if (!isConversationParticipant(conversation, req.user._id)) {
      return sendError(res, 403, 'Access denied to this private conversation.');
    }

    await Message.updateMany(
      {
        conversation: conversation._id,
        sender: { $ne: req.user._id },
        isRead: false,
      },
      { isRead: true, readAt: new Date() }
    );

    const messages = await Message.find({ conversation: conversation._id })
      .populate('sender', 'name role')
      .sort({ createdAt: 1 });

    return sendSuccess(res, 200, 'Messages fetched', { messages });
  } catch (error) {
    next(error);
  }
}

// POST /api/chat/conversations/:id/messages
export async function sendMessage(req, res, next) {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return sendError(res, 400, 'Message cannot be empty.');
    }

    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) {
      return sendError(res, 404, 'Conversation not found.');
    }

    if (!isConversationParticipant(conversation, req.user._id)) {
      return sendError(res, 403, 'You cannot send messages to this conversation.');
    }

    const message = await Message.create({
      conversation: conversation._id,
      sender: req.user._id,
      text: text.trim(),
    });

    conversation.lastMessage = text.trim();
    conversation.lastMessageAt = new Date();
    await conversation.save();

    const populatedMessage = await Message.findById(message._id).populate(
      'sender',
      'name role'
    );

    const receiverId =
      conversation.admin.toString() === req.user._id.toString()
        ? conversation.member
        : conversation.admin;

    await Notification.create({
      recipient: receiverId,
      type: 'message',
      title: `New message from ${req.user.name}`,
      body: text.trim().slice(0, 100),
      referenceId: conversation._id,
      referenceModel: 'Conversation',
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`conversation:${conversation._id}`).emit('new_message', populatedMessage);
      io.to(`user:${receiverId}`).emit('new_notification', {
        title: `New message from ${req.user.name}`,
        conversationId: conversation._id,
      });
    }

    return sendSuccess(res, 201, 'Message sent', { message: populatedMessage });
  } catch (error) {
    next(error);
  }
}
