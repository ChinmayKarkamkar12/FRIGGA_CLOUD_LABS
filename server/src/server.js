import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { loadEnvFile, readConfig } from './config/env.js';

const CLIENT_DIR = fileURLToPath(new URL('../../client/dist', import.meta.url));

async function start() {
  loadEnvFile();
  const config = readConfig();

  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10_000 });
  console.log('Connected to MongoDB');

  createApp({ ...config, clientDir: CLIENT_DIR }).listen(config.port, (err) => {
    if (err) {
      console.error(`Could not listen on port ${config.port}: ${err.message}`);
      process.exit(1);
    }
    console.log(`API listening on http://localhost:${config.port}`);
  });
}

start().catch((err) => {
  console.error(`Could not start the server: ${err.message}`);
  process.exit(1);
});
