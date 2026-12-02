import express from 'express';
import verifyToken from '../../middlewares/auth.middleware.js';
import allowRoles from '../../middlewares/role.middleware.js';
import { getCategories, createCategory, updateCategory } from './category.controller.js';

const router = express.Router();

router.use(verifyToken);

router.get('/', getCategories);
router.post('/', allowRoles('admin'), createCategory);
router.put('/:id', allowRoles('admin'), updateCategory);

export default router;
