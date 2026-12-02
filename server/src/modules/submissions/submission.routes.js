import express from 'express';
import verifyToken from '../../middlewares/auth.middleware.js';
import allowRoles from '../../middlewares/role.middleware.js';
import {
  getOrCreateDraft,
  getSubmissions,
  getSubmissionById,
  submitResearch,
  reviewSubmission,
} from './submission.controller.js';

const router = express.Router();

router.use(verifyToken);

router.get('/', getSubmissions);
router.get('/:id', getSubmissionById);

router.post('/draft', allowRoles('team_member'), getOrCreateDraft);
router.patch('/:id/submit', allowRoles('team_member'), submitResearch);

router.patch('/:id/review', allowRoles('admin'), reviewSubmission);

export default router;
