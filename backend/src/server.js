import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';

const { MONGODB_URI, JWT_SECRET, PORT = 4000 } = process.env;
if (!MONGODB_URI) throw new Error('MONGODB_URI is required');
if (!JWT_SECRET || JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');
await mongoose.connect(MONGODB_URI);
const server = createApp().listen(PORT, () => console.log(`TaskFlow API listening on ${PORT}`));

async function shutdown() {
  server.close();
  await mongoose.disconnect();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
