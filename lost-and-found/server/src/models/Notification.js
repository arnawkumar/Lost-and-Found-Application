import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['message', 'reunited', 'system', 'report', 'coin_reward', 'report_match'],
      default: 'system',
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    link: {
      type: String,
      default: '/dashboard',
    },
    relatedItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      default: null,
    },
    matchKey: {
      type: String,
      select: false,
    },
    read: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index(
  { userId: 1, matchKey: 1 },
  {
    unique: true,
    partialFilterExpression: { type: 'report_match', matchKey: { $type: 'string' } },
  }
);

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
