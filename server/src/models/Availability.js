import mongoose from 'mongoose';

const timeSlotSchema = new mongoose.Schema(
  {
    start: { type: String, required: true },
    end: { type: String, required: true },
  },
  { _id: false }
);

const dayScheduleSchema = new mongoose.Schema(
  {
    day: { type: String, required: true },
    enabled: { type: Boolean, default: true },
    slots: { type: [timeSlotSchema], default: [] },
  },
  { _id: false }
);

const unavailableRangeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    allDay: { type: Boolean, default: true },
  },
  { _id: false }
);

const availabilitySchema = new mongoose.Schema(
  {
    creatorId: { type: String, required: true, unique: true },
    timezone: { type: String, default: 'Asia/Kolkata (IST)' },
    bookingSlug: { type: String, default: 'creator.link/aisha' },
    weeklyHours: { type: [dayScheduleSchema], default: [] },
    unavailableDays: { type: [unavailableRangeSchema], default: [] },
    bookingRules: {
      breakMinutes: { type: Number, default: 15 },
      noticeHours: { type: Number, default: 24 },
      bookUpToDays: { type: Number, default: 30 },
    },
  },
  { timestamps: true }
);

export const AvailabilityModel =
  mongoose.models.Availability || mongoose.model('Availability', availabilitySchema);
