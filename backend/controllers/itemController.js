import Item from '../models/Item.js';
import Claim from '../models/Claim.js';
import LostReport from '../models/LostReport.js';
import FoundReport from '../models/FoundReport.js';
import User from '../models/User.js';
import { analyzeImage } from '../services/aiService.js';
import {
  summarizeClaimOverview,
} from '../utils/recoveryLogic.js';
import {
  findTopSimilarItems,
  normalizeEmbedding,
} from '../utils/embeddingSimilarity.js';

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

    const itemPayload = {
      title,
      description,
      category,
      location,
      date,
      type,
      imageUrl,
      reportedBy: req.user._id,
    };

    const item = await Item.create(itemPayload);

    const reportPayload = {
      userId: req.user._id,
      title,
      description,
      category,
      imageUrl,
      location,
      date,
    };

    let report = null;
    if (type === 'lost') {
      report = await LostReport.create(reportPayload);
      console.log('Saved lost report:', report._id);
    } else if (type === 'found') {
      report = await FoundReport.create({
        ...reportPayload,
        custodyType: req.body.custodyType || 'finder',
      });
      console.log('Saved found report:', report._id);
    }

    res.status(201).json({
      success: true,
      message: 'Item reported successfully',
      item,
      report,
      matchedItems: [],
    });

    // Fire-and-forget AI enhancement/matching so the request stays fast.
    const itemId = item?._id || item?.id;
    const imagePath = req.file?.path;
    const safeDescription = description || '';

    setTimeout(() => {
      void runAiEnhancementAndMatching({
        itemId,
        imagePath,
        description: safeDescription,
      });
    }, 0);

    return;
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

async function runAiEnhancementAndMatching({ itemId, imagePath, description }) {
  if (!itemId || !imagePath) {
    return;
  }

  try {
    const aiData = await analyzeImage(imagePath, description);
    if (!aiData) {
      return;
    }

    const updates = {};

    if (aiData.caption) {
      updates.ai_caption = aiData.caption;
    }

    if (aiData.embedding?.length) {
      const normalized = normalizeEmbedding(aiData.embedding);
      if (normalized?.length) {
        updates.ai_embedding = normalized;
      }
    }

    if (Object.keys(updates).length === 0) {
      return;
    }

    await Item.findByIdAndUpdate(itemId, updates);

    if (!updates.ai_embedding?.length) {
      return;
    }

    const existingItems = await Item.find({
      _id: { $ne: itemId },
      ai_embedding: { $exists: true, $ne: [] },
    })
      .select(
        'title description category location date imageUrl ai_caption ai_embedding type reportedBy status createdAt updatedAt'
      )
      .populate('reportedBy', 'name collegeId')
      .lean();

    const matchedItems = findTopSimilarItems(updates.ai_embedding, existingItems, {
      threshold: 0.75,
      limit: 5,
      excludeId: itemId,
    });

    if (matchedItems.length > 0) {
      console.log(
        '[AI Matching] Similar items for new upload (async):',
        matchedItems.map((match) => ({
          itemId: String(match._id || match.id || ''),
          similarityScore: match.similarityScore,
          title: match.title,
          type: match.type,
        }))
      );
    }
  } catch (error) {
    console.error('[AI Matching] Async job failed:', error?.message || error);
  }
}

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
    const [lostReports, foundReports] = await Promise.all([
      LostReport.find({ userId: req.user._id, status: 'active' })
        .sort({ createdAt: -1 })
        .populate('userId', 'name collegeId role'),
      FoundReport.find({
        userId: { $ne: req.user._id },
        status: 'active',
      })
        .sort({ createdAt: -1 })
        .populate('userId', 'name collegeId role'),
    ]);

    const overview = summarizeClaimOverview(lostReports, foundReports, req.user._id);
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
    const { embedding, itemId, type, limit } = req.body || {};

    let queryEmbedding = normalizeEmbedding(embedding);

    if (!queryEmbedding && itemId) {
      const sourceItem = await Item.findById(itemId).select('ai_embedding type');
      if (!sourceItem) {
        return res.status(404).json({ success: false, message: 'Source item not found' });
      }
      queryEmbedding = normalizeEmbedding(sourceItem.ai_embedding);
      if (!queryEmbedding) {
        return res.status(400).json({ success: false, message: 'Source item has no ai_embedding data' });
      }
    }

    if (!queryEmbedding) {
      return res.status(400).json({
        success: false,
        message: 'Provide an embedding array, or an itemId with stored ai_embedding data',
      });
    }

    const maxResults = Number.isFinite(Number(limit)) ? Math.max(1, Math.min(20, Number(limit))) : 5;

    const filter = {
      ai_embedding: { $exists: true, $ne: [] },
    };

    // Optional filter: match within a specific type (lost/found)
    if (type && ['lost', 'found'].includes(type)) {
      filter.type = type;
    }

    if (itemId) {
      filter._id = { $ne: itemId };
    }

    const items = await Item.find(filter)
      .select(
        'title description category location date imageUrl ai_caption ai_embedding type reportedBy status createdAt updatedAt'
      )
      .populate('reportedBy', 'name collegeId')
      .lean();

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

    const matches = findTopSimilarItems(queryEmbedding, items, {
      threshold: 0.75,
      limit: maxResults,
      excludeId: itemId,
    });

    return res.status(200).json({
      success: true,
      matches,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
