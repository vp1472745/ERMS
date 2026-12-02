import Category from './category.model.js';
import { sendSuccess, sendError } from '../../utils/apiResponse.js';

// GET /api/categories
export async function getCategories(req, res, next) {
  try {
    const filter = {};
    if (req.query.activeOnly === 'true') {
      filter.isActive = true;
    }

    const categories = await Category.find(filter).sort({ name: 1 });
    return sendSuccess(res, 200, 'Categories fetched', { categories });
  } catch (error) {
    next(error);
  }
}

// POST /api/categories (Admin)
export async function createCategory(req, res, next) {
  try {
    const { name, description } = req.body;

    if (!name || !name.trim()) {
      return sendError(res, 400, 'Category name is required.');
    }

    const category = await Category.create({
      name: name.trim(),
      description: description ? description.trim() : '',
      createdBy: req.user._id,
    });

    return sendSuccess(res, 201, 'Category created', { category });
  } catch (error) {
    next(error);
  }
}

// PUT /api/categories/:id (Admin)
export async function updateCategory(req, res, next) {
  try {
    const { name, description, isActive } = req.body;

    const category = await Category.findById(req.params.id);
    if (!category) {
      return sendError(res, 404, 'Category not found.');
    }

    if (name) category.name = name.trim();
    if (description !== undefined) category.description = description.trim();
    if (isActive !== undefined) category.isActive = isActive;

    await category.save();
    return sendSuccess(res, 200, 'Category updated', { category });
  } catch (error) {
    next(error);
  }
}
