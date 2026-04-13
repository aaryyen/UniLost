import mongoose from 'mongoose';
import Claim, { CUSTODY_TYPES } from '../models/Claim.js';
import User from '../models/User.js';
import LostReport from '../models/LostReport.js';
import FoundReport from '../models/FoundReport.js';
import { createNotification } from '../utils/createNotification.js';

const isValidObjectId = (value) => mongoose.Types.ObjectId.isValid(value);

// ---------- ERROR HELPERS ----------
const sendValidationError = (res, message, details = []) => {
  return res.status(400).json({
    success: false,
    message,
    ...(details.length ? { errors: details } : {}),
  });
};

const handleControllerError = (res, error) => {
  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map((e) => e.message);
    return sendValidationError(res, 'Validation failed', errors);
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'A claim already exists for this lost/found report pair',
    });
  }

  return res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
};

const notifySafely = async (task, contextLabel) => {
  try {
    await task();
  } catch (error) {
    console.error(`[Claim] ${contextLabel}:`, error?.message || error);
  }
};

// ---------- VALIDATION ----------
const validateCreateClaimPayload = (payload) => {
  const errors = [];

  const requiredFields = ['lostReportId', 'foundReportId', 'finderId', 'proofText'];

  requiredFields.forEach((field) => {
    if (!payload[field]) errors.push(`${field} is required`);
  });

  ['lostReportId', 'foundReportId', 'finderId'].forEach((field) => {
    if (payload[field] && !isValidObjectId(payload[field])) {
      errors.push(`${field} must be a valid ObjectId`);
    }
  });

  if (payload.custodyType && !CUSTODY_TYPES.includes(payload.custodyType)) {
    errors.push('custodyType must be either finder or admin');
  }

  if (payload.proofText && typeof payload.proofText !== 'string') {
    errors.push('proofText must be a string');
  }

  return errors;
};

const validateClaimId = (res, id) => {
  if (!isValidObjectId(id)) {
    sendValidationError(res, 'Claim id must be a valid ObjectId');
    return false;
  }
  return true;
};

