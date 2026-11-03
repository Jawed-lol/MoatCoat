import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import request from "supertest";
import { app } from "../src/index.js";
import { MongoMemoryServer } from "mongodb-memory-server";
import { MongoClient } from "mongodb";
import { setTestDB } from "../src/db/mongo.js";

let mongod: MongoMemoryServer;
let client: MongoClient;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  client = new MongoClient(uri);
  await client.connect();
  const db = client.db("test");
  setTestDB(db);

  process.env.MONGODB_URI = uri;
  process.env.MONGODB_DB = "test";
  process.env.JWT_SECRET = "test-secret";
});

afterAll(async () => {
  await client.close();
  await mongod.stop();
});

describe("Auth endpoints", () => {
  it("registers a new user", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "test@compare.com", password: "password123" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(201);
    expect(res.body.user).toBeDefined();
    expect(res.body.accessToken).toBeDefined();
  });

  it("logs in user", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "test@compare.com", password: "password123" })
      .set("Content-Type", "application/json");
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
  });
});

describe("Scan and History", () => {
  let token: string;

  beforeAll(async () => {
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "test@compare.com", password: "password123" })
      .set("Content-Type", "application/json");
    token = login.body.accessToken;
  });

  it("creates a scan", async () => {
    const res = await request(app)
      .post("/api/scan")
      .send({ url: "https://github.com" })
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/json");
    expect(res.status).toBe(200);
    expect(res.body.grade).toBeDefined();
  });

  it("lists history", async () => {
    const res = await request(app)
      .get("/api/history")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.scans).toBeDefined();
    expect(Array.isArray(res.body.scans)).toBe(true);
  });
});

