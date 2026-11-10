import { describe, it, expect, beforeAll, afterAll } from 'bun:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { closeDB, connectDB, getDB, isDBHealthy } from '../src/db/mongo.js';

// Regression: with Mongo coming up after the API (compose start order, a db
// restart), the old code gave up after 5 attempts and the process ran DB-less
// forever — every /api/history call 500s until manual restart. connectDB must
// fail visibly at startup AND keep retrying until the driver answers.
describe('MongoDB reconnect after a late first connect', () => {
  let port: number;
  let mongod: MongoMemoryServer | null = null;

  beforeAll(async () => {
    process.env.JWT_SECRET = 'test-secret';
    // Another test file may have injected its own DB; clear it so connectDB
    // takes the real startup path this test drives.
    await closeDB();

    // Bind a port, then release it: the first connect attempt fails, and the
    // later memory server can bind the same port once Mongo "arrives late".
    mongod = await MongoMemoryServer.create();
    port = Number(new URL(mongod.getUri()).port);
    await mongod.stop();
    mongod = null;

    process.env.MONGODB_URI = `mongodb://127.0.0.1:${port}/test`;
    process.env.MONGODB_DB = 'test';
    process.env.MONGO_CONNECT_RETRIES = '1';
  });

  afterAll(async () => {
    await closeDB();
    await mongod?.stop();
  });

  it(
    'fails startup, then recovers when the database appears later',
    async () => {
      // Startup behaviour unchanged: a visible failure, not a silent null DB.
      await expect(connectDB()).rejects.toThrow();
      expect(isDBHealthy()).toBe(false);

      // Mongo comes up on the same port the failing attempt used.
      mongod = await MongoMemoryServer.create({ instance: { port } });

      // The background interval retries every 3s; allow two intervals.
      const deadline = Date.now() + 15000;
      while (!isDBHealthy() && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 250));
      }

      expect(isDBHealthy()).toBe(true);
      // The swap is visible to callers: a real roundtrip on the new connection.
      await getDB().collection('reconnect-probe').insertOne({ ok: true });
      const probe = await getDB().collection('reconnect-probe').findOne({ ok: true });
      expect(probe?.ok).toBe(true);
    },
    { timeout: 30000 },
  );
});
