import jwt from 'jsonwebtoken';
import { findUserById } from '../services/store.js';

const getSecret = () => process.env.JWT_SECRET || 'dev-creators-app-jwt-secret';

export function signToken(user) {
  return jwt.sign(
    { sub: user.id || user._id, email: user.email, phone: user.phone },
    getSecret(),
    { expiresIn: '7d' }
  );
}

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const payload = jwt.verify(token, getSecret());
    const user = await findUserById(payload.sub);
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
}
