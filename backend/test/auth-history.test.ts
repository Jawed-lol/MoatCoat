import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'bun:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient } from 'mongodb';
import { setTestDB } from '../src/db/mongo.js';

let mongod: MongoMemoryServer;
let client: MongoClient;
// Services read env at module load, so they are imported inside beforeAll once
// the env is set. The type query keeps that deferred import without `any`.
let authService: typeof import('../src/auth/auth.service.js');
let historyService: typeof import('../src/history/history.service.js');

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  client = new MongoClient(uri);
  await client.connect();
  const db = client.db('test');

  // Set test DB
  setTestDB(db);

  // Set env BEFORE importing services
  process.env.MONGODB_URI = uri;
  process.env.MONGODB_DB = 'test';
  process.env.JWT_SECRET = 'test-secret';

  // Import services AFTER env is set
  authService = await import('../src/auth/auth.service.js');
  historyService = await import('../src/history/history.service.js');
});

afterAll(async () => {
  await client.close();
  await mongod.stop();
});

beforeEach(async () => {
  const db = client.db('test');
  await db.collection('users').deleteMany({});
  await db.collection('scans').deleteMany({});
});

describe('Auth Service', () => {
  it('hashes and verifies passwords', async () => {
    const password = 'testpassword123';
    const hash = await authService.hashPassword(password);
    expect(hash).not.toBe(password);
    expect(await authService.verifyPassword(password, hash)).toBe(true);
    expect(await authService.verifyPassword('wrong', hash)).toBe(false);
  });

  it('registers a new user', async () => {
    const result = await authService.registerUser('test@example.com', 'password123');
    expect(result.user.email).toBe('test@example.com');
    expect(result.user.id).toBeDefined();
    expect(result.tokens.accessToken).toBeDefined();
    expect(result.tokens.expiresIn).toBe(7 * 24 * 60 * 60);
  });

  it('rejects duplicate email', async () => {
    await authService.registerUser('test@example.com', 'password123');
    await expect(authService.registerUser('test@example.com', 'password123')).rejects.toThrow(
      'Email already registered'
    );
  });

  it('logs in with correct credentials', async () => {
    await authService.registerUser('test@example.com', 'password123');
    const result = await authService.loginUser('test@example.com', 'password123');
    expect(result.user.email).toBe('test@example.com');
    expect(result.tokens.accessToken).toBeDefined();
  });

  it('rejects wrong password', async () => {
    await authService.registerUser('test@example.com', 'password123');
    await expect(authService.loginUser('test@example.com', 'wrong')).rejects.toThrow(
      'Invalid credentials'
    );
  });

  it('rejects non-existent user', async () => {
    await expect(authService.loginUser('nonexistent@example.com', 'password123')).rejects.toThrow(
      'Invalid credentials'
    );
  });

  it('generates and verifies JWT tokens', async () => {
    const { user, tokens } = await authService.registerUser('test@example.com', 'password123');
    const payload = authService.verifyToken(tokens.accessToken);
    expect(payload).not.toBeNull();
    expect(payload!.userId).toBe(user.id);
    expect(payload!.email).toBe('test@example.com');
  });

  it('rejects invalid token', async () => {
    expect(authService.verifyToken('invalid.token.here')).toBeNull();
  });

  it('rejects expired token', async () => {
    const jwtModule = await import('jsonwebtoken');
    const expiredToken = jwtModule.default.sign(
      { userId: '123', email: 'test@test.com' },
      'test-secret',
      { expiresIn: '-1h' }
    );
    expect(authService.verifyToken(expiredToken)).toBeNull();
  });
});

