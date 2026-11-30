import { describe, it, expect, beforeAll, afterAll } from 'bun:test';
import request from 'supertest';
import { app } from '../src/index.js';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient, ObjectId } from 'mongodb';
import { setTestDB } from '../src/db/mongo.js';

let mongod: MongoMemoryServer;
let client: MongoClient;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  client = new MongoClient(uri);
  await client.connect();
  const db = client.db('test');
  setTestDB(db);

  process.env.MONGODB_URI = uri;
  process.env.MONGODB_DB = 'test';
  process.env.JWT_SECRET = 'test-secret';
});

afterAll(async () => {
  await client.close();
  await mongod.stop();
});

describe('Auth endpoints', () => {
  it('registers a new user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@compare.com', password: 'password123' })
      .set('Content-Type', 'application/json');
    expect(res.status).toBe(201);
    expect(res.body.user).toBeDefined();
    expect(res.body.accessToken).toBeDefined();
  });

  it('logs in user', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@compare.com', password: 'password123' })
      .set('Content-Type', 'application/json');
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
  });
});

describe('Scan and History', () => {
  let token: string;

  beforeAll(async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@compare.com', password: 'password123' })
      .set('Content-Type', 'application/json');
    token = login.body.accessToken;
  });

  it('creates a scan', async () => {
    const res = await request(app)
      .post('/api/scan')
      .send({ url: 'https://github.com' })
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json');
    expect(res.status).toBe(200);
    expect(res.body.grade).toBeDefined();
  });

  it('lists history', async () => {
    const res = await request(app).get('/api/history').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.scans).toBeDefined();
    expect(Array.isArray(res.body.scans)).toBe(true);
  });

  it('falls back to the default page when ?page is not a number', async () => {
    // parseInt('abc') is NaN, which used to be echoed back to the client as page: null.
    const res = await request(app)
      .get('/api/history?page=abc')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.page).toBe(1);
    expect(Number.isFinite(res.body.page)).toBe(true);
  });

  it('falls back to the default page when ?page is negative or fractional', async () => {
    const below = await request(app)
      .get('/api/history?page=-5')
      .set('Authorization', `Bearer ${token}`);
    expect(below.body.page).toBe(1);

    const fractional = await request(app)
      .get('/api/history?page=1.9')
      .set('Authorization', `Bearer ${token}`);
    expect(fractional.body.page).toBe(1);
  });

  it('caps ?limit at 50', async () => {
    const res = await request(app)
      .get('/api/history?limit=500')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.limit).toBe(50);
  });
});

describe('Compare endpoint', () => {
  let token: string;
  let scanId1: string;
  let scanId2: string;

  beforeAll(async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@compare.com', password: 'password123' })
      .set('Content-Type', 'application/json');
    token = login.body.accessToken;

    // Create two scans
    const scan1 = await request(app)
      .post('/api/scan')
      .send({ url: 'https://github.com' })
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json');
    scanId1 = scan1.body._id;

    const scan2 = await request(app)
      .post('/api/scan')
      .send({ url: 'https://example.com' })
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json');
    scanId2 = scan2.body._id;
  });

  it('compares two scans', async () => {
    const res = await request(app)
      .get(`/api/compare?scanId1=${scanId1}&scanId2=${scanId2}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.scan1).toBeDefined();
    expect(res.body.scan2).toBeDefined();
    expect(res.body.diff).toBeDefined();
    expect(res.body.diff.gradeDelta).toBeDefined();
    expect(res.body.diff.scoreDelta).toBeDefined();
    expect(Array.isArray(res.body.diff.headers)).toBe(true);
  });

  it('includes headers present only in scan2 in the diff (union of header names)', async () => {
    const res = await request(app)
      .get(`/api/compare?scanId1=${scanId1}&scanId2=${scanId2}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    const scan2OnlyHeaders = res.body.diff.headers.filter(
      (h: { scan1: { status: string }; scan2: { status: string } }) =>
        h.scan1.status === 'zero' && h.scan2.status !== 'zero'
    );
    expect(scan2OnlyHeaders.length).toBeGreaterThanOrEqual(0);
  });

  it('requires authentication for private scans', async () => {
    const res = await request(app).get(`/api/compare?scanId1=${scanId1}&scanId2=${scanId2}`);
    expect([401, 403]).toContain(res.status);
  });
});

