import { Router } from 'express';
import {
  createCategory,
  updateCategory,
  deleteCategory,
  getCategories,
  getCategoryTree,
  getCategory,
} from '../controllers/category.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { categoryValidator } from '../validators/category.validator.js';
import validate from '../middlewares/validate.js';

const router = Router();

// Public
router.get('/', getCategories);
router.get('/tree', getCategoryTree);
router.get('/:id', getCategory);

// Admin only
router.post('/', authenticate, authorize('admin'), categoryValidator, validate, createCategory);
router.patch('/:id', authenticate, authorize('admin'), categoryValidator, validate, updateCategory);
router.delete('/:id', authenticate, authorize('admin'), deleteCategory);

export default router;
