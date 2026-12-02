import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../src/app";

describe("HTTP validation and availability", () => {
  it("reports database state instead of claiming health", async () => {
    const response = await request(app).get("/api/health");
    expect([200, 503]).toContain(response.status);
    expect(response.body).toHaveProperty("database");
  });

  it("rejects protected routes without authentication", async () => {
    const response = await request(app).get("/api/analytics/overview?days=7");
    expect(response.status).toBe(401);
  });

  it("rejects unsafe URLs before database access", async () => {
    const response = await request(app).post("/api/urls/shorten").send({ originalUrl: "javascript:alert(1)" });
    expect(response.status).toBe(400);
  });
});
