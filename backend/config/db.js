import mongoose from 'mongoose';
import dns from 'dns';

// Ensure MongoDB SRV queries resolve reliably on local Windows networks
if (process.platform === 'win32' && !process.env.VERCEL) {
  try {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  } catch (e) {
    console.warn('[Database] Could not set custom DNS servers:', e.message);
  }
}

const globalCache = globalThis.__mongooseCache || { conn: null, promise: null };
globalThis.__mongooseCache = globalCache;

export const connectDB = async () => {
  if (globalCache.conn && mongoose.connection.readyState === 1) {
    return globalCache.conn;
  }

  const mongoUri =
    process.env.MONGO_URI ||
    process.env.MONGODB_URI ||
    (!process.env.VERCEL ? 'mongodb://127.0.0.1:27017/school_timetable' : '');

  if (!mongoUri) {
    throw new Error('MONGO_URI environment variable is not configured');
  }

  if (!globalCache.promise) {
    globalCache.promise = mongoose
      .connect(mongoUri, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 10000
      })
      .then((conn) => {
        console.log(`[Database] MongoDB Connected: ${conn.connection.host} / ${conn.connection.name}`);
        return conn;
      })
      .catch((error) => {
        globalCache.promise = null;
        console.error(`[Database Error] ${error.message}`);
        throw error;
      });
  }

  globalCache.conn = await globalCache.promise;
  return globalCache.conn;
};