// ---------- CREATE CLAIM ----------
export const createClaim = async (req, res) => {
  try {
    const payload = {
      lostReportId: req.body.lostReportId,
      foundReportId: req.body.foundReportId,
      claimerId: req.user._id, // 🔐 SECURE
      finderId: req.body.finderId,
      proofText: req.body.proofText,
      custodyType: req.body.custodyType || 'finder',
      status: 'pending',
    };

    const errors = validateCreateClaimPayload(payload);
    if (errors.length) {
      return sendValidationError(res, 'Invalid claim data', errors);
    }

    // ✅ Verify users exist
    const users = await User.find({
      _id: { $in: [payload.claimerId, payload.finderId] },
    }).select('_id');

    if (users.length !== 2) {
      return sendValidationError(res, 'Invalid users');
    }

    // ✅ Verify reports
    const lostReport = await LostReport.findById(payload.lostReportId);
    if (!lostReport) {
      return res.status(404).json({ success: false, message: 'Lost report not found' });
    }

    // 🔐 Ownership check
    if (String(lostReport.userId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only claim your own lost reports',
      });
    }

    const foundReport = await FoundReport.findById(payload.foundReportId);
    if (!foundReport) {
      return res.status(404).json({ success: false, message: 'Found report not found' });
    }

    const claim = await Claim.create(payload);

    await notifySafely(
      () =>
        createNotification({
          userId: payload.finderId,
          type: 'CLAIM_SUBMITTED',
          message: 'Someone has claimed your found item',
          relatedId: claim._id,
        }),
      'Failed to notify finder for claim submission'
    );

    await notifySafely(async () => {
      const admins = await User.find({ role: 'admin' }).select('_id');
      await Promise.allSettled(
        admins.map((admin) =>
          createNotification({
            userId: admin._id,
            type: 'CLAIM_SUBMITTED',
            message: 'New claim submitted',
            relatedId: claim._id,
          })
        )
      );
    }, 'Failed to notify admins for claim submission');

    return res.status(201).json({
      success: true,
      message: 'Claim created successfully',
      claim,
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

// ---------- UPDATE STATUS ----------
const updateClaimStatus = async (req, res, status) => {
  try {
    if (!validateClaimId(res, req.params.id)) return;

    const claim = await Claim.findById(req.params.id);

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: 'Claim not found',
      });
    }

    // ✅ STATE TRANSITION CHECK
    if (!claim.canTransitionTo(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot transition from ${claim.status} to ${status}`,
      });
    }

    // 🔐 AUTHORIZATION
    if (status === 'accepted' || status === 'rejected') {
      if (req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Only admin can accept or reject claims',
        });
      }
    }

    if (status === 'completed') {
      if (String(req.user._id) !== String(claim.claimerId)) {
        return res.status(403).json({
          success: false,
          message: 'Only claimer can complete claim',
        });
      }
    }

    // ✅ APPLY UPDATE
    claim.status = status;
    claim.lastActivityAt = new Date();

    if (status === 'completed') {
      claim.resolvedAt = new Date();

      // ✅ Update reports
      await LostReport.findByIdAndUpdate(claim.lostReportId, {
        status: 'resolved',
      });

      await FoundReport.findByIdAndUpdate(claim.foundReportId, {
        status: 'resolved',
      });
    }

    await claim.save();

    if (status === 'accepted') {
      await notifySafely(
        () =>
          createNotification({
            userId: claim.claimerId,
            type: 'CLAIM_UPDATE',
            message: 'Your claim has been accepted',
            relatedId: claim._id,
          }),
        'Failed to notify claimer on accept'
      );

      await notifySafely(async () => {
        if (claim.contactShared === true) {
          return;
        }

        const [claimer, finder] = await Promise.all([
          User.findById(claim.claimerId).select('mobile'),
          User.findById(claim.finderId).select('mobile'),
        ]);

        if (claim.custodyType === 'finder') {
          const claimerMessage = finder?.mobile
            ? `Your claim is accepted. Contact finder at: ${finder.mobile}`
            : 'Your claim is accepted. Contact finder.';
          const finderMessage = claimer?.mobile
            ? `Claim accepted. Contact claimer at: ${claimer.mobile}`
            : 'Claim accepted. Contact claimer.';

          await Promise.allSettled([
            createNotification({
              userId: claim.claimerId,
              type: 'CLAIM_UPDATE',
              message: claimerMessage,
              relatedId: claim._id,
            }),
            createNotification({
              userId: claim.finderId,
              type: 'CLAIM_UPDATE',
              message: finderMessage,
              relatedId: claim._id,
            }),
          ]);
        }

        if (claim.custodyType === 'admin') {
          const admin = await User.findOne({ role: 'admin' }).select('mobile');
          const claimerMessage = admin?.mobile
            ? `Your item is available at the lost & found. Contact admin at: ${admin.mobile}`
            : 'Your item is available at the lost & found. Contact admin.';

          await createNotification({
            userId: claim.claimerId,
            type: 'CLAIM_UPDATE',
            message: claimerMessage,
            relatedId: claim._id,
          });
        }

        claim.contactShared = true;
        await claim.save();
      }, 'Failed to complete contact sharing on accept');
    }

    if (status === 'rejected') {
      await notifySafely(
        () =>
          createNotification({
            userId: claim.claimerId,
            type: 'CLAIM_UPDATE',
            message: 'Your claim has been rejected',
            relatedId: claim._id,
          }),
        'Failed to notify claimer on reject'
      );
    }

    if (status === 'completed') {
      await notifySafely(
        async () => {
          await Promise.allSettled([
            createNotification({
              userId: claim.claimerId,
              type: 'ITEM_RECEIVED',
              message: 'Item successfully returned',
              relatedId: claim._id,
            }),
            createNotification({
              userId: claim.finderId,
              type: 'ITEM_RECEIVED',
              message: 'Item successfully returned',
              relatedId: claim._id,
            }),
          ]);
        },
        'Failed to notify users on complete'
      );
    }

    return res.status(200).json({
      success: true,
      message: `Claim ${status}`,
      claim,
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

// ---------- EXPORT ROUTES ----------
export const acceptClaim = (req, res) =>
  updateClaimStatus(req, res, 'accepted');

export const rejectClaim = (req, res) =>
  updateClaimStatus(req, res, 'rejected');

export const completeClaim = (req, res) =>
  updateClaimStatus(req, res, 'completed');
