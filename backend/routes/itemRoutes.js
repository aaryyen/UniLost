import express from 'express';
import {
  createItem,
  getAllItems,
  getItemById,
  getItemsByType,
  matchItems,
} from '../controllers/itemController.js';
import { protect } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = express.Router();

// AI match endpoint — must appear BEFORE /:id to avoid route conflict
router.post('/match', protect, matchItems);

// Item type filter — must appear BEFORE /:id
router.get('/type/:type', getItemsByType);

router.post('/', protect, upload.single('image'), createItem);
router.get('/', getAllItems);
router.get('/:id', getItemById);

export default router;
