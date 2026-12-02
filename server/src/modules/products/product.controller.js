import Product from './product.model.js';
import Submission from '../submissions/submission.model.js';
import Notification from '../notifications/notification.model.js';
import { uploadProductImage } from '../../config/cloudinary.js';
import { sendSuccess, sendError } from '../../utils/apiResponse.js';

// POST /api/products (Team Member adds a product entry to their submission)
export async function addProduct(req, res, next) {
  try {
    const {
      submissionId,
      name,
      category,
      trendContext,
      trendBasis,
      estimatedPrice,
      currency,
      suggestedQuantity,
      quantityReason,
      sourceUrl,
      sourceName,
      researchDate,
      targetAudience,
      researchNotes,
    } = req.body;

    if (!submissionId || !name || !category || !trendContext || !estimatedPrice || !suggestedQuantity) {
      return sendError(res, 400, 'Please fill all required product fields.');
    }

    const submission = await Submission.findById(submissionId);
    if (!submission) {
      return sendError(res, 404, 'Submission not found.');
    }

    if (submission.member.toString() !== req.user._id.toString()) {
      return sendError(res, 403, 'You can only add designs to your own submission.');
    }

    if (!['draft', 'revision_requested', 'rejected'].includes(submission.status)) {
      return sendError(res, 400, 'Cannot add products after submission is locked for review.');
    }

    const files = req.files && req.files.length > 0 ? req.files : req.file ? [req.file] : [];
    if (files.length === 0) {
      return sendError(res, 400, 'Please upload at least one clear product image.');
    }

    const uploadedImages = [];
    for (const file of files) {
      const uploaded = await uploadProductImage(file);
      if (uploaded) uploadedImages.push(uploaded);
    }

    const priceNum = Number(estimatedPrice);
    const qtyNum = Number(suggestedQuantity);

    const product = await Product.create({
      assignment: submission.assignment,
      submission: submission._id,
      member: req.user._id,
      name: name.trim(),
      images: uploadedImages,
      category,
      trendContext,
      trendBasis: trendBasis ? trendBasis.trim() : '',
      estimatedPrice: priceNum,
      currency: currency || 'INR',
      suggestedQuantity: qtyNum,
      totalEstimatedPrice: priceNum * qtyNum,
      quantityReason: quantityReason ? quantityReason.trim() : '',
      sourceUrl: sourceUrl ? sourceUrl.trim() : '',
      sourceName: sourceName ? sourceName.trim() : '',
      researchDate: researchDate || Date.now(),
      targetAudience: targetAudience ? targetAudience.trim() : '',
      researchNotes: researchNotes ? researchNotes.trim() : '',
    });

    const populated = await Product.findById(product._id).populate('category', 'name');
    return sendSuccess(res, 201, 'Earring design added to submission', { product: populated });
  } catch (error) {
    next(error);
  }
}

// GET /api/products (Admin: full catalogue with filters; Member: only own products)
export async function getProducts(req, res, next) {
  try {
    const filter = {};

    if (req.user.role === 'team_member') {
      filter.member = req.user._id;
    } else if (req.query.member) {
      filter.member = req.query.member;
    }

    if (req.query.category) filter.category = req.query.category;
    if (req.query.trendContext) filter.trendContext = req.query.trendContext;
    if (req.query.reviewStatus) filter.reviewStatus = req.query.reviewStatus;

    if (req.query.minPrice || req.query.maxPrice) {
      filter.estimatedPrice = {};
      if (req.query.minPrice) filter.estimatedPrice.$gte = Number(req.query.minPrice);
      if (req.query.maxPrice) filter.estimatedPrice.$lte = Number(req.query.maxPrice);
    }

    if (req.query.startDate || req.query.endDate) {
      filter.createdAt = {};
      if (req.query.startDate) filter.createdAt.$gte = new Date(req.query.startDate);
      if (req.query.endDate) filter.createdAt.$lte = new Date(req.query.endDate);
    }

    if (req.query.search) {
      filter.name = { $regex: req.query.search.trim(), $options: 'i' };
    }

    const products = await Product.find(filter)
      .populate('category', 'name')
      .populate('member', 'name email')
      .populate('assignment', 'title')
      .populate('submission', 'status submittedAt')
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, 'Products fetched', { products });
  } catch (error) {
    next(error);
  }
}

