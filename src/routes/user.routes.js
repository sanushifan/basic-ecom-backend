import { Router } from 'express';
import { getUsers, toggleUserStatus } from '../controllers/user.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/', getUsers);
router.patch('/:id/status', toggleUserStatus);

export default router;
