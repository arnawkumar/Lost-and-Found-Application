import 'dotenv/config';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { ensureDefaultCategories, seedSampleDataIfEmpty } from './utils/seed.js';

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  try {
    await connectDB();

    if (process.env.USE_IN_MEMORY_DB === 'true' || !process.env.MONGODB_URI || process.env.MONGODB_URI.includes('<username>')) {
      await seedSampleDataIfEmpty();
    } else {
      await ensureDefaultCategories();
    }

    const server = app.listen(PORT, () => {
      console.log(`Lost & Found API running on http://localhost:${PORT}`);
    });

    const shutdown = async () => {
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