// PUT /api/products/:id (Team Member edits a saved draft/revision product)
export async function updateProduct(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return sendError(res, 404, 'Product not found.');
    }

    if (product.member.toString() !== req.user._id.toString()) {
      return sendError(res, 403, 'You can only edit your own product designs.');
    }

    const submission = await Submission.findById(product.submission);
    const canEdit =
      submission &&
      (['draft', 'revision_requested', 'rejected'].includes(submission.status) ||
        product.reviewStatus === 'rejected');

    if (!canEdit) {
      return sendError(res, 400, 'Cannot edit products in an already submitted batch.');
    }

    const {
      name,
      category,
      trendContext,
      trendBasis,
      estimatedPrice,
      currency,
      suggestedQuantity,
      quantityReason,
      sourceUrl,
      sourceName,
      targetAudience,
      researchNotes,
    } = req.body;

    if (name) product.name = name.trim();
    if (category) product.category = category;
    if (trendContext) product.trendContext = trendContext;
    if (trendBasis !== undefined) product.trendBasis = trendBasis.trim();
    if (estimatedPrice !== undefined) product.estimatedPrice = Number(estimatedPrice);
    if (currency) product.currency = currency;
    if (suggestedQuantity !== undefined) product.suggestedQuantity = Number(suggestedQuantity);
    if (quantityReason !== undefined) product.quantityReason = quantityReason.trim();
    if (sourceUrl !== undefined) product.sourceUrl = sourceUrl.trim();
    if (sourceName !== undefined) product.sourceName = sourceName.trim();
    if (targetAudience !== undefined) product.targetAudience = targetAudience.trim();
    if (researchNotes !== undefined) product.researchNotes = researchNotes.trim();

    product.totalEstimatedPrice =
      Number(product.estimatedPrice || 0) * Number(product.suggestedQuantity || 0);

    // If product was previously rejected, editing resets it to pending for re-approval
    if (product.reviewStatus === 'rejected') {
      product.reviewStatus = 'pending';
    }

    const files = req.files && req.files.length > 0 ? req.files : req.file ? [req.file] : [];
    if (files.length > 0) {
      const uploadedImages = [];
      for (const file of files) {
        const uploaded = await uploadProductImage(file);
        if (uploaded) uploadedImages.push(uploaded);
      }
      if (uploadedImages.length > 0) {
        product.images = uploadedImages;
      }
    }

    await product.save();
    const populated = await Product.findById(product._id).populate('category', 'name');

    return sendSuccess(res, 200, 'Design updated successfully', { product: populated });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/products/:id (Team Member removes product from draft/revision submission)
export async function deleteProduct(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return sendError(res, 404, 'Product not found.');
    }

    if (product.member.toString() !== req.user._id.toString()) {
      return sendError(res, 403, 'You can only delete your own product designs.');
    }

    const submission = await Submission.findById(product.submission);
    if (!submission || !['draft', 'revision_requested', 'rejected'].includes(submission.status)) {
      return sendError(res, 400, 'Cannot delete products from an already submitted batch.');
    }

    await product.deleteOne();
    return sendSuccess(res, 200, 'Product removed successfully');
  } catch (error) {
    next(error);
  }
}

// PATCH /api/products/:id/review (Admin reviews an individual product)
export async function reviewProduct(req, res, next) {
  try {
    const { reviewStatus, adminFeedback } = req.body;
    const allowedStatuses = ['pending', 'approved', 'rejected'];

    if (!allowedStatuses.includes(reviewStatus)) {
      return sendError(res, 400, 'Invalid product review status.');
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return sendError(res, 404, 'Product not found.');
    }

    product.reviewStatus = reviewStatus;
    product.adminFeedback = adminFeedback ? adminFeedback.trim() : '';
    product.reviewedBy = req.user._id;
    product.reviewedAt = new Date();
    await product.save();

    await Notification.create({
      recipient: product.member,
      type: 'review',
      title: `Design ${reviewStatus}`,
      body: `Your design "${product.name}" was marked as ${reviewStatus}.`,
      referenceId: product._id,
      referenceModel: 'Product',
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${product.member}`).emit('new_notification', {
        title: `Design ${reviewStatus}`,
        type: 'review',
      });
    }

    const populated = await Product.findById(product._id)
      .populate('category', 'name')
      .populate('member', 'name email');

    return sendSuccess(res, 200, `Product marked as ${reviewStatus}`, { product: populated });
  } catch (error) {
    next(error);
  }
}
