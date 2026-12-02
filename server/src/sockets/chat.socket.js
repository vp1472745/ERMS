import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import User from '../modules/users/user.model.js';
import Conversation from '../modules/chat/conversation.model.js';
import Message from '../modules/chat/message.model.js';

function setupChatSocket(io) {
  // Verify JWT when a socket connects
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error: token missing'));
      }

      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.id).select('-password');

      if (!user || !user.isActive) {
        return next(new Error('Authentication error: user invalid'));
      }

      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication error: invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);

    // Validate membership before joining any conversation room
    socket.on('join_conversation', async (conversationId) => {
      try {
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) return;

        const isAllowed =
          conversation.admin.toString() === userId ||
          conversation.member.toString() === userId;

        if (!isAllowed) {
          socket.emit('chat_error', { message: 'Access denied to this conversation.' });
          return;
        }

        socket.join(`conversation:${conversationId}`);
      } catch (error) {
        socket.emit('chat_error', { message: 'Could not join conversation.' });
      }
    });

    // Optional socket send event (validates membership + saves in DB)
    socket.on('send_message', async ({ conversationId, text }) => {
      try {
        if (!text || !text.trim()) return;

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) return;

        const isAllowed =
          conversation.admin.toString() === userId ||
          conversation.member.toString() === userId;

        if (!isAllowed) {
          socket.emit('chat_error', { message: 'Access denied.' });
          return;
        }

        const message = await Message.create({
          conversation: conversationId,
          sender: socket.user._id,
          text: text.trim(),
        });

        conversation.lastMessage = text.trim();
        conversation.lastMessageAt = new Date();
        await conversation.save();

        const populated = await Message.findById(message._id).populate('sender', 'name role');
        io.to(`conversation:${conversationId}`).emit('new_message', populated);
      } catch (error) {
        socket.emit('chat_error', { message: 'Failed to send message.' });
      }
    });
  });
}

export default setupChatSocket;
