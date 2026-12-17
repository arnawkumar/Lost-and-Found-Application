import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    googleId: {
      type: String,
      sparse: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      select: false,
    },
    profileImage: {
      type: String,
      default: '',
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    bio: {
      type: String,
      maxlength: [300, 'Bio cannot exceed 300 characters'],
      default: '',
    },
    defaultContactPreference: {
      type: String,
      enum: ['In-App Messaging', 'In-App Messaging (Urgent Alerts)', 'Verified Handover Only'],
      default: 'In-App Messaging',
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    superCoins: {
      type: Number,
      default: 0,
      min: 0,
    },
    coinAwardedItemIds: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    _id: this._id,
    name: this.name,
    profileImage: this.profileImage,
    bio: this.bio,
    createdAt: this.createdAt,
  };
};

userSchema.methods.toSelfJSON = function toSelfJSON() {
  return {
    _id: this._id,
    googleId: Boolean(this.googleId),
    name: this.name,
    email: this.email,
    profileImage: this.profileImage,
    role: this.role,
    bio: this.bio,
    defaultContactPreference: this.defaultContactPreference,
    superCoins: this.superCoins,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

const User = mongoose.model('User', userSchema);
export default User;
