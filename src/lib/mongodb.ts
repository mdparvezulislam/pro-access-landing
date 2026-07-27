import mongoose from 'mongoose';

/**
 * Global is used here to maintain a cached connection across hot reloads
 * in development. This prevents connections growing exponentially
 * during API Route usage.
 */
let cached = (global as any).mongoose;

if (!cached) {
  cached = (global as any).mongoose = { conn: null, promise: null };
}

async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.warn('[MongoDB] Connection skipped: MONGODB_URI is not set.');
    return null;
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 3000,
    };

    cached.promise = mongoose
      .connect(uri, opts)
      .then((m) => m)
      .catch((err) => {
        cached.promise = null;
        console.warn('[MongoDB] Connection skipped or unavailable:', err?.message || err);
        return null;
      });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}

export default connectDB;
