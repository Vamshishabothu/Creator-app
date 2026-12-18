import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import { connectDatabase, isUsingMemoryStore } from './config/db.js';
import { seedMongoIfEmpty } from './services/store.js';
import authRoutes from './routes/auth.js';
import creatorRoutes from './routes/creator.js';
import bookingsRoutes from './routes/bookings.js';

const app = express();
const PORT = process.env.PORT || 5000;
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    database: isUsingMemoryStore() ? 'memory-fallback' : 'mongodb',
    emailProvider: process.env.EMAIL_PROVIDER || 'console',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/creator', creatorRoutes);
app.use('/api/bookings', bookingsRoutes);

// Optional single-service production serving when SERVE_CLIENT=true
if (process.env.SERVE_CLIENT === 'true') {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const clientDist = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }
}

app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err);
  res.status(500).json({ error: 'Internal server error' });
});

connectDatabase().then(async () => {
  await seedMongoIfEmpty();
  app.listen(PORT, () => {
    console.log(`[Server] Creators.app API listening on http://localhost:${PORT}`);
  });
});
