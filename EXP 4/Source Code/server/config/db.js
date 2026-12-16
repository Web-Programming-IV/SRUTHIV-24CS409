const mongoose = require('mongoose');
const config = require('./env');

let memoryServer = null;

/**
 * Connects to MongoDB using MONGO_URI.
 * If local MongoDB is unreachable in development and ENABLE_MEMORY_DB_FALLBACK is true,
 * spins up an in-process MongoDB instance via mongodb-memory-server so the app works immediately.
 */
async function connectDB() {
  mongoose.set('strictQuery', true);

  try {
    const conn = await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 3000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return { mode: 'external', uri: config.mongoUri };
  } catch (err) {
    if (!config.enableMemoryDbFallback || config.nodeEnv === 'production') {
      console.error('MongoDB connection failed:', err.message);
      throw err;
    }

    console.warn(
      `Local MongoDB not reachable (${err.message}). Starting mongodb-memory-server fallback...`
    );
    const fs = require('fs');
    const os = require('os');
    const path = require('path');
    const { MongoMemoryServer } = require('mongodb-memory-server');

    const cacheDir = path.join(os.homedir(), '.cache', 'mongodb-binaries');
    let systemBinary;
    if (fs.existsSync(cacheDir)) {
      const exe = fs.readdirSync(cacheDir).find((f) => /^mongod-.*\.exe$/i.test(f));
      if (exe) systemBinary = path.join(cacheDir, exe);
    }

    memoryServer = await MongoMemoryServer.create({
      ...(systemBinary ? { binary: { systemBinary } } : {}),
      instance: { dbName: 'qr_bus_management' },
    });
    const memUri = memoryServer.getUri();
    const conn = await mongoose.connect(memUri);
    console.log(`MongoDB Memory Server connected: ${conn.connection.host}/${conn.connection.name}`);
    return { mode: 'memory', uri: memUri };
  }
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
