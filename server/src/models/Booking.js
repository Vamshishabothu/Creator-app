import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    creatorId: { type: String, required: true, index: true },
    fanName: { type: String, required: true },
    fanHandle: { type: String, required: true },
    fanTag: { type: String, default: 'First-time booking' },
    callType: { type: String, enum: ['Video', 'Voice'], default: 'Video' },
    durationMin: { type: Number, default: 30 },
    amount: { type: Number, default: 1500 },
    dateBadgeDay: { type: String, default: 'TODAY' },
    dateBadgeNum: { type: String, default: '5' },
    dateLabel: { type: String, required: true },
    timeLabel: { type: String, required: true },
    note: { type: String, default: '' },
    conflictHint: { type: String, default: '' },
    expiresLabel: { type: String, default: 'Respond in 22h' },
    status: {
      type: String,
      enum: ['pending', 'upcoming', 'join_window', 'live', 'declined', 'completed'],
      default: 'pending',
    },
    declineReason: { type: String, default: '' },
    declineMessage: { type: String, default: '' },
    refunded: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const BookingModel =
  mongoose.models.Booking || mongoose.model('Booking', bookingSchema);
