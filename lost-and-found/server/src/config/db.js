import mongoose from 'mongoose';

let memoryServer = null;

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  const useMemory =
    process.env.USE_IN_MEMORY_DB === 'true' ||
    (!uri && process.env.NODE_ENV !== 'production');

  if (uri && process.env.USE_IN_MEMORY_DB !== 'true' && !uri.includes('<username>')) {
    await mongoose.connect(uri);
    console.log(`MongoDB connected: ${mongoose.connection.host}`);
    return;
  }

  if (useMemory) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);
    console.log('MongoDB Memory Server connected (local development mode)');
    return;
  }

  throw new Error(
    'MONGODB_URI is not configured. Set MONGODB_URI in server/.env or set USE_IN_MEMORY_DB=true for local testing.'
  );
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
