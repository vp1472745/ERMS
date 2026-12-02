import express from 'express';
import verifyToken from '../../middlewares/auth.middleware.js';
import { getConversations, getMessages, sendMessage } from './chat.controller.js';

const router = express.Router();

router.use(verifyToken);

router.get('/conversations', getConversations);
router.get('/conversations/:id/messages', getMessages);
router.post('/conversations/:id/messages', sendMessage);

export default router;
