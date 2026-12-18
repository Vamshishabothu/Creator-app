import dns from 'dns';
import mongoose from 'mongoose';

let usingMemoryStore = false;

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri || uri.includes('PUT_YOUR_PASSWORD_HERE')) {
    usingMemoryStore = true;
    console.log('[DB] MONGODB_URI not set — running with seeded in-memory store.');
    return false;
  }

  try {
    if (uri.startsWith('mongodb+srv://')) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }
    await mongoose.connect(uri);
    usingMemoryStore = false;
    console.log('[DB] Connected to MongoDB.');
    return true;
  } catch (err) {
    usingMemoryStore = true;
    console.warn('[DB] MongoDB connection failed, falling back to in-memory store:', err.message);
    return false;
  }
}

export function isUsingMemoryStore() {
  return usingMemoryStore || mongoose.connection.readyState !== 1;
}
