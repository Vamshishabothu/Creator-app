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

router.post('/check-identifier', async (req, res) => {
  const { identifier = '', mode = 'email' } = req.body;
  const trimmed = identifier.trim();
  if (mode === 'email' && !isValidEmail(trimmed)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (mode === 'phone' && trimmed.replace(/\D/g, '').length < 10) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
  }
  const existing = await findUserByIdentifier(trimmed);
  return res.json({ exists: Boolean(existing), identifier: trimmed, mode });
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
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) {
    return res.status(400).json({ error: 'Please enter a valid mobile number.' });
  }
  const formatted = phone.trim();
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
  console.log(`[SMS:DEV] OTP for ${formatted} is ${code}`);

  return res.json({
    target: formatted,
    isExistingUser: Boolean(user.hasCompletedOnboarding),
    devPreviewCode: code,
  });
});

router.post('/otp/resend', async (req, res) => {
  const { target = '' } = req.body;
  if (!target.trim()) {
    return res.status(400).json({ error: 'Target email or phone is required.' });
  }
  const code = generateSixDigitOtp();
  await saveVerificationToken({ target: target.trim(), rawCode: code, purpose: 'otp' });
  let mailResult = { provider: 'sms-dev', devPreview: code };
  if (isValidEmail(target)) {
    mailResult = await sendOtpEmail(target.trim(), code);
  } else {
    console.log(`[SMS:DEV] Resent OTP for ${target} is ${code}`);
  }
  return res.json({
    resent: true,
    devPreviewCode: mailResult.devPreview,
    provider: mailResult.provider,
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
