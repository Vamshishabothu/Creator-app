import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    email: { type: String, trim: true, lowercase: true, sparse: true, unique: true },
    phone: { type: String, trim: true, sparse: true, unique: true },
    passwordHash: { type: String },
    authProvider: {
      type: String,
      enum: ['email', 'phone', 'google', 'apple'],
      default: 'email',
    },
    isVerified: { type: Boolean, default: false },
    firstName: { type: String, trim: true, default: '' },
    lastName: { type: String, trim: true, default: '' },
    username: { type: String, trim: true, lowercase: true, sparse: true, unique: true },
    avatarUrl: { type: String, default: '' },
    hasCompletedOnboarding: { type: Boolean, default: false },
    hasStartedBookings: { type: Boolean, default: true },
    websiteTheme: {
      color: { type: String, enum: ['purple', 'charcoal', 'orange', 'red'], default: 'purple' },
      font: { type: String, enum: ['Geist', 'Figtree', 'DM Sans', 'Urbanist'], default: 'Geist' },
    },
  },
  { timestamps: true }
);

export const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
