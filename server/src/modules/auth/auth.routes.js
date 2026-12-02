import express from 'express';
import verifyToken from '../../middlewares/auth.middleware.js';
import { login, getMe, updateProfile, changePassword } from './auth.controller.js';

const router = express.Router();

router.post('/login', login);
router.get('/me', verifyToken, getMe);
router.put('/profile', verifyToken, updateProfile);
router.put('/change-password', verifyToken, changePassword);

export default router;
