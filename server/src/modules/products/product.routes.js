import express from 'express';
import verifyToken from '../../middlewares/auth.middleware.js';
import allowRoles from '../../middlewares/role.middleware.js';
import upload from '../../middlewares/upload.middleware.js';
import {
  addProduct,
  getProducts,
  updateProduct,
  deleteProduct,
  reviewProduct,
} from './product.controller.js';

const router = express.Router();

router.use(verifyToken);

router.get('/', getProducts);
router.post('/', allowRoles('team_member'), upload.array('images', 5), addProduct);
router.put('/:id', allowRoles('team_member'), upload.array('images', 5), updateProduct);
router.delete('/:id', allowRoles('team_member'), deleteProduct);
router.patch('/:id/review', allowRoles('admin'), reviewProduct);

export default router;
