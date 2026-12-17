import mongoose from 'mongoose';
import { DB_CONNECT_TIMEOUT_MS } from './constants.js';
import { env } from './env.js';
import { logger } from './logger.js';

let isConnected = false;

export async function connectDb() {
  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: DB_CONNECT_TIMEOUT_MS,
  });

  isConnected = true;
  logger.info('Connected to MongoDB', { feature: 'config' });
  return mongoose.connection;
}

export async function disconnectDb() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    isConnected = false;
    logger.info('Disconnected from MongoDB', { feature: 'config' });
  }
}

export function isDbReady() {
  return mongoose.connection.readyState === 1;
}
