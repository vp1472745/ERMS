import express from 'express';
import verifyToken from '../../middlewares/auth.middleware.js';
import allowRoles from '../../middlewares/role.middleware.js';
import { getDashboardStats, getReportSummary, exportProductsCsv } from './report.controller.js';

const router = express.Router();

router.use(verifyToken, allowRoles('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/summary', getReportSummary);
router.get('/export', exportProductsCsv);

export default router;
