import Item from '../models/Item.js';
import Claim from '../models/Claim.js';
import User from '../models/User.js';
import {
  summarizeClaimOverview,
} from '../utils/recoveryLogic.js';

// ─── POST /api/items (protected, with image upload) ──────────────────────────
export const createItem = async (req, res) => {
  try {
    const { title, description, category, location, date, type } = req.body;

    // Build the image URL if a file was uploaded
    let imageUrl = null;
    if (req.file) {
      // Serve as a static path frontend can append to base URL
      imageUrl = `/uploads/${req.file.filename}`;
    }

    const item = await Item.create({
      title,
      description,
      category,
      location,
      date,
      type,
      imageUrl,
      reportedBy: req.user._id,
    });

    return res.status(201).json({ success: true, message: 'Item reported successfully', item });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/items ───────────────────────────────────────────────────────────
export const getAllItems = async (req, res) => {
  try {
    const { category, status, sort } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (status) filter.status = status;

    const sortOption = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };

    const items = await Item.find(filter)
      .sort(sortOption)
      .populate('reportedBy', 'name collegeId email mobile');

    return res.status(200).json({ success: true, count: items.length, items });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getMyItems = async (req, res) => {
  try {
    const { type, status, sort } = req.query;
    const filter = { reportedBy: req.user._id };

    if (type) filter.type = type;
    if (status) filter.status = status;

    const sortOption = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };

    const items = await Item.find(filter)
      .sort(sortOption)
      .populate('reportedBy', 'name collegeId email mobile role');

    return res.status(200).json({ success: true, count: items.length, items });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getClaimOverview = async (req, res) => {
  try {
    const [lostReports, foundItems] = await Promise.all([
      Item.find({ reportedBy: req.user._id, type: 'lost' })
        .sort({ createdAt: -1 })
        .populate('reportedBy', 'name collegeId role'),
      Item.find({
        type: 'found',
        reportedBy: { $ne: req.user._id },
        status: { $ne: 'claimed' },
      })
        .sort({ createdAt: -1 })
        .populate('reportedBy', 'name collegeId role'),
    ]);

    const overview = summarizeClaimOverview(lostReports, foundItems, req.user._id);
    return res.status(200).json({ success: true, ...overview });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getContributorSummary = async (req, res) => {
  try {
    const [users, items, claims] = await Promise.all([
      User.find({}).select('name email collegeId role'),
      Item.find({})
        .select('reportedBy type status')
        .populate('reportedBy', 'name email collegeId role'),
      Claim.find({}).select('userId status').populate('userId', 'name email collegeId role'),
    ]);

    const summaryMap = new Map();

    const ensureEntry = (userLike) => {
      const userId = String(userLike?._id || userLike?.id || '');
      if (!userId) {
        return null;
      }

      if (!summaryMap.has(userId)) {
        summaryMap.set(userId, {
          userId,
          name: userLike?.name || 'Campus Member',
          email: userLike?.email || '',
          collegeId: userLike?.collegeId || '',
          role: userLike?.role || 'user',
          reportsSubmitted: 0,
          lostReports: 0,
          foundReports: 0,
          itemsReturned: 0,
          claimsCompleted: 0,
          claimsSubmitted: 0,
        });
      }

      return summaryMap.get(userId);
    };

    users.forEach((user) => {
      ensureEntry(user);
    });

    items.forEach((item) => {
      const entry = ensureEntry(item.reportedBy);
      if (!entry) {
        return;
      }

      entry.reportsSubmitted += 1;
      if (item.type === 'lost') entry.lostReports += 1;
      if (item.type === 'found') entry.foundReports += 1;
      if (item.type === 'found' && ['claimed', 'returned'].includes(item.status)) {
        entry.itemsReturned += 1;
      }
    });

    claims.forEach((claim) => {
      const entry = ensureEntry(claim.userId);
      if (!entry) {
        return;
      }

      entry.claimsSubmitted += 1;
      if (claim.status === 'approved') {
        entry.claimsCompleted += 1;
      }
    });

    const contributors = [...summaryMap.values()].map((entry) => ({
      ...entry,
      campusCredits: (entry.foundReports * 15) + (entry.claimsCompleted * 25),
    }));

    return res.status(200).json({ success: true, count: contributors.length, contributors });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/items/:id ───────────────────────────────────────────────────────
export const getItemById = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id).populate(
      'reportedBy',
      'name collegeId email mobile'
    );
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    const ownerId = String(item?.reportedBy?._id || item?.reportedBy?.id || '');
    const userId = String(req.user?._id || '');

    if (req.user.role !== 'admin' && ownerId !== userId) {
      return res.status(403).json({ success: false, message: 'Access denied for this item' });
    }

    return res.status(200).json({ success: true, item });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/items/type/:type ────────────────────────────────────────────────
export const getItemsByType = async (req, res) => {
  try {
    const { type } = req.params;
    if (!['lost', 'found'].includes(type)) {
      return res.status(400).json({ success: false, message: "Type must be 'lost' or 'found'" });
    }

    const items = await Item.find({ type })
      .sort({ createdAt: -1 })
      .populate('reportedBy', 'name collegeId email mobile');

    return res.status(200).json({ success: true, count: items.length, items });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ─── POST /api/items/match (AI placeholder) ───────────────────────────────────
/**
 * AI Matching Placeholder
 *
 * Accepts an embedding array and compares it against stored item embeddings
 * using cosine similarity. Currently returns mock/fallback results since
 * items won't have real embeddings until the AI pipeline is integrated.
 *
 * Replace the cosineSimilarity section with a real vector search (e.g.,
 * MongoDB Atlas Vector Search or pgvector) when the AI layer is ready.
 */
export const matchItems = async (req, res) => {
  try {
    const { embedding } = req.body;

    if (!embedding || !Array.isArray(embedding)) {
      return res.status(400).json({ success: false, message: 'embedding array is required' });
    }

    // Cosine similarity helper
    const cosineSimilarity = (vecA, vecB) => {
      if (!vecA.length || !vecB.length || vecA.length !== vecB.length) return 0;
      const dot = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
      const magA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
      const magB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
      return magA && magB ? dot / (magA * magB) : 0;
    };

    // Fetch all items that already have embeddings stored
    const items = await Item.find({ embedding: { $not: { $size: 0 } } })
      .select('+embedding')
      .populate('reportedBy', 'name collegeId');

    if (!items.length) {
      // Fallback: return the 3 most-recent open items
      const fallback = await Item.find({ status: 'open' })
        .sort({ createdAt: -1 })
        .limit(3)
        .populate('reportedBy', 'name collegeId');

      return res.status(200).json({
        success: true,
        note: 'No embedded items yet — returning 3 most-recent open items as fallback',
        matches: fallback,
      });
    }

    // Score and sort
    const scored = items
      .map((item) => ({
        item,
        score: cosineSimilarity(embedding, item.embedding),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    return res.status(200).json({
      success: true,
      matches: scored.map(({ item, score }) => ({
        ...item.toObject(),
        similarityScore: parseFloat(score.toFixed(4)),
      })),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
