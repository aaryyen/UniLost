import Claim from '../models/Claim.js';
import Item from '../models/Item.js';

// ─── POST /api/claims (protected) ────────────────────────────────────────────
export const createClaim = async (req, res) => {
  try {
    const { itemId, answers } = req.body;

    // Verify item exists
    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    // Prevent duplicate claims from the same user
    const existingClaim = await Claim.findOne({ itemId, userId: req.user._id });
    if (existingClaim) {
      return res.status(409).json({
        success: false,
        message: 'You have already submitted a claim for this item',
      });
    }

    const claim = await Claim.create({
      itemId,
      userId: req.user._id,
      collegeId: req.user.collegeId,
      mobile: req.user.mobile,
      answers: answers || [],
    });

    return res.status(201).json({ success: true, message: 'Claim submitted successfully', claim });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/claims (admin only) ────────────────────────────────────────────
export const getAllClaims = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status) filter.status = status;

    const claims = await Claim.find(filter)
      .sort({ createdAt: -1 })
      .populate('itemId', 'title type category location date imageUrl')
      .populate('userId', 'name email collegeId mobile');

    return res.status(200).json({ success: true, count: claims.length, claims });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PUT /api/claims/:id/approve (admin only) ─────────────────────────────────
export const approveClaim = async (req, res) => {
  try {
    const claim = await Claim.findById(req.params.id);
    if (!claim) {
      return res.status(404).json({ success: false, message: 'Claim not found' });
    }

    claim.status = 'approved';
    await claim.save();

    // Mark the item as claimed
    await Item.findByIdAndUpdate(claim.itemId, { status: 'claimed' });

    return res.status(200).json({ success: true, message: 'Claim approved', claim });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PUT /api/claims/:id/reject (admin only) ──────────────────────────────────
export const rejectClaim = async (req, res) => {
  try {
    const claim = await Claim.findById(req.params.id);
    if (!claim) {
      return res.status(404).json({ success: false, message: 'Claim not found' });
    }

    claim.status = 'rejected';
    await claim.save();

    return res.status(200).json({ success: true, message: 'Claim rejected', claim });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
