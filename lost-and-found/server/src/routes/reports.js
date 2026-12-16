import express from 'express';
import Report from '../models/Report.js';
import Item from '../models/Item.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// POST /api/reports
router.post('/', protect, async (req, res, next) => {
  try {
    const { itemId, reason, details } = req.body;
    if (!itemId || !reason) {
      return res.status(400).json({ message: 'Item ID and report reason are required.' });
    }

    const item = await Item.findById(itemId);
    if (!item || item.status === 'removed') {
      return res.status(404).json({ message: 'Reported item not found.' });
    }

    if (item.userId.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot report your own post.' });
    }

    const existingPending = await Report.findOne({
      itemId,
      reporterId: req.user._id,
      status: 'pending',
    });

    if (existingPending) {
      return res.status(409).json({ message: 'You have already submitted a pending report for this item.' });
    }

    const report = await Report.create({
      itemId,
      reporterId: req.user._id,
      reason,
      details: (details || '').trim(),
    });

    res.status(201).json({
      report,
      message: 'Thank you. Our moderation team will review this report.',
    });
  } catch (err) {
    next(err);
  }
});

export default router;
