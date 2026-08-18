import { Router } from 'express';
import {
  createProduct,
  updateProduct,
  deleteProduct,
  getProduct,
  listProducts,
} from '../controllers/product.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { productValidator } from '../validators/product.validator.js';
import validate from '../middlewares/validate.js';

const router = Router();

// Public
router.get('/', listProducts);
router.get('/:id', getProduct);

// Admin only
router.post('/', authenticate, authorize('admin'), productValidator, validate, createProduct);
router.patch('/:id', authenticate, authorize('admin'), updateProduct);
router.delete('/:id', authenticate, authorize('admin'), deleteProduct);

export default router;