describe('History Service', () => {
  it('saves scan to history', async () => {
    const userId = '507f1f77bcf86cd799439011';

    const scan = await historyService.saveScan(userId, {
      url: 'https://example.com',
      grade: 'A',
      score: 95,
      maxScore: 100,
      headers: [],
      gradeMessage: 'Great!',
    });

    expect(scan._id).toBeDefined();
    expect(scan.userId.toString()).toBe(userId);
    expect(scan.grade).toBe('A');
    expect(scan.score).toBe(95);
  });

  it('retrieves paginated history', async () => {
    const userId = '507f1f77bcf86cd799439012';

    for (let i = 0; i < 25; i++) {
      await historyService.saveScan(userId, {
        url: `https://site${i}.com`,
        grade: 'B',
        score: 80,
        maxScore: 100,
        headers: [],
        gradeMessage: 'OK',
      });
    }

    const page1 = await historyService.getScanHistory(userId, 1, 10);
    expect(page1.scans.length).toBe(10);
    expect(page1.total).toBe(25);
    expect(page1.page).toBe(1);
    expect(page1.totalPages).toBe(3);

    const page2 = await historyService.getScanHistory(userId, 2, 10);
    expect(page2.scans.length).toBe(10);
    expect(page2.page).toBe(2);

    const page3 = await historyService.getScanHistory(userId, 3, 10);
    expect(page3.scans.length).toBe(5);
    expect(page3.page).toBe(3);
  });

  it('returns the server grade on chart data points', async () => {
    // The history chart renders the grade from the API. If the client has to
    // derive the band, grade boundaries stop being single-source.
    const userId = '507f1f77bcf86cd799439014';
    const url = 'https://chart.example.com';

    await historyService.saveScan(userId, {
      url,
      grade: 'C+',
      score: 78,
      maxScore: 100,
      headers: [],
      gradeMessage: 'Patch these.',
    });

    const chart = await historyService.getScanHistoryByUrl(userId, url);
    expect(chart.length).toBe(1);
    expect(chart[0].grade).toBe('C+');
  });

  it('returns empty history for new user', async () => {
    const result = await historyService.getScanHistory('507f1f77bcf86cd799439099', 1, 20);
    expect(result.scans.length).toBe(0);
    expect(result.total).toBe(0);
  });

  it('retrieves single scan by ID', async () => {
    const userId = '507f1f77bcf86cd799439013';

    const saved = await historyService.saveScan(userId, {
      url: 'https://example.com',
      grade: 'A',
      score: 95,
      maxScore: 100,
      headers: [],
      gradeMessage: 'Great!',
    });

    const found = await historyService.getScanById(userId, saved._id!.toString());
    expect(found).not.toBeNull();
    if (!found) throw new Error('expected the saved scan to be retrievable');
    expect(found._id!.toString()).toBe(saved._id!.toString());
    expect(found.url).toBe('https://example.com');
  });

  it('returns null for non-existent scan', async () => {
    const found = await historyService.getScanById(
      '507f1f77bcf86cd799439014',
      '507f1f77bcf86cd799439015'
    );
    expect(found).toBeNull();
  });

  it("does not return other users' scans", async () => {
    const userId1 = '507f1f77bcf86cd799439016';
    const userId2 = '507f1f77bcf86cd799439017';

    const saved = await historyService.saveScan(userId1, {
      url: 'https://example.com',
      grade: 'A',
      score: 95,
      maxScore: 100,
      headers: [],
      gradeMessage: 'Great!',
    });

    const found = await historyService.getScanById(userId2, saved._id!.toString());
    expect(found).toBeNull();
  });
});

describe('meController', () => {
  it('answers 401 when the route lost its authMiddleware', async () => {
    // authMiddleware runs ahead of it on the real app, so this is the shape of a
    // future route that mounts the controller without it. The guard keeps the
    // failure a client error instead of a 500 from new ObjectId('').
    const { meController } = await import('../src/auth/auth.controller.js');
    const calls = { status: 0, body: undefined as unknown };
    const res = {
      status(code: number) {
        calls.status = code;
        return this;
      },
      json(body: unknown) {
        calls.body = body;
        return this;
      },
    };

    await meController({} as never, res as never);

    expect(calls.status).toBe(401);
    expect(calls.body).toEqual({ error: 'Authentication required' });
  });
});
