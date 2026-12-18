import crypto from 'crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import { requireAuth, signToken } from '../middleware/auth.js';
import { sendOtpEmail, sendPasswordResetEmail } from '../services/mailer.js';
import {
  createUser,
  findUserByIdentifier,
  saveVerificationToken,
  updateUser,
  verifyAndConsumeToken,
} from '../services/store.js';

const router = express.Router();

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function isStrongPassword(password) {
  return (
    typeof password === 'string' &&
    password.length >= 8 &&
    /[A-Za-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

function generateSixDigitOtp() {
  return String(crypto.randomInt(100000, 999999));
}

function normalizeIndianPhone(input) {
  let digits = String(input || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }
  if (!/^\d{10}$/.test(digits)) return null;
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

async function sendSmsOtp(toPhone, code) {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const from = process.env.TWILIO_FROM?.trim();
  const e164 = toPhone.replace(/\s+/g, '');

  if (sid && token && from) {
    const auth = Buffer.from(`${sid}:${token}`).toString('base64');
    const body = new URLSearchParams({
      To: e164,
      From: from,
      Body: `Your Creators.app verification code is ${code}. It expires in 10 minutes.`,
    });
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });
    if (res.ok) {
      return { delivered: true, provider: 'twilio' };
    }
  }

  console.log(`[SMS:DEV] OTP for ${toPhone} is ${code}`);
  return { delivered: false, provider: 'sms-dev', devPreview: code };
}

router.post('/check-identifier', async (req, res) => {
  const { identifier = '', mode = 'email' } = req.body;
  const trimmed = identifier.trim();
  if (mode === 'email' && !isValidEmail(trimmed)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (mode === 'phone' && !normalizeIndianPhone(trimmed)) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
  }
  const lookup = mode === 'phone' ? normalizeIndianPhone(trimmed) : trimmed;
  const existing = await findUserByIdentifier(lookup);
  return res.json({ exists: Boolean(existing), identifier: lookup, mode });
});

router.post('/login', async (req, res) => {
  const { email = '', password = '' } = req.body;
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  const user = await findUserByIdentifier(email);
  if (!user || !user.passwordHash) {
    return res.status(401).json({ error: 'Incorrect password. Try again or reset it.' });
  }
  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) {
    return res.status(401).json({ error: 'Incorrect password. Try again or reset it.' });
  }
  const safeUser = { ...user };
  delete safeUser.passwordHash;
  const token = signToken(safeUser);
  return res.json({ token, user: safeUser });
});

router.post('/register', async (req, res) => {
  const { email = '', password = '' } = req.body;
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (!isStrongPassword(password)) {
    return res.status(400).json({
      error: 'Password must be 8+ characters and include a letter, a number, and a symbol.',
    });
  }
  const existing = await findUserByIdentifier(email);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await createUser({
    email: email.trim().toLowerCase(),
    passwordHash,
    authProvider: 'email',
    isVerified: false,
    hasCompletedOnboarding: false,
  });

  const code = generateSixDigitOtp();
  await saveVerificationToken({ target: user.email, rawCode: code, purpose: 'otp' });
  const mailResult = await sendOtpEmail(user.email, code);

  return res.status(201).json({
    user,
    requiresOtp: true,
    target: user.email,
    devPreviewCode: mailResult.devPreview,
    emailProvider: mailResult.provider,
  });
});

router.post('/phone/send-otp', async (req, res) => {
  const { phone = '' } = req.body;
  const formatted = normalizeIndianPhone(phone);
  if (!formatted) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
  }
  let user = await findUserByIdentifier(formatted);
  if (!user) {
    user = await createUser({
      phone: formatted,
      authProvider: 'phone',
      isVerified: false,
      hasCompletedOnboarding: false,
    });
  }
  const code = generateSixDigitOtp();
  await saveVerificationToken({ target: formatted, rawCode: code, purpose: 'otp' });
  const smsResult = await sendSmsOtp(formatted, code);

  return res.json({
    target: formatted,
    isExistingUser: Boolean(user.hasCompletedOnboarding),
    devPreviewCode: smsResult.devPreview,
    smsProvider: smsResult.provider,
  });
});

