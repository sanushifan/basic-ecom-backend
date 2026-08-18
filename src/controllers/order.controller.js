import * as orderService from '../services/order.service.js';
import { sendSuccess } from '../utils/response.js';
import docRoute from '../middlewares/docRoute.js';

export const createOrder = docRoute(
  async (req, res, next) => {
    try {
      const order = await orderService.createOrder(req.user._id, req.body.items);
      sendSuccess(res, { order }, 201);
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'Create an order (Customer only)',
    security: true,
    body: {
      type: 'object',
      required: ['items'],
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            required: ['productId', 'quantity'],
            properties: {
              productId: { type: 'string' },
              quantity: { type: 'integer', minimum: 1, example: 2 },
            },
          },
        },
      },
    },
    responses: {
      201: { description: 'Order created' },
      400: { description: 'Insufficient stock or product unavailable' },
      401: { description: 'Unauthorized' },
      403: { description: 'Forbidden' },
      404: { description: 'Product not found' },
      422: { description: 'Validation error' },
    },
  }
);

export const getMyOrders = docRoute(
  async (req, res, next) => {
    try {
      const orders = await orderService.getCustomerOrders(req.user._id);
      sendSuccess(res, { orders });
    } catch (err) {
      next(err);
    }
  },
  {
    summary: "List current customer's orders",
    security: true,
    responses: {
      200: { description: "Customer's orders" },
      401: { description: 'Unauthorized' },
      403: { description: 'Forbidden' },
    },
  }
);

export const getMyOrder = docRoute(
  async (req, res, next) => {
    try {
      const order = await orderService.getCustomerOrder(req.user._id, req.params.id);
      sendSuccess(res, { order });
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'Get a specific order belonging to the current customer',
    security: true,
    responses: {
      200: { description: 'Order found' },
      401: { description: 'Unauthorized' },
      403: { description: 'Forbidden' },
      404: { description: 'Order not found' },
    },
  }
);

export const getAllOrders = docRoute(
  async (req, res, next) => {
    try {
      const orders = await orderService.getAllOrders(req.query);
      sendSuccess(res, { orders });
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'List all orders (Admin only)',
    security: true,
    query: [
      { name: 'status', schema: { type: 'string', enum: ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'] } },
    ],
    responses: {
      200: { description: 'All orders' },
      401: { description: 'Unauthorized' },
      403: { description: 'Forbidden' },
    },
  }
);

export const getOrder = docRoute(
  async (req, res, next) => {
    try {
      const order = await orderService.getOrderById(req.params.id);
      sendSuccess(res, { order });
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'Get any order by ID (Admin only)',
    security: true,
    responses: {
      200: { description: 'Order found' },
      401: { description: 'Unauthorized' },
      403: { description: 'Forbidden' },
      404: { description: 'Order not found' },
    },
  }
);

export const updateOrderStatus = docRoute(
  async (req, res, next) => {
    try {
      const order = await orderService.updateStatus(req.params.id, req.body.status);
      sendSuccess(res, { order });
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'Update order status (Admin only)',
    security: true,
    body: {
      type: 'object',
      required: ['status'],
      properties: {
        status: { type: 'string', enum: ['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'] },
      },
    },
    responses: {
      200: { description: 'Status updated' },
      400: { description: 'Invalid status transition' },
      401: { description: 'Unauthorized' },
      403: { description: 'Forbidden' },
      404: { description: 'Order not found' },
    },
  }
);
