import Notification from './notification.model.js';
import { sendSuccess, sendError } from '../../utils/apiResponse.js';

// GET /api/notifications
export async function getMyNotifications(req, res, next) {
  try {
    const notifications = await Notification.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
    });

    return sendSuccess(res, 200, 'Notifications fetched', { notifications, unreadCount });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/notifications/:id/read
export async function markAsRead(req, res, next) {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      recipient: req.user._id,
    });

    if (!notification) {
      return sendError(res, 404, 'Notification not found.');
    }

    notification.isRead = true;
    await notification.save();

    return sendSuccess(res, 200, 'Notification marked as read');
  } catch (error) {
    next(error);
  }
}

// PATCH /api/notifications/read-all
export async function markAllAsRead(req, res, next) {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { isRead: true }
    );

    return sendSuccess(res, 200, 'All notifications marked as read');
  } catch (error) {
    next(error);
  }
}
