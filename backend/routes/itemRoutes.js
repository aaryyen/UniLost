import express from 'express';
import {
  createItem,
  getMyItems,
  getClaimOverview,
  getContributorSummary,
  getAllItems,
  getItemById,
  getItemsByType,
  matchItems,
} from '../controllers/itemController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = express.Router();

// AI match endpoint — must appear BEFORE /:id to avoid route conflict
router.post('/match', protect, matchItems);
router.get('/me', protect, getMyItems);
router.get('/claim-overview', protect, getClaimOverview);
router.get('/contributors', protect, getContributorSummary);

// Item type filter — must appear BEFORE /:id
router.get('/type/:type', protect, adminOnly, getItemsByType);

router.post('/', protect, upload.single('image'), createItem);
router.get('/', protect, adminOnly, getAllItems);
router.get('/:id', protect, getItemById);

export default router;
