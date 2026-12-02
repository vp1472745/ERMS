import express from 'express';
import verifyToken from '../../middlewares/auth.middleware.js';
import allowRoles from '../../middlewares/role.middleware.js';
import {
  createAssignment,
  getAssignments,
  getAssignmentById,
  updateAssignment,
  updateAssignmentStatus,
} from './assignment.controller.js';

const router = express.Router();

router.use(verifyToken);

router.get('/', getAssignments);
router.get('/:id', getAssignmentById);

router.post('/', allowRoles('admin'), createAssignment);
router.put('/:id', allowRoles('admin'), updateAssignment);
router.patch('/:id/status', allowRoles('admin'), updateAssignmentStatus);

export default router;
