import { MongoClient, Db, Collection } from 'mongodb';
import { User } from '../auth/user.model.js';
import { ScanHistory } from '../history/history.model.js';
import { logger } from '../utils/logger.js';

let db: Db | null = null;
let client: MongoClient | null = null;
let reconnectTimer: ReturnType<typeof setInterval> | null = null;
let connecting = false;

// The driver's default 30s server-selection timeout would stall every failed
// attempt (startup and each background reconnect tick) for half a minute.
const CONNECT_TIMEOUT_MS = 5000;
const RECONNECT_DELAY_MS = 3000;

export function setTestDB(testDb: Db): void {
  db = testDb;
}

function stopReconnect(): void {
  if (reconnectTimer) {
    clearInterval(reconnectTimer);
    reconnectTimer = null;
  }
}

async function attach(newClient: MongoClient, dbName: string): Promise<Db> {
  // Index first, publish last: getDB() must never hand out half-initialised state.
  const freshDb = newClient.db(dbName);
  // Three-arg createIndex separates index options from command options; the
  // two-arg overload is deprecated in the 7.x driver.
  await freshDb.collection<User>('users').createIndex({ email: 1 }, { unique: true }, undefined);
  await freshDb
    .collection<ScanHistory>('scans')
    .createIndex({ userId: 1, scannedAt: -1 }, undefined, undefined);
  await freshDb
    .collection<ScanHistory>('scans')
    .createIndex({ userId: 1, url: 1 }, undefined, undefined);
  await freshDb
    .collection<ScanHistory>('scans')
    .createIndex({ shareToken: 1 }, { sparse: true }, undefined);
  await freshDb
    .collection('scheduled_scans')
    .createIndex({ isActive: 1, nextRunAt: 1 }, undefined, undefined);
  client = newClient;
  db = freshDb;
  return db;
}

// Mongo can come up after the API does (compose start order, a db container
// restart, a slow first boot). The API starts DB-less by design, so the cron
// worker and DB-backed controllers retry in the background until the driver
// answers, then swap the module state every caller reads.
function scheduleReconnect(uri: string, dbName: string): void {
  if (reconnectTimer) return;
  logger.info(`MongoDB unreachable — retrying every ${RECONNECT_DELAY_MS}ms in the background`);

  reconnectTimer = setInterval(() => {
    if (connecting) return;
    connecting = true;
    void (async () => {
      try {
        if (db) {
          stopReconnect();
          return;
        }
        const fresh = await connectWithRetry(uri, 1);
        try {
          await attach(fresh, dbName);
        } catch {
          // attach failed: drop the client or its sockets leak one per tick.
          await fresh.close().catch(() => {});
          throw new Error('attach failed');
        }
        logger.info(`Reconnected to MongoDB: ${dbName}`);
        stopReconnect();
      } catch {
        // Still down; the next tick tries again.
      } finally {
        connecting = false;
      }
    })();
  }, RECONNECT_DELAY_MS);
}

// The reconnect test sets MONGO_CONNECT_RETRIES after this module is loaded,
// so retries are read per call, never cached at import.
async function connectWithRetry(uri: string, retries?: number): Promise<MongoClient> {
  const parsed = Number(retries ?? process.env.MONGO_CONNECT_RETRIES ?? 5);
  const maxRetries = Number.isFinite(parsed) && parsed > 0 ? parsed : 5;
  const baseDelay = 1000;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const fresh = new MongoClient(uri, { serverSelectionTimeoutMS: CONNECT_TIMEOUT_MS });
      await fresh.connect();
      logger.info('MongoDB connected successfully');
      return fresh;
    } catch (err) {
      lastError = err as Error;
      const delay = baseDelay * Math.pow(2, attempt - 1);
      logger.warn(`MongoDB connection attempt ${attempt}/${maxRetries} failed`, {
        error: (err as Error).message,
        retryIn: `${delay}ms`,
      });
      if (attempt < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError || new Error('Failed to connect to MongoDB after retries');
}

export async function connectDB(): Promise<Db> {
  if (db) return db;

  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
  const dbName = process.env.MONGODB_DB || 'moatcoat';

  try {
    const fresh = await connectWithRetry(uri);
    try {
      const attached = await attach(fresh, dbName);
      logger.info(`Connected to MongoDB: ${dbName}`);
      return attached;
    } catch (err) {
      await fresh.close().catch(() => {});
      throw err;
    }
  } catch (err) {
    scheduleReconnect(uri, dbName);
    throw err;
  }
}

export function getDB(): Db {
  if (!db) throw new Error('Database not connected. Call connectDB() first.');
  return db;
}

export function getUsersCollection(): Collection<User> {
  return getDB().collection<User>('users');
}

export function getScansCollection(): Collection<ScanHistory> {
  return getDB().collection<ScanHistory>('scans');
}

export async function closeDB(): Promise<void> {
  stopReconnect();
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}

export function isDBHealthy(): boolean {
  return db !== null && client !== null;
}
