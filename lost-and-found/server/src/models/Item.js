import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['lost', 'found'],
      required: [true, 'Item type (lost or found) is required'],
      index: true,
    },
    itemName: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      minlength: [2, 'Item name must be at least 2 characters'],
      maxlength: [120, 'Item name cannot exceed 120 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    condition: {
      type: String,
      enum: ['New / Like New', 'Good', 'Fair', 'Damaged', 'Unknown'],
      default: 'Unknown',
    },
    imageUrl: {
      type: String,
      default: '',
    },
    imagePublicId: {
      type: String,
      default: '',
    },
    date: {
      type: Date,
      required: [true, 'Date lost or found is required'],
      index: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [160, 'Location cannot exceed 160 characters'],
      index: true,
    },
    additionalDetails: {
      type: String,
      trim: true,
      maxlength: [1000, 'Additional details cannot exceed 1000 characters'],
      default: '',
    },
    contactPreference: {
      type: String,
      trim: true,
      default: 'In-App Messaging',
      maxlength: [120, 'Contact preference cannot exceed 120 characters'],
    },
    status: {
      type: String,
      enum: ['active', 'reunited', 'removed'],
      default: 'active',
      index: true,
    },
    reunitedAt: {
      type: Date,
      default: null,
    },
    rewardedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

itemSchema.index({ itemName: 'text', description: 'text', location: 'text', additionalDetails: 'text' });
itemSchema.index({ status: 1, type: 1, createdAt: -1 });

const Item = mongoose.model('Item', itemSchema);
export default Item;
