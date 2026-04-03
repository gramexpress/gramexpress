import mongoose from 'mongoose';

import { env } from './env.js';

let connected = false;

export async function connectToDatabase() {
  if (!env.MONGODB_URI) {
    console.log('No MONGODB_URI set. API will run in demo data mode.');
    connected = false;
    return;
  }

  try {
    await mongoose.connect(env.MONGODB_URI);
    connected = true;
    console.log('Connected to MongoDB.');
  } catch (error) {
    connected = false;
    console.error('MongoDB connection failed. Falling back to demo mode.', error);
  }
}

export function isDatabaseConnected() {
  return connected && mongoose.connection.readyState === 1;
}
