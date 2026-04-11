import express from 'express';
import {
  createClaim,
  getMyClaims,
  getAllClaims,
  approveClaim,
  rejectClaim,
} from '../controllers/claimController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, createClaim);
router.get('/me', protect, getMyClaims);
router.get('/', protect, adminOnly, getAllClaims);
router.put('/:id/approve', protect, adminOnly, approveClaim);
router.put('/:id/reject', protect, adminOnly, rejectClaim);

export default router;
