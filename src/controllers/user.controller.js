import User from '../models/User.js';
import { sendSuccess, sendError } from '../utils/response.js';
import docRoute from '../middlewares/docRoute.js';

export const getUsers = docRoute(
  async (req, res, next) => {
    try {
      const users = await User.find().select('-password').sort({ createdAt: -1 });
      sendSuccess(res, { users });
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'List all users (Admin only)',
    security: true,
    responses: {
      200: { description: 'List of users' },
      401: { description: 'Unauthorized' },
      403: { description: 'Forbidden' },
    },
  }
);

export const toggleUserStatus = docRoute(
  async (req, res, next) => {
    try {
      const user = await User.findById(req.params.id).select('-password');
      if (!user) return sendError(res, 'User not found', 404);

      // Prevent admin from deactivating their own account
      if (user._id.toString() === req.user._id.toString()) {
        return sendError(res, 'You cannot change your own account status', 400);
      }

      user.isActive = !user.isActive;
      await user.save();
      sendSuccess(res, { user });
    } catch (err) {
      next(err);
    }
  },
  {
    summary: 'Toggle user active/inactive status (Admin only)',
    security: true,
    responses: {
      200: { description: 'Status toggled' },
      400: { description: 'Cannot deactivate own account' },
      401: { description: 'Unauthorized' },
      403: { description: 'Forbidden' },
      404: { description: 'User not found' },
    },
  }
);
