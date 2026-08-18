import { Router } from 'express';
import {
  createOrder,
  getMyOrders,
  getMyOrder,
  getAllOrders,
  getOrder,
  updateOrderStatus,
} from '../controllers/order.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { createOrderValidator, updateOrderStatusValidator } from '../validators/order.validator.js';
import validate from '../middlewares/validate.js';

const router = Router();

router.use(authenticate);

// Customer routes
router.post('/', authorize('customer'), createOrderValidator, validate, createOrder);
router.get('/my', authorize('customer'), getMyOrders);
router.get('/my/:id', authorize('customer'), getMyOrder);

// Admin routes
router.get('/', authorize('admin'), getAllOrders);
router.get('/:id', authorize('admin'), getOrder);
router.patch('/:id/status', authorize('admin'), updateOrderStatusValidator, validate, updateOrderStatus);

export default router;
