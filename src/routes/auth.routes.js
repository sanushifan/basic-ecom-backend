import { Router } from 'express';
import { register, login, getProfile } from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/auth.js';
import { registerValidator, loginValidator } from '../validators/auth.validator.js';
import validate from '../middlewares/validate.js';

const router = Router();

router.post('/register', registerValidator, validate, register);
router.post('/login', loginValidator, validate, login);
router.get('/profile', authenticate, getProfile);

export default router;