router.post('/otp/resend', async (req, res) => {
  const { target = '' } = req.body;
  if (!target.trim()) {
    return res.status(400).json({ error: 'Target email or phone is required.' });
  }
  const code = generateSixDigitOtp();
  await saveVerificationToken({ target: target.trim(), rawCode: code, purpose: 'otp' });
  let result;
  if (isValidEmail(target)) {
    result = await sendOtpEmail(target.trim(), code);
  } else {
    result = await sendSmsOtp(target.trim(), code);
  }
  return res.json({
    resent: true,
    devPreviewCode: result.devPreview,
    provider: result.provider,
  });
});

router.post('/otp/verify', async (req, res) => {
  const { target = '', code = '' } = req.body;
  if (String(code).trim().length !== 6) {
    return res.status(400).json({ error: 'Please enter the 6-digit verification code.' });
  }
  const valid = await verifyAndConsumeToken({
    target: target.trim(),
    rawCode: String(code).trim(),
    purpose: 'otp',
  });
  if (!valid) {
    return res.status(400).json({ error: "That code didn't match. Try again." });
  }
  const existing = await findUserByIdentifier(target.trim());
  if (!existing) {
    return res.status(404).json({ error: 'Account not found.' });
  }
  const updated = await updateUser(existing.id, { isVerified: true });
  const token = signToken(updated);
  return res.json({ token, user: updated });
});

router.post('/password/forgot', async (req, res) => {
  const { email = '' } = req.body;
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  const resetToken = crypto.randomBytes(20).toString('hex');
  await saveVerificationToken({
    target: email.trim().toLowerCase(),
    rawCode: resetToken,
    purpose: 'password_reset',
    ttlMinutes: 30,
  });
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const resetUrl = `${clientUrl}/reset-password?email=${encodeURIComponent(
    email.trim()
  )}&token=${resetToken}`;
  const mailResult = await sendPasswordResetEmail(email.trim(), resetUrl, resetToken);
  return res.json({
    sent: true,
    email: email.trim(),
    devPreviewUrl: mailResult.devPreview,
    provider: mailResult.provider,
  });
});

router.post('/password/reset', async (req, res) => {
  const { email = '', token = '', newPassword = '' } = req.body;
  if (!isStrongPassword(newPassword)) {
    return res.status(400).json({
      error: 'Password must be 8+ characters and include a letter, a number, and a symbol.',
    });
  }
  const valid = await verifyAndConsumeToken({
    target: email.trim().toLowerCase(),
    rawCode: token,
    purpose: 'password_reset',
  });
  if (!valid) {
    return res.status(400).json({ error: 'Reset link is invalid or has expired.' });
  }
  const existing = await findUserByIdentifier(email.trim());
  if (!existing) {
    return res.status(404).json({ error: 'Account not found.' });
  }
  const passwordHash = await bcrypt.hash(newPassword, 10);
  const updated = await updateUser(existing.id, { passwordHash });
  return res.json({ updated: true, user: updated });
});

router.post('/oauth', async (req, res) => {
  const { provider = 'google' } = req.body;
  const email = provider === 'apple' ? 'aanya.apple@example.com' : 'aanya@example.com';
  let user = await findUserByIdentifier(email);
  if (!user) {
    user = await createUser({
      email,
      authProvider: provider,
      isVerified: true,
      firstName: 'Aanya',
      lastName: 'Kapoor',
      username: provider === 'apple' ? 'aanya_apple' : 'aanya',
      hasCompletedOnboarding: false,
    });
  }
  const safeUser = { ...user };
  delete safeUser.passwordHash;
  const token = signToken(safeUser);
  return res.json({ token, user: safeUser });
});

router.get('/me', requireAuth, async (req, res) => {
  return res.json({ user: req.user });
});

export default router;
