import Claim from "../models/Claim.js";
import express from 'express';
import {
  acceptClaim,
  completeClaim,
  createClaim,
  rejectClaim,
} from '../controllers/claimController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post(
  '/',
  (req, res, next) => {
    console.log('HIT CLAIM ROUTE');
    next();
  },
  protect,
  createClaim
);
router.get(
  "/",
  protect,
  async (req, res) => {
    try {
      // 🔒 only admin can access
      if (req.user.role !== "admin") {
        return res.status(403).json({ message: "Access denied" });
      }

      const claims = await Claim.find()
        .populate("claimerId")
        .populate("finderId")
        .populate("lostReportId")
        .populate("foundReportId");

      console.log("ADMIN CLAIMS:", claims); // 🔥 debug

      res.json(claims);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error" });
    }
  }
);
router.patch('/:id/accept', protect, acceptClaim);
router.patch('/:id/reject', protect, rejectClaim);
router.patch('/:id/complete', protect, completeClaim);

export default router;
