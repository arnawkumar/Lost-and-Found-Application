import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: true,
      index: true,
    },
    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reason: {
      type: String,
      required: [true, 'Report reason is required'],
      enum: [
        'Spam or Fake Listing',
        'Inappropriate Content',
        'Scam / Suspicious Request',
        'Duplicate Listing',
        'Personal Info Exposed',
        'Other',
      ],
    },
    details: {
      type: String,
      trim: true,
      maxlength: [800, 'Details cannot exceed 800 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'dismissed', 'action_taken'],
      default: 'pending',
      index: true,
    },
    adminNote: {
      type: String,
      default: '',
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const Report = mongoose.model('Report', reportSchema);
export default Report;
