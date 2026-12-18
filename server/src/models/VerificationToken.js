import mongoose from 'mongoose';

const verificationTokenSchema = new mongoose.Schema(
  {
    target: { type: String, required: true, index: true },
    codeHash: { type: String, required: true },
    purpose: { type: String, enum: ['otp', 'password_reset'], required: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

export const VerificationTokenModel =
  mongoose.models.VerificationToken ||
  mongoose.model('VerificationToken', verificationTokenSchema);
