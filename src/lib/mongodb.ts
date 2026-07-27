import mongoose from 'mongoose';

let cached = (global as any).mongoose;

if (!cached) {
  cached = (global as any).mongoose = { conn: null, promise: null };
}

async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    return null;
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 1000,
      connectTimeoutMS: 1000,
    };

    cached.promise = Promise.race([
      mongoose.connect(uri, opts).then((m) => m),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200))
    ]).catch((err) => {
      cached.promise = null;
      console.warn('[MongoDB] Connection skipped or unavailable:', err?.message || err);
      return null;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch {
    cached.conn = null;
  }
  return cached.conn;
}

export default connectDB;