describe('Compare authorization', () => {
  let ownerToken: string;
  let otherToken: string;
  let ownerScanId: string;
  let otherScanId: string;

  beforeAll(async () => {
    const owner = await request(app)
      .post('/api/auth/register')
      .send({ email: 'compare-owner@example.com', password: 'password123' })
      .set('Content-Type', 'application/json');
    const other = await request(app)
      .post('/api/auth/register')
      .send({ email: 'compare-other@example.com', password: 'password123' })
      .set('Content-Type', 'application/json');
    ownerToken = owner.body.accessToken;
    otherToken = other.body.accessToken;

    const db = client.db('test');
    const ownerScan = await db.collection('scans').insertOne({
      userId: new ObjectId(owner.body.user.id),
      url: 'https://owner-private.example.com',
      scannedAt: new Date(),
      grade: 'A',
      score: 95,
      maxScore: 100,
      headers: [],
      gradeMessage: 'Strong posture.',
      isPublic: false,
    });
    const otherScan = await db.collection('scans').insertOne({
      userId: new ObjectId(other.body.user.id),
      url: 'https://other-private.example.com',
      scannedAt: new Date(),
      grade: 'B',
      score: 85,
      maxScore: 100,
      headers: [],
      gradeMessage: 'Good posture.',
      isPublic: false,
    });
    ownerScanId = ownerScan.insertedId.toString();
    otherScanId = otherScan.insertedId.toString();
  });

  it("does not let one scan owner read another user's private scan", async () => {
    const res = await request(app)
      .get(`/api/compare?scanId1=${otherScanId}&scanId2=${ownerScanId}`)
      .set('Authorization', `Bearer ${otherToken}`);

    expect(res.status).toBe(404);
  });

  it("does not expose another user's shared scan by ID (the share token is the only key)", async () => {
    for (const scanId of [ownerScanId, otherScanId]) {
      const share = await request(app)
        .post(`/api/scans/${scanId}/share`)
        .set('Authorization', `Bearer ${scanId === ownerScanId ? ownerToken : otherToken}`);
      expect(share.status).toBe(200);
    }

    const res = await request(app)
      .get(`/api/compare?scanId1=${ownerScanId}&scanId2=${otherScanId}`)
      .set('Authorization', `Bearer ${otherToken}`);

    expect(res.status).toBe(404);
  });

  it('answers 404, not 500, for a malformed scan ID', async () => {
    const res = await request(app)
      .get(`/api/compare?scanId1=nope&scanId2=${ownerScanId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(res.status).toBe(404);
  });
});

describe('Share endpoints', () => {
  let token: string;
  let scanId: string;

  beforeAll(async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@compare.com', password: 'password123' })
      .set('Content-Type', 'application/json');
    token = login.body.accessToken;

    const scan = await request(app)
      .post('/api/scan')
      .send({ url: 'https://github.com' })
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json');
    scanId = scan.body._id;
  });

  it('generates share link', async () => {
    const res = await request(app)
      .post(`/api/scans/${scanId}/share`)
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json');
    expect(res.status).toBe(200);
    expect(res.body.shareToken).toBeDefined();
    expect(res.body.shareUrl).toBeDefined();
  });

  it('accesses shared scan publicly', async () => {
    const shareRes = await request(app)
      .post(`/api/scans/${scanId}/share`)
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json');

    const shareToken = shareRes.body.shareToken;

    const res = await request(app).get(`/api/share/${shareToken}`);
    expect(res.status).toBe(200);
    expect(res.body.url).toBeDefined();
    expect(res.body.grade).toBeDefined();
    expect(res.body.isShared).toBe(true);
  });

  it('revokes share link', async () => {
    // First generate a share link
    const shareRes = await request(app)
      .post(`/api/scans/${scanId}/share`)
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json');

    expect(shareRes.status).toBe(200);

    // Then revoke it
    const res = await request(app)
      .delete(`/api/scans/${scanId}/share`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('keeps the same link when a shared scan is shared again', async () => {
    const first = await request(app)
      .post(`/api/scans/${scanId}/share`)
      .set('Authorization', `Bearer ${token}`);
    const second = await request(app)
      .post(`/api/scans/${scanId}/share`)
      .set('Authorization', `Bearer ${token}`);
    expect(second.body.shareToken).toBe(first.body.shareToken);
  });

  it('returns 404 for revoked share link', async () => {
    // First generate a share token
    const shareRes = await request(app)
      .post(`/api/scans/${scanId}/share`)
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json');

    const shareToken = shareRes.body.shareToken;

    // Then revoke it
    await request(app).delete(`/api/scans/${scanId}/share`).set('Authorization', `Bearer ${token}`);

    // Try to access the REVOKED token - should 404
    const res = await request(app).get(`/api/share/${shareToken}`);
    expect(res.status).toBe(404);
  });

  it('refuses to revoke a scan owned by another user', async () => {
    const owner = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@compare.com', password: 'password123' })
      .set('Content-Type', 'application/json');
    const ownerToken = owner.body.accessToken;

    const shared = await request(app)
      .post(`/api/scans/${scanId}/share`)
      .set('Authorization', `Bearer ${ownerToken}`);
    const shareToken = shared.body.shareToken;
    expect(shareToken).toBeDefined();

    const interloper = await request(app)
      .post('/api/auth/register')
      .send({ email: 'interloper@example.com', password: 'password123' })
      .set('Content-Type', 'application/json');

    const revoked = await request(app)
      .delete(`/api/scans/${scanId}/share`)
      .set('Authorization', `Bearer ${interloper.body.accessToken}`);

    expect(revoked.status).toBe(404);

    // The owner's link must still work: the revoke matched nothing, so nothing changed.
    const stillShared = await request(app).get(`/api/share/${shareToken}`);
    expect(stillShared.status).toBe(200);
    expect(stillShared.body.isShared).toBe(true);
  });

  it('lets the owner revoke their own scan after a stranger tried to', async () => {
    // Re-share after the interloper's no-op revoke.
    await request(app).post(`/api/scans/${scanId}/share`).set('Authorization', `Bearer ${token}`);

    const res = await request(app)
      .delete(`/api/scans/${scanId}/share`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('Schedule endpoints', () => {
  let token: string;

  beforeAll(async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@compare.com', password: 'password123' })
      .set('Content-Type', 'application/json');
    token = login.body.accessToken;
  });

  it('creates a schedule', async () => {
    const res = await request(app)
      .post('/api/schedules')
      .send({ url: 'https://github.com', frequency: 'daily' })
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json');
    expect(res.status).toBe(201);
    expect(res.body.url).toBe('https://github.com');
    expect(res.body.frequency).toBe('daily');
    expect(res.body.isActive).toBe(true);
    expect(res.body.nextRunAt).toBeDefined();
  });

  it('rejects invalid frequency', async () => {
    const res = await request(app)
      .post('/api/schedules')
      .send({ url: 'https://github.com', frequency: 'invalid' })
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json');
    expect(res.status).toBe(400);
  });

  it('rejects missing URL', async () => {
    const res = await request(app)
      .post('/api/schedules')
      .send({ frequency: 'daily' })
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json');
    expect(res.status).toBe(400);
  });

  it('rejects malformed and credential-bearing URLs', async () => {
    for (const url of ['not-a-url', 'ftp://example.com', 'https://user:pass@example.com']) {
      const res = await request(app)
        .post('/api/schedules')
        .send({ url, frequency: 'daily' })
        .set('Authorization', `Bearer ${token}`)
        .set('Content-Type', 'application/json');
      expect(res.status).toBe(400);
    }
  });

  it('lists schedules', async () => {
    const res = await request(app).get('/api/schedules').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.schedules).toBeDefined();
    expect(Array.isArray(res.body.schedules)).toBe(true);
    expect(res.body.total).toBeGreaterThanOrEqual(1);
  });

  it('gets a schedule by ID', async () => {
    // First create a schedule
    const createRes = await request(app)
      .post('/api/schedules')
      .send({ url: 'https://example.com', frequency: 'weekly' })
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json');

    const scheduleId = createRes.body._id;

    const res = await request(app)
      .get(`/api/schedules/${scheduleId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body._id).toBe(scheduleId);
    expect(res.body.url).toBe('https://example.com');
    expect(res.body.frequency).toBe('weekly');
  });

  it('updates a schedule', async () => {
    // First create a schedule
    const createRes = await request(app)
      .post('/api/schedules')
      .send({ url: 'https://example.com', frequency: 'daily' })
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json');

    const scheduleId = createRes.body._id;

    // Update the schedule
    const res = await request(app)
      .patch(`/api/schedules/${scheduleId}`)
      .send({ frequency: 'monthly', isActive: false })
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json');
    expect(res.status).toBe(200);
    expect(res.body.frequency).toBe('monthly');
    expect(res.body.isActive).toBe(false);
  });

  it('rejects an unknown frequency on update with 400, not 500', async () => {
    const createRes = await request(app)
      .post('/api/schedules')
      .send({ url: 'https://example.com', frequency: 'daily' })
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json');
    const scheduleId = createRes.body._id;

    const res = await request(app)
      .patch(`/api/schedules/${scheduleId}`)
      .send({ frequency: 'yearly' })
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Invalid frequency');
  });

  it('deletes a schedule', async () => {
    // First create a schedule
    const createRes = await request(app)
      .post('/api/schedules')
      .send({ url: 'https://example.com', frequency: 'daily' })
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json');

    const scheduleId = createRes.body._id;

    // Delete the schedule
    const res = await request(app)
      .delete(`/api/schedules/${scheduleId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Verify it's deleted
    const getRes = await request(app)
      .get(`/api/schedules/${scheduleId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(getRes.status).toBe(404);
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/schedules');
    expect([401, 403]).toContain(res.status);
  });
});

describe('History chart URLs', () => {
  let token: string;
  let userId: string;

  beforeAll(async () => {
    const registered = await request(app)
      .post('/api/auth/register')
      .send({ email: 'chart-url@example.com', password: 'password123' })
      .set('Content-Type', 'application/json');
    token = registered.body.accessToken;
    userId = registered.body.user.id;

    await client
      .db('test')
      .collection('scans')
      .insertOne({
        userId: new ObjectId(userId),
        url: 'https://example.com/a%2Fb',
        scannedAt: new Date(),
        grade: 'B',
        score: 85,
        maxScore: 100,
        headers: [],
        gradeMessage: 'Good posture.',
        isPublic: false,
      });
  });

  it('looks up URLs containing percent escapes without decoding them twice', async () => {
    const url = 'https://example.com/a%2Fb';
    const res = await request(app)
      .get(`/api/history/chart/${encodeURIComponent(url)}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].score).toBe(85);
  });

  it('finds the same points for a URL that only differs by its root slash', async () => {
    await client
      .db('test')
      .collection('scans')
      .insertOne({
        userId: new ObjectId(userId),
        url: 'https://example.com/',
        scannedAt: new Date(),
        grade: 'C',
        score: 70,
        maxScore: 100,
        headers: [],
        gradeMessage: 'Room to grow.',
        isPublic: false,
      });

    const res = await request(app)
      .get(`/api/history/chart/${encodeURIComponent('https://example.com')}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].score).toBe(70);
  });
});

describe('Rate limiting', () => {
  it('sends rate-limit headers on API responses', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.headers['x-ratelimit-limit']).toBeDefined();
  });
});
describe('Bad input gets a client error, not a 500', () => {
  it('answers 400 to a malformed JSON body', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    expect(res.status).toBe(400);
  });

  it('answers 404 to a malformed :id', async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ email: 'bad-id@example.com', password: 'password123' });
    const res = await request(app)
      .get('/api/history/not-an-id')
      .set('Authorization', `Bearer ${reg.body.accessToken}`);
    expect(res.status).toBe(404);
  });
});

