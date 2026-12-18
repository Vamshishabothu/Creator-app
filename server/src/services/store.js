import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { isUsingMemoryStore } from '../config/db.js';
import { UserModel } from '../models/User.js';
import { VerificationTokenModel } from '../models/VerificationToken.js';
import { AvailabilityModel } from '../models/Availability.js';
import { BookingModel } from '../models/Booking.js';

export const DEFAULT_WEEKLY_HOURS = [
  {
    day: 'Monday',
    enabled: true,
    slots: [
      { start: '10:00 AM', end: '1:00 PM' },
      { start: '3:00 PM', end: '6:00 PM' },
    ],
  },
  {
    day: 'Tuesday',
    enabled: true,
    slots: [
      { start: '10:00 AM', end: '1:00 PM' },
      { start: '2:00 PM', end: '6:00 PM' },
    ],
  },
  {
    day: 'Wednesday',
    enabled: true,
    slots: [{ start: '10:00 AM', end: '6:00 PM' }],
  },
  {
    day: 'Thursday',
    enabled: true,
    slots: [
      { start: '11:00 AM', end: '1:00 PM' },
      { start: '2:00 PM', end: '6:00 PM' },
    ],
  },
  {
    day: 'Friday',
    enabled: true,
    slots: [{ start: '10:00 AM', end: '4:00 PM' }],
  },
  {
    day: 'Saturday',
    enabled: true,
    slots: [{ start: '11:00 AM', end: '2:00 PM' }],
  },
  {
    day: 'Sunday',
    enabled: false,
    slots: [],
  },
];

export const DEFAULT_UNAVAILABLE_DAYS = [
  {
    id: 'unavail-1',
    title: 'Travelling',
    startDate: '2026-10-15',
    endDate: '2026-10-18',
    allDay: true,
  },
];

export const DEFAULT_BOOKING_RULES = {
  breakMinutes: 15,
  noticeHours: 24,
  bookUpToDays: 30,
};

function createSeedBookings(creatorId) {
  return [
    {
      _id: 'bk-priya',
      creatorId,
      fanName: 'Priya Sharma',
      fanHandle: '@priya.wellness',
      fanTag: 'First-time booking',
      callType: 'Video',
      durationMin: 30,
      amount: 1500,
      dateBadgeDay: 'THU',
      dateBadgeNum: '8',
      dateLabel: 'Thu, Oct 8',
      timeLabel: '4:00 – 4:30 PM',
      note: 'Excited to chat about my wellness routine — first time booking! I’d love tips on building a morning habit.',
      conflictHint: '1 other request for this time · the first one you accept gets the slot',
      expiresLabel: 'Respond in 22h',
      status: 'pending',
    },
    {
      _id: 'bk-rohan',
      creatorId,
      fanName: 'Rohan Mehta',
      fanHandle: '@rohan.lifts',
      fanTag: 'Booked 2 calls before',
      callType: 'Voice',
      durationMin: 15,
      amount: 800,
      dateBadgeDay: 'FRI',
      dateBadgeNum: '9',
      dateLabel: 'Fri, Oct 9',
      timeLabel: '11:00 – 11:15 AM',
      note: 'Quick fitness Q&A, following up on your last reel.',
      conflictHint: '',
      expiresLabel: 'Respond in 40h',
      status: 'pending',
    },
    {
      _id: 'bk-kabir',
      creatorId,
      fanName: 'Kabir Singh',
      fanHandle: '@kabir.studio',
      fanTag: 'Returning fan',
      callType: 'Video',
      durationMin: 30,
      amount: 1500,
      dateBadgeDay: 'TODAY',
      dateBadgeNum: '5',
      dateLabel: 'Today',
      timeLabel: '4:00 – 4:30 PM',
      note: 'Looking forward to reviewing our upcoming workshop schedule.',
      conflictHint: '',
      expiresLabel: 'Starts in 2h 15m',
      status: 'upcoming',
    },
    {
      _id: 'bk-ananya',
      creatorId,
      fanName: 'Ananya Rao',
      fanHandle: '@ananya.reads',
      fanTag: 'First-time booking',
      callType: 'Voice',
      durationMin: 15,
      amount: 800,
      dateBadgeDay: 'WED',
      dateBadgeNum: '7',
      dateLabel: 'Wed, Oct 7',
      timeLabel: '6:00 – 6:15 PM',
      note: 'Advice on growing a book club community.',
      conflictHint: '',
      expiresLabel: '',
      status: 'upcoming',
    },
    {
      _id: 'bk-meera',
      creatorId,
      fanName: 'Meera Iyer',
      fanHandle: '@meera.art',
      fanTag: 'First-time booking',
      callType: 'Video',
      durationMin: 30,
      amount: 1500,
      dateBadgeDay: 'SAT',
      dateBadgeNum: '10',
      dateLabel: 'Sat, Oct 10',
      timeLabel: '12:00 – 12:30 PM',
      note: 'Portfolio critique and pricing tips.',
      conflictHint: '',
      expiresLabel: '',
      status: 'upcoming',
    },
  ];
}

