import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import request from "supertest";
import { app } from "../src/index.js";
import { MongoMemoryServer } from "mongodb-memory-server";
import { MongoClient } from "mongodb";
import { setTestDB } from "../src/db/mongo.js";

// The loop PRODUCT.md builds the product on, against the real app: a scan
// needs no account (value before signup), and an account makes the loop
// repeatable. The individual endpoints are covered by integration.test.ts;
// this file proves the spine holds end to end.
let mongod: MongoMemoryServer;
let mongoClient: MongoClient;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  mongoClient = new MongoClient(uri);
  await mongoClient.connect();
  setTestDB(mongoClient.db("test"));

  process.env.MONGODB_URI = uri;
  process.env.MONGODB_DB = "test";
  process.env.JWT_SECRET = "test-secret";
});

afterAll(async () => {
  await mongoClient.close();
  await mongod.stop();
});

describe("product loop", () => {
  it("grades a scan for a visitor with no account", async () => {
    const res = await request(app)
      .post("/api/scan")
      .send({ url: "https://github.com" })
      .set("Content-Type", "application/json");

    expect(res.status).toBe(200);
    expect(res.body.grade).toMatch(/^(A\+|A|B|C|D|F)$/);
    expect(Array.isArray(res.body.headers)).toBe(true);
    // The six scored headers, each with its weight and a fix to give.
    expect(res.body.headers).toHaveLength(6);
    for (const header of res.body.headers) {
      expect(header.explanation).toBeTruthy();
      expect(header.fix).toBeTruthy();
      expect(header.maxScore).toBeGreaterThan(0);
    }
  });

  it("keeps the account loop: register, scan, scan is in history", async () => {
    const email = `loop-${Date.now()}@example.com`;
    const registered = await request(app)
      .post("/api/auth/register")
      .send({ email, password: "password123" })
      .set("Content-Type", "application/json");
    expect(registered.status).toBe(201);
    const token = registered.body.accessToken;

    const scanned = await request(app)
      .post("/api/scan")
      .send({ url: "https://example.org" })
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/json");
    expect(scanned.status).toBe(200);

    const history = await request(app)
      .get("/api/history")
      .set("Authorization", `Bearer ${token}`);
    expect(history.status).toBe(200);
    const urls = history.body.scans.map((s: { url: string }) => s.url);
    expect(urls).toContain("https://example.org/");
  });
});
