import * as categoryService from '../services/category.service.js';
import Category from '../models/Category.js';
import { sendSuccess, sendError } from '../utils/response.js';
import docRoute from '../middlewares/docRoute.js';

export const createCategory = docRoute(
  async (req, res, next) => {
    try {
      const category = await categoryService.create(req.body);
      sendSuccess(res, { category }, 201);
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'Create a category (Admin only)',
    security: true,
    body: {
      type: 'object',
      required: ['name', 'slug'],
      properties: {
        name: { type: 'string', example: 'Electronics' },
        slug: { type: 'string', example: 'electronics' },
        description: { type: 'string' },
        parent: { type: 'string', nullable: true, example: null },
      },
    },
    responses: {
      201: { description: 'Category created' },
      401: { description: 'Unauthorized' },
      403: { description: 'Forbidden' },
      404: { description: 'Parent category not found' },
      409: { description: 'Slug already exists' },
      422: { description: 'Validation error' },
    },
  }
);

export const updateCategory = docRoute(
  async (req, res, next) => {
    try {
      const category = await categoryService.update(req.params.id, req.body);
      sendSuccess(res, { category });
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'Update a category (Admin only)',
    security: true,
    body: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        slug: { type: 'string' },
        description: { type: 'string' },
        parent: { type: 'string', nullable: true },
      },
    },
    responses: {
      200: { description: 'Category updated' },
      400: { description: 'Circular reference or self-parent' },
      401: { description: 'Unauthorized' },
      403: { description: 'Forbidden' },
      404: { description: 'Category not found' },
    },
  }
);

export const deleteCategory = docRoute(
  async (req, res, next) => {
    try {
      await categoryService.remove(req.params.id);
      sendSuccess(res, { message: 'Category deleted' });
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'Delete a category (Admin only)',
    security: true,
    responses: {
      200: { description: 'Category deleted' },
      400: { description: 'Category has children or assigned products' },
      401: { description: 'Unauthorized' },
      403: { description: 'Forbidden' },
      404: { description: 'Category not found' },
    },
  }
);

export const getCategories = docRoute(
  async (req, res, next) => {
    try {
      const categories = await Category.find().sort({ name: 1 });
      sendSuccess(res, { categories });
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'List all categories',
    responses: { 200: { description: 'Flat list of categories' } },
  }
);

export const getCategoryTree = docRoute(
  async (req, res, next) => {
    try {
      const tree = await categoryService.getTree();
      sendSuccess(res, { tree });
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'Get full nested category tree',
    responses: { 200: { description: 'Nested category hierarchy' } },
  }
);

export const getCategory = docRoute(
  async (req, res, next) => {
    try {
      const category = await Category.findById(req.params.id);
      if (!category) return sendError(res, 'Category not found', 404);
      sendSuccess(res, { category });
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'Get a single category',
    responses: {
      200: { description: 'Category found' },
      404: { description: 'Category not found' },
    },
  }
);