const memoryUsers = new Map();
const memoryTokens = new Map();
const memoryAvailability = new Map();
const memoryBookings = new Map();

function seedMemoryUsers() {
  if (memoryUsers.size > 0) return;
  const seedId = 'creator-aanya-1';
  const passwordHash = bcrypt.hashSync('Password@123', 10);
  memoryUsers.set(seedId, {
    _id: seedId,
    email: 'aanya@example.com',
    phone: '+91 98765 43210',
    passwordHash,
    authProvider: 'email',
    isVerified: true,
    firstName: 'Aanya',
    lastName: 'Kapoor',
    username: 'aanya',
    avatarUrl: '',
    hasCompletedOnboarding: true,
    hasStartedBookings: true,
    websiteTheme: { color: 'purple', font: 'Geist' },
  });
  memoryAvailability.set(seedId, {
    creatorId: seedId,
    timezone: 'Asia/Kolkata (IST)',
    bookingSlug: 'creator.link/aanya',
    weeklyHours: structuredClone(DEFAULT_WEEKLY_HOURS),
    unavailableDays: structuredClone(DEFAULT_UNAVAILABLE_DAYS),
    bookingRules: structuredClone(DEFAULT_BOOKING_RULES),
  });
  memoryBookings.set(seedId, createSeedBookings(seedId));
}

seedMemoryUsers();

export async function seedMongoIfEmpty() {
  if (isUsingMemoryStore()) return;
  const count = await UserModel.countDocuments();
  if (count > 0) return;

  const passwordHash = bcrypt.hashSync('Password@123', 10);
  const created = await UserModel.create({
    email: 'aanya@example.com',
    phone: '+91 98765 43210',
    passwordHash,
    authProvider: 'email',
    isVerified: true,
    firstName: 'Aanya',
    lastName: 'Kapoor',
    username: 'aanya',
    avatarUrl: '',
    hasCompletedOnboarding: true,
    hasStartedBookings: true,
    websiteTheme: { color: 'purple', font: 'Geist' },
  });
  await ensureCreatorWorkspace(String(created._id));
  console.log('[DB] Seeded default creator aanya@example.com in MongoDB.');
}

function normalizeUser(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  delete obj.passwordHash;
  return { ...obj, id: String(obj._id) };
}

export async function findUserByIdentifier(identifier) {
  const clean = identifier.trim();
  const lower = clean.toLowerCase();
  if (isUsingMemoryStore()) {
    for (const user of memoryUsers.values()) {
      if (user.email === lower || user.phone === clean) {
        return { ...user, id: String(user._id) };
      }
    }
    return null;
  }
  const user = await UserModel.findOne({
    $or: [{ email: lower }, { phone: clean }],
  });
  return user ? { ...user.toObject(), id: String(user._id) } : null;
}

export async function findUserById(id) {
  if (isUsingMemoryStore()) {
    const user = memoryUsers.get(String(id));
    return user ? normalizeUser(user) : null;
  }
  const user = await UserModel.findById(id);
  return normalizeUser(user);
}

export async function isUsernameAvailable(username, currentUserId) {
  const clean = username.trim().toLowerCase();
  const reserved = new Set(['admin', 'support', 'creators', 'aanya_taken', 'maya']);
  if (!clean || clean.length < 3 || reserved.has(clean)) {
    return false;
  }
  if (isUsingMemoryStore()) {
    for (const user of memoryUsers.values()) {
      if (user.username === clean && String(user._id) !== String(currentUserId)) {
        return false;
      }
    }
    return true;
  }
  const existing = await UserModel.findOne({ username: clean });
  if (!existing) return true;
  return String(existing._id) === String(currentUserId);
}

export async function createUser(data) {
  if (isUsingMemoryStore()) {
    const id = `creator-${crypto.randomUUID().slice(0, 8)}`;
    const user = {
      _id: id,
      email: data.email?.toLowerCase(),
      phone: data.phone,
      passwordHash: data.passwordHash,
      authProvider: data.authProvider || 'email',
      isVerified: Boolean(data.isVerified),
      firstName: data.firstName || '',
      lastName: data.lastName || '',
      username: data.username?.toLowerCase(),
      avatarUrl: data.avatarUrl || '',
      hasCompletedOnboarding: Boolean(data.hasCompletedOnboarding),
      hasStartedBookings: data.hasStartedBookings ?? true,
      websiteTheme: data.websiteTheme || { color: 'purple', font: 'Geist' },
    };
    memoryUsers.set(id, user);
    await ensureCreatorWorkspace(id);
    return normalizeUser(user);
  }
  const created = await UserModel.create(data);
  await ensureCreatorWorkspace(String(created._id));
  return normalizeUser(created);
}

export async function updateUser(id, patch) {
  if (isUsingMemoryStore()) {
    const existing = memoryUsers.get(String(id));
    if (!existing) return null;
    const updated = { ...existing, ...patch };
    memoryUsers.set(String(id), updated);
    return normalizeUser(updated);
  }
  const updated = await UserModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
  return normalizeUser(updated);
}

