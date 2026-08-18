import * as authService from '../services/auth.service.js';
import { sendSuccess } from '../utils/response.js';
import docRoute from '../middlewares/docRoute.js';

export const register = docRoute(
  async (req, res, next) => {
    try {
      const result = await authService.register(req.body);
      sendSuccess(res, result, 201);
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'Register a new user',
    body: {
      type: 'object',
      required: ['name', 'email', 'password'],
      properties: {
        name: { type: 'string', example: 'John Doe' },
        email: { type: 'string', example: 'john@example.com' },
        password: { type: 'string', example: 'password123' },
      },
    },
    responses: {
      201: { description: 'Registered successfully' },
      409: { description: 'Email already exists' },
      422: { description: 'Validation error' },
    },
  }
);

export const login = docRoute(
  async (req, res, next) => {
    try {
      const result = await authService.login(req.body);
      sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'Login and receive a JWT token',
    body: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: { type: 'string', example: 'john@example.com' },
        password: { type: 'string', example: 'password123' },
      },
    },
    responses: {
      200: { description: 'Login successful' },
      401: { description: 'Invalid credentials' },
      403: { description: 'Account deactivated' },
    },
  }
);

export const getProfile = docRoute(
  (req, res) => sendSuccess(res, { user: req.user }),
  {
    summary: 'Get current user profile',
    security: true,
    responses: {
      200: { description: 'User profile' },
      401: { description: 'Unauthorized' },
    },
  }
);
