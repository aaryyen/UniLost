import express from 'express';
import {
  register,
  login,
  getProfile,
  getUsers,
} from '../controllers/authController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/profile', protect, getProfile);
router.get('/users', protect, adminOnly, getUsers);

export default router;
