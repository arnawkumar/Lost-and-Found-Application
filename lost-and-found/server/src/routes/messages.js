import express from 'express';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import Item from '../models/Item.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
const SAFE_USER_FIELDS = '_id name profileImage';

function escapeRegex(value = '') {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// GET /api/messages/people?q=
router.get('/people', protect, async (req, res, next) => {
  try {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (query.length < 2) {
      return res.json({ people: [] });
    }

    const people = await User.find({
      _id: { $ne: req.user._id },
      isBlocked: false,
      name: { $regex: escapeRegex(query), $options: 'i' },
    })
      .select('_id name profileImage bio')
      .sort({ name: 1 })
      .limit(10);

    res.json({ people });
  } catch (err) {
    next(err);
  }
});

// GET /api/messages/conversations
router.get('/conversations', protect, async (req, res, next) => {
  try {
    const filter = { participants: req.user._id };
    if (typeof req.query.itemId === 'string') filter.itemId = req.query.itemId;

    const conversations = await Conversation.find(filter)
      .sort({ lastMessageAt: -1 })
      .populate('itemId', '_id itemName type imageUrl status location')
      .populate('participants', SAFE_USER_FIELDS);

    const unreadByConvo = await Message.aggregate([
      {
        $match: {
          receiverId: req.user._id,
          read: false,
        },
      },
      {
        $group: {
          _id: '$conversationId',
          count: { $sum: 1 },
        },
      },
    ]);

    const unreadMap = {};
    for (const row of unreadByConvo) {
      unreadMap[row._id.toString()] = row.count;
    }

    const enriched = conversations.map((c) => ({
      ...c.toObject(),
      unreadCount: unreadMap[c._id.toString()] || 0,
    }));

    res.json({ conversations: enriched });
  } catch (err) {
    next(err);
  }
});

// GET /api/messages/conversations/:conversationId
router.get('/conversations/:conversationId', protect, async (req, res, next) => {
  try {
    const conversation = await Conversation.findById(req.params.conversationId)
      .populate('itemId', '_id itemName type imageUrl status location userId')
      .populate('participants', SAFE_USER_FIELDS);

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found.' });
    }

    const isParticipant = conversation.participants.some(
      (p) => p._id.toString() === req.user._id.toString()
    );
    if (!isParticipant) {
      return res.status(403).json({ message: 'You do not have access to this conversation.' });
    }

    await Message.updateMany(
      {
        conversationId: conversation._id,
        receiverId: req.user._id,
        read: false,
      },
      { read: true }
    );

    const messages = await Message.find({ conversationId: conversation._id })
      .sort({ createdAt: 1 })
      .populate('senderId', SAFE_USER_FIELDS);

    res.json({ conversation, messages });
  } catch (err) {
    next(err);
  }
});

// POST /api/messages
router.post('/', protect, async (req, res, next) => {
  try {
    const { itemId, receiverId, conversationId, content } = req.body;

    if (typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({ message: 'Message content cannot be empty.' });
    }
    if (content.trim().length > 2000) {
      return res.status(400).json({ message: 'Message cannot exceed 2000 characters.' });
    }

    let conversation = null;
    let targetReceiverId = receiverId;
    let targetItemId = null;

    if (conversationId) {
      conversation = await Conversation.findById(conversationId);
      if (!conversation) {
        return res.status(404).json({ message: 'Conversation not found.' });
      }
      const isParticipant = conversation.participants.some(
        (p) => p.toString() === req.user._id.toString()
      );
      if (!isParticipant) {
        return res.status(403).json({ message: 'You are not part of this conversation.' });
      }
      targetItemId = conversation.itemId;
      targetReceiverId = conversation.participants.find(
        (p) => p.toString() !== req.user._id.toString()
      );
    } else {
      let itemForMessage = null;
      if (itemId) {
        itemForMessage = await Item.findOne({ _id: itemId, status: { $ne: 'removed' } });
        if (!itemForMessage) {
          return res.status(404).json({ message: 'Item not found.' });
        }
        targetReceiverId = targetReceiverId || itemForMessage.userId;
      }

      if (!targetReceiverId) {
        return res.status(400).json({ message: 'A recipient is required to start a conversation.' });
      }
      if (targetReceiverId.toString() === req.user._id.toString()) {
        return res.status(400).json({ message: 'You cannot send a message to yourself.' });
      }

      const recipient = await User.findOne({ _id: targetReceiverId, isBlocked: false });
      if (!recipient) {
        return res.status(404).json({ message: 'Recipient not found.' });
      }

      if (itemId) {
        if (itemForMessage.userId.toString() !== targetReceiverId.toString()) {
          return res.status(400).json({ message: 'Item messages must be sent to the item poster.' });
        }
        targetItemId = itemForMessage._id;
      }

      conversation = await Conversation.findOne({
        itemId: targetItemId,
        participants: { $all: [req.user._id, targetReceiverId], $size: 2 },
      });

      if (!conversation) {
        conversation = await Conversation.create({
          ...(targetItemId ? { itemId: targetItemId } : {}),
          participants: [req.user._id, targetReceiverId],
          lastMessage: content.trim().slice(0, 140),
          lastSenderId: req.user._id,
          lastMessageAt: new Date(),
        });
      }
    }

    const message = await Message.create({
      conversationId: conversation._id,
      ...(targetItemId ? { itemId: targetItemId } : {}),
      senderId: req.user._id,
      receiverId: targetReceiverId,
      content: content.trim(),
    });

    conversation.lastMessage = content.trim().slice(0, 140);
    conversation.lastSenderId = req.user._id;
    conversation.lastMessageAt = new Date();
    await conversation.save();

    const itemDoc = targetItemId
      ? await Item.findById(targetItemId).select('itemName')
      : null;
    await Notification.create({
      userId: targetReceiverId,
      type: 'message',
      title: `New message from ${req.user.name}`,
      message: itemDoc
        ? `Regarding "${itemDoc.itemName}": ${content.trim().slice(0, 80)}`
        : content.trim().slice(0, 100),
      link: `/dashboard?tab=messages&conversation=${conversation._id}`,
      ...(targetItemId ? { relatedItemId: targetItemId } : {}),
    });

    await message.populate('senderId', SAFE_USER_FIELDS);

    res.status(201).json({
      message: message,
      conversationId: conversation._id,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
