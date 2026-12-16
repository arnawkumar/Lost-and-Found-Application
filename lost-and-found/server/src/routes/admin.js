import express from 'express';
import User from '../models/User.js';
import Item from '../models/Item.js';
import Report from '../models/Report.js';
import Category from '../models/Category.js';
import Notification from '../models/Notification.js';
import { protect, requireAdmin } from '../middleware/auth.js';
import { deleteImage } from '../config/cloudinary.js';

const router = express.Router();

router.use(protect, requireAdmin);

// GET /api/admin/stats
router.get('/stats', async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalPosts,
      lostPosts,
      foundPosts,
      reunitedItems,
      pendingReports,
      totalCategories,
    ] = await Promise.all([
      User.countDocuments(),
      Item.countDocuments({ status: { $ne: 'removed' } }),
      Item.countDocuments({ type: 'lost', status: { $ne: 'removed' } }),
      Item.countDocuments({ type: 'found', status: { $ne: 'removed' } }),
      Item.countDocuments({ status: 'reunited' }),
      Report.countDocuments({ status: 'pending' }),
      Category.countDocuments(),
    ]);

    res.json({
      totalUsers,
      totalPosts,
      lostPosts,
      foundPosts,
      reunitedItems,
      pendingReports,
      totalCategories,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/users
router.get('/users', async (req, res, next) => {
  try {
    const { q } = req.query;
    const filter = q
      ? {
          $or: [
            { name: { $regex: q.trim(), $options: 'i' } },
            { email: { $regex: q.trim(), $options: 'i' } },
          ],
        }
      : {};

    const users = await User.find(filter).sort({ createdAt: -1 }).select('-passwordHash');
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:id
router.patch('/users/:id', async (req, res, next) => {
  try {
    const { role, isBlocked } = req.body;
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot modify your own admin status or block yourself.' });
    }

    const user = await User.findById(req.params.id).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (role === 'user' || role === 'admin') user.role = role;
    if (typeof isBlocked === 'boolean') user.isBlocked = isBlocked;

    await user.save();
    res.json({ user, message: 'User updated successfully.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/items
router.get('/items', async (req, res, next) => {
  try {
    const { type, status, q } = req.query;
    const filter = {};
    if (type === 'lost' || type === 'found') filter.type = type;
    if (status && status !== 'all') filter.status = status;
    if (q && q.trim()) {
      filter.$or = [
        { itemName: { $regex: q.trim(), $options: 'i' } },
        { location: { $regex: q.trim(), $options: 'i' } },
        { category: { $regex: q.trim(), $options: 'i' } },
      ];
    }

    const items = await Item.find(filter)
      .sort({ createdAt: -1 })
      .populate('userId', '_id name email profileImage role');

    res.json({ items });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/items/:id
router.delete('/items/:id', async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found.' });
    }

    if (item.imagePublicId) {
      await deleteImage(item.imagePublicId);
    }

    await Report.updateMany(
      { itemId: item._id, status: 'pending' },
      {
        status: 'action_taken',
        adminNote: 'Post deleted by administrator.',
        resolvedBy: req.user._id,
        resolvedAt: new Date(),
      }
    );

    await Notification.create({
      userId: item.userId,
      type: 'system',
      title: 'Post Removed by Moderator',
      message: `Your post "${item.itemName}" was removed by an administrator for violating community guidelines.`,
      link: '/dashboard',
    });

    await Item.findByIdAndDelete(item._id);
    res.json({ message: 'Post deleted by administrator.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/reports
router.get('/reports', async (_req, res, next) => {
  try {
    const reports = await Report.find()
      .sort({ status: 1, createdAt: -1 })
      .populate('itemId', '_id itemName type category location imageUrl status userId')
      .populate('reporterId', '_id name email profileImage');

    res.json({ reports });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/reports/:id
router.patch('/reports/:id', async (req, res, next) => {
  try {
    const { status, adminNote, deleteItem } = req.body;
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: 'Report not found.' });
    }

    if (deleteItem && report.itemId) {
      const item = await Item.findById(report.itemId);
      if (item) {
        if (item.imagePublicId) await deleteImage(item.imagePublicId);
        await Notification.create({
          userId: item.userId,
          type: 'system',
          title: 'Post Removed After Review',
          message: `Your post "${item.itemName}" was removed following a community report.`,
          link: '/dashboard',
        });
        await Item.findByIdAndDelete(item._id);
      }
      report.status = 'action_taken';
    } else if (status === 'dismissed' || status === 'action_taken') {
      report.status = status;
    }

    if (adminNote !== undefined) report.adminNote = adminNote.trim();
    report.resolvedBy = req.user._id;
    report.resolvedAt = new Date();
    await report.save();

    res.json({ report, message: 'Report updated.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/categories
router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await Category.find().sort({ order: 1, name: 1 });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/categories
router.post('/categories', async (req, res, next) => {
  try {
    const { name, icon, description, order } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Category name is required.' });
    }
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const category = await Category.create({
      name: name.trim(),
      slug,
      icon: icon || 'Package',
      description: (description || '').trim(),
      order: Number(order) || 99,
      isActive: true,
    });

    res.status(201).json({ category, message: 'Category created.' });
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/categories/:id
router.put('/categories/:id', async (req, res, next) => {
  try {
    const { name, icon, description, isActive, order } = req.body;
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found.' });
    }

    if (name !== undefined && name.trim()) {
      category.name = name.trim();
      category.slug = name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    }
    if (icon !== undefined) category.icon = icon;
    if (description !== undefined) category.description = description.trim();
    if (typeof isActive === 'boolean') category.isActive = isActive;
    if (order !== undefined) category.order = Number(order);

    await category.save();
    res.json({ category, message: 'Category updated.' });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/categories/:id
router.delete('/categories/:id', async (req, res, next) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found.' });
    }
    res.json({ message: 'Category deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