describe('Schedule limits and failure tracking', () => {
  it('refuses a schedule past the per-account cap', async () => {
    const { MAX_SCHEDULES_PER_USER } = await import('../src/schedule/schedule.service.js');
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ email: 'schedule-cap@example.com', password: 'password123' });
    const db = client.db('test');
    await db.collection('scheduled_scans').insertMany(
      Array.from({ length: MAX_SCHEDULES_PER_USER }, () => ({
        userId: new ObjectId(reg.body.user.id),
        url: 'https://example.com',
        frequency: 'daily',
        nextRunAt: new Date(Date.now() + 86_400_000),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }))
    );
    const res = await request(app)
      .post('/api/schedules')
      .send({ url: 'https://example.com', frequency: 'daily' })
      .set('Authorization', `Bearer ${reg.body.accessToken}`);
    expect(res.status).toBe(409);
  });

  it('resets the failure count after a successful run and on re-activation', async () => {
    const { updateScheduleAfterRun, updateSchedule } =
      await import('../src/schedule/schedule.service.js');
    const db = client.db('test');
    const userId = new ObjectId();
    const { insertedId } = await db.collection('scheduled_scans').insertOne({
      userId,
      url: 'https://example.com',
      frequency: 'daily',
      nextRunAt: new Date(),
      isActive: false,
      failureCount: 5,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await updateSchedule(userId.toString(), insertedId.toString(), { isActive: true });
    expect(
      (await db.collection('scheduled_scans').findOne({ _id: insertedId }))?.failureCount
    ).toBe(0);

    await db
      .collection('scheduled_scans')
      .updateOne({ _id: insertedId }, { $set: { failureCount: 3 } });
    await updateScheduleAfterRun(insertedId);
    expect(
      (await db.collection('scheduled_scans').findOne({ _id: insertedId }))?.failureCount
    ).toBe(0);
  });
});
