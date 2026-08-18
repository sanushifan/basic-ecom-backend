import * as productService from '../services/product.service.js';
import { sendSuccess } from '../utils/response.js';
import docRoute from '../middlewares/docRoute.js';

export const createProduct = docRoute(
  async (req, res, next) => {
    try {
      const product = await productService.create(req.body);
      sendSuccess(res, { product }, 201);
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'Create a product (Admin only)',
    security: true,
    body: {
      type: 'object',
      required: ['name', 'sku', 'price', 'stock', 'category'],
      properties: {
        name: { type: 'string', example: 'Samsung Galaxy S24' },
        sku: { type: 'string', example: 'SAM-S24-001' },
        description: { type: 'string' },
        price: { type: 'number', example: 79999 },
        salePrice: { type: 'number', example: 74999, nullable: true },
        stock: { type: 'integer', example: 100 },
        category: { type: 'string', description: 'Category ID' },
        status: { type: 'string', enum: ['active', 'inactive', 'out_of_stock'], default: 'active' },
      },
    },
    responses: {
      201: { description: 'Product created' },
      401: { description: 'Unauthorized' },
      403: { description: 'Forbidden' },
      404: { description: 'Category not found' },
      409: { description: 'SKU already exists' },
      422: { description: 'Validation error' },
    },
  }
);

export const updateProduct = docRoute(
  async (req, res, next) => {
    try {
      const product = await productService.update(req.params.id, req.body);
      sendSuccess(res, { product });
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'Update a product (Admin only)',
    security: true,
    body: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        description: { type: 'string' },
        price: { type: 'number' },
        salePrice: { type: 'number', nullable: true },
        stock: { type: 'integer' },
        category: { type: 'string' },
        status: { type: 'string', enum: ['active', 'inactive', 'out_of_stock'] },
      },
    },
    responses: {
      200: { description: 'Product updated' },
      401: { description: 'Unauthorized' },
      403: { description: 'Forbidden' },
      404: { description: 'Product not found' },
    },
  }
);

export const deleteProduct = docRoute(
  async (req, res, next) => {
    try {
      await productService.remove(req.params.id);
      sendSuccess(res, { message: 'Product deleted' });
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'Delete a product (Admin only)',
    security: true,
    responses: {
      200: { description: 'Product deleted' },
      401: { description: 'Unauthorized' },
      403: { description: 'Forbidden' },
      404: { description: 'Product not found' },
    },
  }
);

export const getProduct = docRoute(
  async (req, res, next) => {
    try {
      const product = await productService.getById(req.params.id);
      sendSuccess(res, { product });
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'Get a single product',
    responses: {
      200: { description: 'Product found' },
      404: { description: 'Product not found' },
    },
  }
);

export const listProducts = docRoute(
  async (req, res, next) => {
    try {
      const result = await productService.list(req.query);
      sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'List products with optional filters',
    query: [
      { name: 'search', schema: { type: 'string' }, description: 'Search by name or SKU' },
      { name: 'category', schema: { type: 'string' }, description: 'Filter by category ID (includes all descendants)' },
      { name: 'minPrice', schema: { type: 'number' } },
      { name: 'maxPrice', schema: { type: 'number' } },
      { name: 'sort', schema: { type: 'string', enum: ['price_asc', 'price_desc', 'newest', 'oldest'] } },
      { name: 'page', schema: { type: 'integer', default: 1 } },
      { name: 'limit', schema: { type: 'integer', default: 10 } },
    ],
    responses: {
      200: { description: 'Paginated product list' },
    },
  }
);
