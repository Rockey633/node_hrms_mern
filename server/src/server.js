import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT || 5001);
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hram_pro';

async function start() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log(`Connected to MongoDB: ${MONGODB_URI}`);

    const app = createApp();
    app.listen(PORT, () => {
      console.log(`HRAM PRO API server running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
