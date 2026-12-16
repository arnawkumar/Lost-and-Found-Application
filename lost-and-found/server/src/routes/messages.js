import express from 'express';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import Item from '../models/Item.js';
import Notification from '../models/Notification.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
const SAFE_USER_FIELDS = '_id name profileImage';

// GET /api/messages/conversations
router.get('/conversations', protect, async (req, res, next) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
    })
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

    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Message content cannot be empty.' });
    }

    let conversation = null;
    let targetReceiverId = receiverId;
    let targetItemId = itemId;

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
      if (!targetItemId) {
        return res.status(400).json({ message: 'Item ID is required to start a conversation.' });
      }
      const item = await Item.findOne({ _id: targetItemId, status: { $ne: 'removed' } });
      if (!item) {
        return res.status(404).json({ message: 'Item not found.' });
      }
      targetReceiverId = targetReceiverId || item.userId;

      if (targetReceiverId.toString() === req.user._id.toString()) {
        return res.status(400).json({ message: 'You cannot send a message to yourself.' });
      }

      conversation = await Conversation.findOne({
        itemId: item._id,
        participants: { $all: [req.user._id, targetReceiverId] },
      });

      if (!conversation) {
        conversation = await Conversation.create({
          itemId: item._id,
          participants: [req.user._id, targetReceiverId],
          lastMessage: content.trim().slice(0, 140),
          lastSenderId: req.user._id,
          lastMessageAt: new Date(),
        });
      }
    }

    const message = await Message.create({
      conversationId: conversation._id,
      itemId: targetItemId,
      senderId: req.user._id,
      receiverId: targetReceiverId,
      content: content.trim(),
    });

    conversation.lastMessage = content.trim().slice(0, 140);
    conversation.lastSenderId = req.user._id;
    conversation.lastMessageAt = new Date();
    await conversation.save();

    const itemDoc = await Item.findById(targetItemId).select('itemName');
    await Notification.create({
      userId: targetReceiverId,
      type: 'message',
      title: `New message from ${req.user.name}`,
      message: `Regarding "${itemDoc?.itemName || 'an item'}": ${content.trim().slice(0, 80)}`,
      link: `/dashboard?tab=messages&conversation=${conversation._id}`,
      relatedItemId: targetItemId,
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