describe("Compare endpoint", () => {
  let token: string;
  let scanId1: string;
  let scanId2: string;

  beforeAll(async () => {
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "test@compare.com", password: "password123" })
      .set("Content-Type", "application/json");
    token = login.body.accessToken;

    // Create two scans
    const scan1 = await request(app)
      .post("/api/scan")
      .send({ url: "https://github.com" })
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/json");
    scanId1 = scan1.body._id;

    const scan2 = await request(app)
      .post("/api/scan")
      .send({ url: "https://example.com" })
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/json");
    scanId2 = scan2.body._id;
  });

  it("compares two scans", async () => {
    const res = await request(app)
      .get(`/api/compare?scanId1=${scanId1}&scanId2=${scanId2}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.scan1).toBeDefined();
    expect(res.body.scan2).toBeDefined();
    expect(res.body.diff).toBeDefined();
    expect(res.body.diff.gradeDelta).toBeDefined();
    expect(res.body.diff.scoreDelta).toBeDefined();
    expect(Array.isArray(res.body.diff.headers)).toBe(true);
  });

  it("requires authentication for private scans", async () => {
    const res = await request(app)
      .get(`/api/compare?scanId1=${scanId1}&scanId2=${scanId2}`);
    expect([401, 403]).toContain(res.status);
  });
});

describe("Share endpoints", () => {
  let token: string;
  let scanId: string;

  beforeAll(async () => {
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "test@compare.com", password: "password123" })
      .set("Content-Type", "application/json");
    token = login.body.accessToken;

    const scan = await request(app)
      .post("/api/scan")
      .send({ url: "https://github.com" })
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/json");
    scanId = scan.body._id;
  });

  it("generates share link", async () => {
    const res = await request(app)
      .post(`/api/scans/${scanId}/share`)
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/json");
    expect(res.status).toBe(200);
    expect(res.body.shareToken).toBeDefined();
    expect(res.body.shareUrl).toBeDefined();
  });

  it("accesses shared scan publicly", async () => {
    const shareRes = await request(app)
      .post(`/api/scans/${scanId}/share`)
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/json");
    
    const shareToken = shareRes.body.shareToken;
    
    const res = await request(app)
      .get(`/api/share/${shareToken}`);
    expect(res.status).toBe(200);
    expect(res.body.url).toBeDefined();
    expect(res.body.grade).toBeDefined();
    expect(res.body.isShared).toBe(true);
  });

  it("revokes share link", async () => {
    // First generate a share link
    const shareRes = await request(app)
      .post(`/api/scans/${scanId}/share`)
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/json");
    
    expect(shareRes.status).toBe(200);
    
    // Then revoke it
    const res = await request(app)
      .delete(`/api/scans/${scanId}/share`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it("returns 404 for revoked share link", async () => {
    // First generate a share token
    const shareRes = await request(app)
      .post(`/api/scans/${scanId}/share`)
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/json");
    
    const shareToken = shareRes.body.shareToken;
    
    // Then revoke it
    await request(app)
      .delete(`/api/scans/${scanId}/share`)
      .set("Authorization", `Bearer ${token}`);
    
    // Try to access the REVOKED token - should 404
    const res = await request(app)
      .get(`/api/share/${shareToken}`);
    expect(res.status).toBe(404);
  });
});

describe("Schedule endpoints", () => {
  let token: string;

  beforeAll(async () => {
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "test@compare.com", password: "password123" })
      .set("Content-Type", "application/json");
    token = login.body.accessToken;
  });

  it("creates a schedule", async () => {
    const res = await request(app)
      .post("/api/schedules")
      .send({ url: "https://github.com", frequency: "daily" })
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/json");
    expect(res.status).toBe(201);
    expect(res.body.url).toBe("https://github.com");
    expect(res.body.frequency).toBe("daily");
    expect(res.body.isActive).toBe(true);
    expect(res.body.nextRunAt).toBeDefined();
  });

  it("rejects invalid frequency", async () => {
    const res = await request(app)
      .post("/api/schedules")
      .send({ url: "https://github.com", frequency: "invalid" })
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });

  it("rejects missing URL", async () => {
    const res = await request(app)
      .post("/api/schedules")
      .send({ frequency: "daily" })
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/json");
    expect(res.status).toBe(400);
  });

  it("lists schedules", async () => {
    const res = await request(app)
      .get("/api/schedules")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.schedules).toBeDefined();
    expect(Array.isArray(res.body.schedules)).toBe(true);
    expect(res.body.total).toBeGreaterThanOrEqual(1);
  });

  it("gets a schedule by ID", async () => {
    // First create a schedule
    const createRes = await request(app)
      .post("/api/schedules")
      .send({ url: "https://example.com", frequency: "weekly" })
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/json");
    
    const scheduleId = createRes.body._id;
    
    const res = await request(app)
      .get(`/api/schedules/${scheduleId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body._id).toBe(scheduleId);
    expect(res.body.url).toBe("https://example.com");
    expect(res.body.frequency).toBe("weekly");
  });

  it("updates a schedule", async () => {
    // First create a schedule
    const createRes = await request(app)
      .post("/api/schedules")
      .send({ url: "https://example.com", frequency: "daily" })
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/json");
    
    const scheduleId = createRes.body._id;
    
    // Update the schedule
    const res = await request(app)
      .patch(`/api/schedules/${scheduleId}`)
      .send({ frequency: "monthly", isActive: false })
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/json");
    expect(res.status).toBe(200);
    expect(res.body.frequency).toBe("monthly");
    expect(res.body.isActive).toBe(false);
  });

  it("deletes a schedule", async () => {
    // First create a schedule
    const createRes = await request(app)
      .post("/api/schedules")
      .send({ url: "https://example.com", frequency: "daily" })
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/json");
    
    const scheduleId = createRes.body._id;
    
    // Delete the schedule
    const res = await request(app)
      .delete(`/api/schedules/${scheduleId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    
    // Verify it's deleted
    const getRes = await request(app)
      .get(`/api/schedules/${scheduleId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(getRes.status).toBe(404);
  });

  it("requires authentication", async () => {
    const res = await request(app)
      .get("/api/schedules");
    expect([401, 403]).toContain(res.status);
  });
});