import express from 'express';
import verifyToken from '../../middlewares/auth.middleware.js';
import allowRoles from '../../middlewares/role.middleware.js';
import {
  addToShortlist,
  getShortlist,
  updateShortlistItem,
  removeFromShortlist,
} from './shortlist.controller.js';

const router = express.Router();

router.use(verifyToken, allowRoles('admin'));

router.get('/', getShortlist);
router.post('/', addToShortlist);
router.put('/:id', updateShortlistItem);
router.delete('/:id', removeFromShortlist);

export default router;