export async function saveVerificationToken({ target, rawCode, purpose, ttlMinutes = 10 }) {
  const codeHash = crypto.createHash('sha256').update(String(rawCode)).digest('hex');
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);
  const key = `${purpose}:${target.toLowerCase()}`;

  if (isUsingMemoryStore()) {
    memoryTokens.set(key, { codeHash, expiresAt });
    return;
  }

  await VerificationTokenModel.deleteMany({ target: target.toLowerCase(), purpose });
  await VerificationTokenModel.create({
    target: target.toLowerCase(),
    codeHash,
    purpose,
    expiresAt,
  });
}

export async function verifyAndConsumeToken({ target, rawCode, purpose }) {
  const codeHash = crypto.createHash('sha256').update(String(rawCode)).digest('hex');
  const key = `${purpose}:${target.toLowerCase()}`;

  if (isUsingMemoryStore()) {
    const record = memoryTokens.get(key);
    if (!record || record.expiresAt < new Date()) return false;
    if (record.codeHash !== codeHash) return false;
    memoryTokens.delete(key);
    return true;
  }

  const record = await VerificationTokenModel.findOne({
    target: target.toLowerCase(),
    purpose,
    expiresAt: { $gt: new Date() },
  });
  if (!record || record.codeHash !== codeHash) return false;
  await VerificationTokenModel.deleteOne({ _id: record._id });
  return true;
}

export async function ensureCreatorWorkspace(creatorId) {
  const cid = String(creatorId);
  if (isUsingMemoryStore()) {
    if (!memoryAvailability.has(cid)) {
      memoryAvailability.set(cid, {
        creatorId: cid,
        timezone: 'Asia/Kolkata (IST)',
        bookingSlug: 'creator.link/aisha',
        weeklyHours: structuredClone(DEFAULT_WEEKLY_HOURS),
        unavailableDays: structuredClone(DEFAULT_UNAVAILABLE_DAYS),
        bookingRules: structuredClone(DEFAULT_BOOKING_RULES),
      });
    }
    if (!memoryBookings.has(cid)) {
      memoryBookings.set(cid, createSeedBookings(cid));
    }
    return;
  }

  const existingAvail = await AvailabilityModel.findOne({ creatorId: cid });
  if (!existingAvail) {
    await AvailabilityModel.create({
      creatorId: cid,
      timezone: 'Asia/Kolkata (IST)',
      bookingSlug: 'creator.link/aisha',
      weeklyHours: DEFAULT_WEEKLY_HOURS,
      unavailableDays: DEFAULT_UNAVAILABLE_DAYS,
      bookingRules: DEFAULT_BOOKING_RULES,
    });
  }
  const existingBookingsCount = await BookingModel.countDocuments({ creatorId: cid });
  if (existingBookingsCount === 0) {
    const seed = createSeedBookings(cid).map(({ _id, ...rest }) => rest);
    await BookingModel.insertMany(seed);
  }
}

export async function getCreatorBookings(creatorId) {
  const cid = String(creatorId);
  await ensureCreatorWorkspace(cid);
  if (isUsingMemoryStore()) {
    return (memoryBookings.get(cid) || []).map((b) => ({ ...b, id: String(b._id) }));
  }
  const docs = await BookingModel.find({ creatorId: cid }).sort({ createdAt: 1 });
  return docs.map((d) => ({ ...d.toObject(), id: String(d._id) }));
}

export async function updateCreatorBooking(creatorId, bookingId, patch) {
  const cid = String(creatorId);
  if (isUsingMemoryStore()) {
    const list = memoryBookings.get(cid) || [];
    const idx = list.findIndex((b) => String(b._id) === String(bookingId));
    if (idx === -1) return null;
    list[idx] = { ...list[idx], ...patch };
    return { ...list[idx], id: String(list[idx]._id) };
  }
  const doc = await BookingModel.findOneAndUpdate(
    { _id: bookingId, creatorId: cid },
    { $set: patch },
    { new: true }
  );
  return doc ? { ...doc.toObject(), id: String(doc._id) } : null;
}

export async function getCreatorAvailability(creatorId) {
  const cid = String(creatorId);
  await ensureCreatorWorkspace(cid);
  if (isUsingMemoryStore()) {
    return structuredClone(memoryAvailability.get(cid));
  }
  const doc = await AvailabilityModel.findOne({ creatorId: cid });
  return doc ? doc.toObject() : null;
}

export async function saveCreatorAvailability(creatorId, payload) {
  const cid = String(creatorId);
  await ensureCreatorWorkspace(cid);
  const patch = {
    timezone: payload.timezone,
    weeklyHours: payload.weeklyHours,
    unavailableDays: payload.unavailableDays,
    bookingRules: payload.bookingRules,
  };
  if (isUsingMemoryStore()) {
    const current = memoryAvailability.get(cid);
    const updated = { ...current, ...patch };
    memoryAvailability.set(cid, updated);
    return structuredClone(updated);
  }
  const doc = await AvailabilityModel.findOneAndUpdate(
    { creatorId: cid },
    { $set: patch },
    { new: true }
  );
  return doc ? doc.toObject() : null;
}
