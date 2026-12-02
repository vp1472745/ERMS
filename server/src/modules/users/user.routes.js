import express from 'express';
import verifyToken from '../../middlewares/auth.middleware.js';
import allowRoles from '../../middlewares/role.middleware.js';
import {
  createMember,
  getAllMembers,
  getMemberById,
  updateMember,
  toggleMemberStatus,
} from './user.controller.js';

const router = express.Router();

router.use(verifyToken, allowRoles('admin'));

router.get('/', getAllMembers);
router.post('/', createMember);
router.get('/:id', getMemberById);
router.put('/:id', updateMember);
router.patch('/:id/toggle-status', toggleMemberStatus);

export default router;
