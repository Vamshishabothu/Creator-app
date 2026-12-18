import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  getCreatorAvailability,
  getCreatorBookings,
  saveCreatorAvailability,
  updateCreatorBooking,
} from '../services/store.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  const bookings = await getCreatorBookings(req.user.id);
  const availability = await getCreatorAvailability(req.user.id);

  const needsResponse = bookings.filter((b) => b.status === 'pending');
  const upcoming = bookings.filter((b) =>
    ['upcoming', 'join_window', 'live'].includes(b.status)
  );
  const past = bookings.filter((b) => ['declined', 'completed'].includes(b.status));

  return res.json({
    kpis: [
      { label: 'Total live streams', value: '1,000', delta: '+12 from last week' },
      { label: 'Total video calls', value: '1,000', delta: '+12 from last week' },
      { label: 'Total audio calls', value: '1,000', delta: '+12 from last week' },
      { label: 'Total bookings', value: '1,000', delta: '+12 from last week' },
    ],
    needsResponse,
    upcoming,
    past,
    nextCall: upcoming[0] || null,
    aiAgentSummary: 'Your AI agent spoke with 2 brands — Zomato and Lenskart',
    bookingLink: availability?.bookingSlug || 'creator.link/aisha',
  });
});

router.post('/:id/accept', requireAuth, async (req, res) => {
  const updated = await updateCreatorBooking(req.user.id, req.params.id, {
    status: 'upcoming',
    expiresLabel: 'Confirmed',
  });
  if (!updated) return res.status(404).json({ error: 'Booking not found' });
  return res.json({ booking: updated });
});

router.post('/:id/decline', requireAuth, async (req, res) => {
  const { reason = 'I am not available then', message = '' } = req.body;
  const updated = await updateCreatorBooking(req.user.id, req.params.id, {
    status: 'declined',
    declineReason: reason,
    declineMessage: message,
    refunded: true,
  });
  if (!updated) return res.status(404).json({ error: 'Booking not found' });
  return res.json({
    booking: updated,
    toast: `Request declined · ${updated.fanName.split(' ')[0]} is refunded ₹${updated.amount.toLocaleString('en-IN')}`,
  });
});

router.post('/:id/undo-decline', requireAuth, async (req, res) => {
  const updated = await updateCreatorBooking(req.user.id, req.params.id, {
    status: 'pending',
    declineReason: '',
    declineMessage: '',
    refunded: false,
  });
  if (!updated) return res.status(404).json({ error: 'Booking not found' });
  return res.json({ booking: updated });
});

router.post('/cancel-all', requireAuth, async (req, res) => {
  const bookings = await getCreatorBookings(req.user.id);
  const upcoming = bookings.filter((b) =>
    ['upcoming', 'join_window', 'live'].includes(b.status)
  );
  for (const item of upcoming) {
    await updateCreatorBooking(req.user.id, item.id, {
      status: 'declined',
      declineReason: 'Cancelled all upcoming calls',
      refunded: true,
    });
  }
  return res.json({ cancelledCount: upcoming.length });
});

router.post('/:id/status', requireAuth, async (req, res) => {
  const { status } = req.body;
  const allowed = new Set(['upcoming', 'join_window', 'live', 'completed', 'declined']);
  if (!allowed.has(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const updated = await updateCreatorBooking(req.user.id, req.params.id, { status });
  if (!updated) return res.status(404).json({ error: 'Booking not found' });
  return res.json({ booking: updated });
});

router.get('/availability', requireAuth, async (req, res) => {
  const availability = await getCreatorAvailability(req.user.id);
  return res.json({ availability });
});

router.put('/availability', requireAuth, async (req, res) => {
  const saved = await saveCreatorAvailability(req.user.id, req.body);
  return res.json({ availability: saved });
});

export default router;
