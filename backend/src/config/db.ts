import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDatabase(): Promise<boolean> {
  if (!env.MONGODB_URI) {
    console.warn(
      '[db] MONGODB_URI is not set. Starting API without database connection.'
    );
    return false;
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 8000,
    autoIndex: env.NODE_ENV !== 'production',
  });
  console.log('[db] Connected to MongoDB.');
  return true;
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}
