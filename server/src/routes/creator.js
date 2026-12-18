import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { isUsernameAvailable, updateUser } from '../services/store.js';

const router = express.Router();
const USERNAME_REGEX = /^[a-z0-9._-]{3,30}$/;

async function buildAvailableSuggestions(base, lastName, userId) {
  const cleanLast = String(lastName || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  const candidates = [
    cleanLast ? `${base}.${cleanLast}` : `${base}.kapoor`,
    cleanLast ? `${base}_${cleanLast[0]}` : `${base}_k`,
    `its${base}`,
    `${base}01`,
  ];
  const valid = [];
  for (const c of candidates) {
    if (USERNAME_REGEX.test(c) && (await isUsernameAvailable(c, userId))) {
      valid.push(c);
    }
    if (valid.length >= 3) break;
  }
  return valid;
}

router.get('/check-username', requireAuth, async (req, res) => {
  const username = String(req.query.username || '').trim().toLowerCase();
  const lastName = String(req.query.lastName || '');
  if (!USERNAME_REGEX.test(username)) {
    return res.json({
      available: false,
      error: 'Username must be 3-30 characters (letters, numbers, ., _, -).',
      suggestions: [],
    });
  }
  const available = await isUsernameAvailable(username, req.user.id);
  const suggestions = available
    ? []
    : await buildAvailableSuggestions(username, lastName, req.user.id);
  return res.json({
    available,
    error: available ? null : 'This username is already taken.',
    suggestions,
  });
});

router.put('/profile', requireAuth, async (req, res) => {
  const { firstName = '', lastName = '', username = '', avatarUrl = '' } = req.body;
  const cleanFirst = firstName.trim();
  const cleanLast = lastName.trim();
  const cleanUser = username.trim().toLowerCase();

  if (!cleanFirst || !cleanLast) {
    return res.status(400).json({ error: 'First name and last name are required.' });
  }
  if (!avatarUrl) {
    return res.status(400).json({ error: 'A profile photo is required' });
  }
  if (!USERNAME_REGEX.test(cleanUser)) {
    return res.status(400).json({
      error: 'Username must be 3-30 characters (letters, numbers, ., _, -).',
    });
  }
  const available = await isUsernameAvailable(cleanUser, req.user.id);
  if (!available) {
    const suggestions = await buildAvailableSuggestions(cleanUser, cleanLast, req.user.id);
    return res.status(409).json({
      error: 'This username is already taken.',
      suggestions,
    });
  }
  const updated = await updateUser(req.user.id, {
    firstName: cleanFirst,
    lastName: cleanLast,
    username: cleanUser,
    avatarUrl,
  });
  return res.json({ user: updated });
});

router.put('/website', requireAuth, async (req, res) => {
  const { color = 'purple', font = 'Geist' } = req.body;
  const updated = await updateUser(req.user.id, {
    websiteTheme: { color, font },
    hasCompletedOnboarding: true,
  });
  return res.json({ user: updated });
});

export default router;
