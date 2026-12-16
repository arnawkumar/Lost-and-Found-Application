import express from 'express';
import Item from '../models/Item.js';
import Category from '../models/Category.js';
import Notification from '../models/Notification.js';
import Report from '../models/Report.js';
import { protect } from '../middleware/auth.js';
import { uploadSingleImage } from '../middleware/upload.js';
import { uploadImage, deleteImage } from '../config/cloudinary.js';

const router = express.Router();

const PUBLIC_USER_FIELDS = '_id name profileImage bio createdAt';

function escapeRegex(value = '') {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// GET /api/items/stats
router.get('/stats', async (_req, res, next) => {
  try {
    const [totalLost, totalFound, reunitedCount, activeLost, activeFound, categoryCounts] =
      await Promise.all([
        Item.countDocuments({ type: 'lost', status: { $ne: 'removed' } }),
        Item.countDocuments({ type: 'found', status: { $ne: 'removed' } }),
        Item.countDocuments({ status: 'reunited' }),
        Item.countDocuments({ type: 'lost', status: 'active' }),
        Item.countDocuments({ type: 'found', status: 'active' }),
        Item.aggregate([
          { $match: { status: { $ne: 'removed' } } },
          { $group: { _id: '$category', count: { $sum: 1 } } },
        ]),
      ]);

    const categoryMap = {};
    for (const entry of categoryCounts) {
      categoryMap[entry._id] = entry.count;
    }

    res.json({
      totalLost,
      totalFound,
      reunitedCount,
      activeLost,
      activeFound,
      totalItems: totalLost + totalFound,
      categoryCounts: categoryMap,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/items/categories
router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ order: 1, name: 1 });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

// GET /api/items/mine
router.get('/mine', protect, async (req, res, next) => {
  try {
    const { type } = req.query;
    const filter = {
      userId: req.user._id,
      status: { $ne: 'removed' },
    };
    if (type === 'lost' || type === 'found') {
      filter.type = type;
    }

    const items = await Item.find(filter)
      .sort({ createdAt: -1 })
      .populate('userId', PUBLIC_USER_FIELDS);

    res.json({ items });
  } catch (err) {
    next(err);
  }
});

// GET /api/items
router.get('/', async (req, res, next) => {
  try {
    const {
      type,
      status = 'all',
      category,
      location,
      q,
      dateFrom,
      dateTo,
      sort = 'newest',
      page = 1,
      limit = 12,
    } = req.query;

    const filter = {};

    if (status === 'all') {
      filter.status = { $ne: 'removed' };
    } else if (status === 'active' || status === 'reunited') {
      filter.status = status;
    } else {
      filter.status = { $ne: 'removed' };
    }

    if (type === 'lost' || type === 'found') {
      filter.type = type;
    }

    if (category && category !== 'all') {
      filter.category = category;
    }

    if (location && location.trim()) {
      filter.location = { $regex: escapeRegex(location.trim()), $options: 'i' };
    }

    if (q && q.trim()) {
      const pattern = escapeRegex(q.trim());
      filter.$or = [
        { itemName: { $regex: pattern, $options: 'i' } },
        { description: { $regex: pattern, $options: 'i' } },
        { location: { $regex: pattern, $options: 'i' } },
        { category: { $regex: pattern, $options: 'i' } },
        { additionalDetails: { $regex: pattern, $options: 'i' } },
      ];
    }

    if (dateFrom || dateTo) {
      filter.date = {};
      if (dateFrom) filter.date.$gte = new Date(dateFrom);
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }

    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(48, Math.max(1, parseInt(limit, 10) || 12));
    const sortOrder = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };

    const [items, total] = await Promise.all([
      Item.find(filter)
        .sort(sortOrder)
        .skip((parsedPage - 1) * parsedLimit)
        .limit(parsedLimit)
        .populate('userId', PUBLIC_USER_FIELDS),
      Item.countDocuments(filter),
    ]);

    res.json({
      items,
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        pages: Math.max(1, Math.ceil(total / parsedLimit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/items/:id
router.get('/:id', async (req, res, next) => {
  try {
    const item = await Item.findOne({
      _id: req.params.id,
      status: { $ne: 'removed' },
    }).populate('userId', PUBLIC_USER_FIELDS);

    if (!item) {
      return res.status(404).json({ message: 'Item not found.' });
    }

    res.json({ item });
  } catch (err) {
    next(err);
  }
});

// POST /api/items
router.post('/', protect, uploadSingleImage, async (req, res, next) => {
  try {
    const {
      type,
      itemName,
      category,
      description,
      date,
      location,
      additionalDetails,
      contactPreference,
    } = req.body;

    if (!type || !['lost', 'found'].includes(type)) {
      return res.status(400).json({ message: 'Valid item type (lost or found) is required.' });
    }
    if (!itemName || !category || !description || !date || !location) {
      return res.status(400).json({
        message: 'Item name, category, description, date, and location are required.',
      });
    }

    let imageUrl = '';
    let imagePublicId = '';
    if (req.file) {
      const uploaded = await uploadImage(req.file, 'lost-and-found/items');
      imageUrl = uploaded.url;
      imagePublicId = uploaded.publicId;
    }

    const item = await Item.create({
      userId: req.user._id,
      type,
      itemName: itemName.trim(),
      category: category.trim(),
      description: description.trim(),
      imageUrl,
      imagePublicId,
      date: new Date(date),
      location: location.trim(),
      additionalDetails: (additionalDetails || '').trim(),
      contactPreference: (contactPreference || 'In-App Messaging').trim(),
    });

    await item.populate('userId', PUBLIC_USER_FIELDS);
    res.status(201).json({ item, message: 'Item posted successfully.' });
  } catch (err) {
    next(err);
  }
});

// PUT /api/items/:id
router.put('/:id', protect, uploadSingleImage, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item || item.status === 'removed') {
      return res.status(404).json({ message: 'Item not found.' });
    }

    const isOwner = item.userId.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You are not authorized to edit this item.' });
    }

    const {
      itemName,
      category,
      description,
      date,
      location,
      additionalDetails,
      contactPreference,
      status,
    } = req.body;

    if (itemName !== undefined) item.itemName = itemName.trim();
    if (category !== undefined) item.category = category.trim();
    if (description !== undefined) item.description = description.trim();
    if (date !== undefined) item.date = new Date(date);
    if (location !== undefined) item.location = location.trim();
    if (additionalDetails !== undefined) item.additionalDetails = additionalDetails.trim();
    if (contactPreference !== undefined) item.contactPreference = contactPreference.trim();
    if (status === 'active' || status === 'reunited') {
      item.status = status;
      item.reunitedAt = status === 'reunited' ? item.reunitedAt || new Date() : null;
    }

    if (req.file) {
      if (item.imagePublicId) {
        await deleteImage(item.imagePublicId);
      }
      const uploaded = await uploadImage(req.file, 'lost-and-found/items');
      item.imageUrl = uploaded.url;
      item.imagePublicId = uploaded.publicId;
    }

    await item.save();
    await item.populate('userId', PUBLIC_USER_FIELDS);
    res.json({ item, message: 'Item updated successfully.' });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/items/:id/reunite
router.patch('/:id/reunite', protect, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item || item.status === 'removed') {
      return res.status(404).json({ message: 'Item not found.' });
    }

    const isOwner = item.userId.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You are not authorized to update this item.' });
    }

    item.status = item.status === 'reunited' ? 'active' : 'reunited';
    item.reunitedAt = item.status === 'reunited' ? new Date() : null;
    await item.save();
    await item.populate('userId', PUBLIC_USER_FIELDS);

    if (item.status === 'reunited') {
      await Notification.create({
        userId: item.userId._id,
        type: 'reunited',
        title: 'Item Marked as Reunited!',
        message: `"${item.itemName}" has been marked as successfully reunited.`,
        link: `/items/${item._id}`,
        relatedItemId: item._id,
      });
    }

    res.json({ item, message: `Item marked as ${item.status}.` });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/items/:id
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item || item.status === 'removed') {
      return res.status(404).json({ message: 'Item not found.' });
    }

    const isOwner = item.userId.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You are not authorized to delete this item.' });
    }

    if (item.imagePublicId) {
      await deleteImage(item.imagePublicId);
    }

    await Report.updateMany(
      { itemId: item._id, status: 'pending' },
      { status: 'action_taken', resolvedBy: req.user._id, resolvedAt: new Date() }
    );
    await Item.findByIdAndDelete(item._id);

    res.json({ message: 'Item deleted permanently.' });
  } catch (err) {
    next(err);
  }
});

export default router;
