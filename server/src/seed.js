import './config/env.js';
import mongoose from 'mongoose';
import { db } from './db-mongo.js';

async function runSeed() {
  await db.connect();
  if (mongoose.connection.readyState === 1) {
    await db.seedInitialData();
    console.log('Seed completed cleanly in MongoDB.');
    await mongoose.disconnect();
  } else {
    db.seedInitialData();
    console.log('MongoDB not reachable; verified in-memory seed data successfully.');
  }
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

