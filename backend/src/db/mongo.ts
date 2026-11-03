import { MongoClient, Db, Collection } from 'mongodb';
import { User } from '../auth/user.model.js';
import { ScanHistory } from '../history/history.model.js';
import { logger } from '../utils/logger.js';

let db: Db | null = null;
let client: MongoClient | null = null;

export function setTestDB(testDb: Db): void {
  db = testDb;
}

export async function connectDB(): Promise<Db> {
  if (db) return db;

  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
  const dbName = process.env.MONGODB_DB || 'moatcat';

  client = new MongoClient(uri);
  await client.connect();
  db = client.db(dbName);

  // Create indexes
  await db.collection<User>('users').createIndex({ email: 1 }, { unique: true });
  await db.collection<ScanHistory>('scans').createIndex({ userId: 1, scannedAt: -1 });
  await db.collection<ScanHistory>('scans').createIndex({ userId: 1, url: 1 });

  logger.info(`Connected to MongoDB: ${dbName}`);
  return db;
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
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}
