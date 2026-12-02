import Shortlist from './shortlist.model.js';
import Product from '../products/product.model.js';
import { sendSuccess, sendError } from '../../utils/apiResponse.js';

// POST /api/shortlists (Admin adds an approved product to shortlist)
export async function addToShortlist(req, res, next) {
  try {
    const { productId, plannedQuantity, targetCost, currency, notes } = req.body;

    if (!productId || !plannedQuantity || targetCost === undefined) {
      return sendError(res, 400, 'Product, planned quantity, and target cost are required.');
    }

    const product = await Product.findById(productId);
    if (!product) {
      return sendError(res, 404, 'Product not found.');
    }

    if (product.reviewStatus !== 'approved') {
      return sendError(res, 400, 'Only approved products can be added to the shortlist.');
    }

    const existing = await Shortlist.findOne({ product: productId });
    if (existing) {
      return sendError(res, 400, 'Product is already in the shortlist.');
    }

    const item = await Shortlist.create({
      product: productId,
      addedBy: req.user._id,
      plannedQuantity: Number(plannedQuantity),
      targetCost: Number(targetCost),
      currency: currency || product.currency || 'INR',
      notes: notes ? notes.trim() : '',
    });

    product.reviewStatus = 'shortlisted';
    await product.save();

    const populated = await Shortlist.findById(item._id).populate({
      path: 'product',
      populate: [
        { path: 'category', select: 'name' },
        { path: 'member', select: 'name' },
      ],
    });

    return sendSuccess(res, 201, 'Product added to shortlist', { shortlistItem: populated });
  } catch (error) {
    next(error);
  }
}

// GET /api/shortlists (Admin)
export async function getShortlist(req, res, next) {
  try {
    const items = await Shortlist.find()
      .populate({
        path: 'product',
        populate: [
          { path: 'category', select: 'name' },
          { path: 'member', select: 'name email' },
        ],
      })
      .populate('addedBy', 'name')
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, 'Shortlist fetched', { items });
  } catch (error) {
    next(error);
  }
}

// PUT /api/shortlists/:id (Admin updates planned quantity, target cost, notes, status)
export async function updateShortlistItem(req, res, next) {
  try {
    const { plannedQuantity, targetCost, notes, status } = req.body;

    const item = await Shortlist.findById(req.params.id);
    if (!item) {
      return sendError(res, 404, 'Shortlist item not found.');
    }

    if (plannedQuantity !== undefined) item.plannedQuantity = Number(plannedQuantity);
    if (targetCost !== undefined) item.targetCost = Number(targetCost);
    if (notes !== undefined) item.notes = notes.trim();
    if (status) item.status = status;

    await item.save();
    return sendSuccess(res, 200, 'Shortlist item updated', { item });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/shortlists/:id (Admin removes item from shortlist)
export async function removeFromShortlist(req, res, next) {
  try {
    const item = await Shortlist.findById(req.params.id);
    if (!item) {
      return sendError(res, 404, 'Shortlist item not found.');
    }

    await Product.findByIdAndUpdate(item.product, { reviewStatus: 'approved' });
    await item.deleteOne();

    return sendSuccess(res, 200, 'Removed from shortlist');
  } catch (error) {
    next(error);
  }
}
