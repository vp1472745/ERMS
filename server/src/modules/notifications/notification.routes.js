import express from 'express';
import verifyToken from '../../middlewares/auth.middleware.js';
import { getMyNotifications, markAsRead, markAllAsRead } from './notification.controller.js';

const router = express.Router();

router.use(verifyToken);

router.get('/', getMyNotifications);
router.patch('/read-all', markAllAsRead);
router.patch('/:id/read', markAsRead);

export default router;
