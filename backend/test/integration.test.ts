import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import app from "../src/app";
import { Click } from "../src/models/click";
import { Url } from "../src/models/url";
import { User } from "../src/models/user";

const mongoUri = process.env.TEST_MONGODB_URI;
const integration = mongoUri ? describe : describe.skip;

integration("MongoDB URL shortener integration", () => {
  beforeAll(async () => {
    await mongoose.connect(mongoUri as string, { serverSelectionTimeoutMS: 5000 });
  });

  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), Url.deleteMany({}), Click.deleteMany({})]);
  });

  afterAll(async () => {
    await Promise.all([User.deleteMany({}), Url.deleteMany({}), Click.deleteMany({})]);
    await mongoose.disconnect();
  });

  it("persists authenticated ownership and records redirect analytics", async () => {
    const agent = request.agent(app);
    const email = `integration-${Date.now()}@example.com`;
    const registration = await agent.post("/api/auth/register").send({ name: "Integration User", email, password: "password123" });
    expect(registration.status).toBe(201);
    expect(registration.body.data.user).not.toHaveProperty("password");
    expect((await request(app).post("/api/auth/register").send({ name: "Duplicate", email, password: "password123" })).status).toBe(409);
    const loginAgent = request.agent(app);
    expect((await loginAgent.post("/api/auth/login").send({ email, password: "password123" })).status).toBe(200);
    expect((await loginAgent.get("/api/auth/me")).status).toBe(200);
    expect((await loginAgent.post("/api/auth/logout")).status).toBe(200);
    expect((await loginAgent.get("/api/auth/me")).status).toBe(401);

    const created = await agent.post("/api/urls/shorten").send({ originalUrl: "https://example.com", customCode: `test-${Date.now()}` });
    expect(created.status).toBe(201);
    const stored = await Url.findOne({ shortCode: created.body.data.shortCode });
    expect(stored?.userId?.toString()).toBe(registration.body.data.user.id);

    const redirect = await request(app).get(`/${created.body.data.shortCode}`);
    expect(redirect.status).toBe(302);
    expect(redirect.headers.location).toBe("https://example.com");

    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(await Click.countDocuments({ urlId: stored?._id })).toBe(1);
    const dashboard = await agent.get("/api/urls");
    expect(dashboard.status).toBe(200);
    expect(dashboard.body.data.urls).toHaveLength(1);
    const overview = await agent.get("/api/analytics/overview?days=7");
    expect(overview.status).toBe(200);
    expect(overview.body.data.totalClicks).toBe(1);
    const individual = await agent.get(`/api/analytics/urls/${stored?._id}?days=7`);
    expect(individual.status).toBe(200);
    expect(individual.body.data.totalClicks).toBe(1);
    expect((await agent.get("/api/analytics/overview?days=14")).status).toBe(400);
  });

  it("supports anonymous links, aliases, validation, expiry and ownership isolation", async () => {
    const anonymous = await request(app).post("/api/urls/shorten").send({ originalUrl: "https://example.org/path" });
    expect(anonymous.status).toBe(201);
    const anonymousRecord = await Url.findOne({ shortCode: anonymous.body.data.shortCode });
    expect(anonymousRecord?.userId).toBeNull();

    const customCode = `alias-${Date.now()}`;
    const custom = await request(app).post("/api/urls/shorten").send({ originalUrl: "https://example.org", customCode });
    expect(custom.status).toBe(201);
    expect((await request(app).post("/api/urls/shorten").send({ originalUrl: "https://example.org", customCode })).status).toBe(409);
    expect((await request(app).post("/api/urls/shorten").send({ originalUrl: "javascript:alert(1)", customCode: "bad" })).status).toBe(400);
    expect((await request(app).post("/api/urls/shorten").send({ originalUrl: "https://example.org", customCode: "admin" })).status).toBe(400);

    const expired = await Url.create({ originalUrl: "https://expired.example", shortCode: `expired-${Date.now()}`, shortUrl: "http://localhost:5000/expired", expiresAt: new Date(Date.now() - 1000) });
    expect((await request(app).get(`/${expired.shortCode}`)).status).toBe(410);
    const inactive = await Url.create({ originalUrl: "https://inactive.example", shortCode: `inactive-${Date.now()}`, shortUrl: "http://localhost:5000/inactive", isActive: false });
    expect((await request(app).get(`/${inactive.shortCode}`)).status).toBe(404);

    const agentA = request.agent(app);
    const agentB = request.agent(app);
    const registrationA = await agentA.post("/api/auth/register").send({ name: "User A", email: `a-${Date.now()}@example.com`, password: "password123" });
    const registrationB = await agentB.post("/api/auth/register").send({ name: "User B", email: `b-${Date.now()}@example.com`, password: "password123" });
    expect(registrationA.status).toBe(201);
    expect(registrationB.status).toBe(201);
    expect((await agentA.post("/api/auth/login").send({ email: "wrong@example.com", password: "password123" })).status).toBe(401);

    const urlA = await agentA.post("/api/urls/shorten").send({ originalUrl: "https://a.example" });
    const urlB = await agentB.post("/api/urls/shorten").send({ originalUrl: "https://b.example" });
    const storedB = await Url.findOne({ shortCode: urlB.body.data.shortCode });
    expect((await agentA.get("/api/urls?search=a.example&limit=1")).body.data.urls).toHaveLength(1);
    expect((await agentA.delete(`/api/urls/${storedB?._id}`)).status).toBe(404);
    expect((await agentA.get(`/api/analytics/urls/${storedB?._id}`)).status).toBe(404);
    expect((await agentA.delete(`/api/urls/${(await Url.findOne({ shortCode: urlA.body.data.shortCode }))?._id}`)).status).toBe(200);
  });

  it("requires the password and tracks only successful protected redirects", async () => {
    const protectedUrl = await request(app).post("/api/urls/shorten").send({ originalUrl: "https://protected.example", customCode: `protected-${Date.now()}`, password: "password123" });
    expect(protectedUrl.status).toBe(201);
    const shortCode = protectedUrl.body.data.shortCode as string;
    const stored = await Url.findOne({ shortCode }).select("+passwordHash");
    expect(stored?.passwordHash).toBeTruthy();
    expect(stored?.passwordHash).not.toBe("password123");
    expect((await request(app).get(`/${shortCode}`)).headers.location).toContain("/unlock/");
    expect((await request(app).post(`/api/urls/${shortCode}/unlock`).send({ password: "wrong-password" })).status).toBe(401);
    expect((await Click.countDocuments({ urlId: stored?._id }))).toBe(0);
    const unlocked = await request(app).post(`/api/urls/${shortCode}/unlock`).send({ password: "password123" });
    expect(unlocked.status).toBe(200);
    expect(unlocked.body.data.redirectUrl).toBe("https://protected.example");
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(await Click.countDocuments({ urlId: stored?._id })).toBe(1);
  });
});
