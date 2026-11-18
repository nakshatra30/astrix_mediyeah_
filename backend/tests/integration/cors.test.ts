import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../helpers.js";

const BASE = "/api/v1";
const HEALTH = `${BASE}/health`;

// CLIENT_URL plus the explicit CORS_ALLOWED_ORIGINS fixture from tests/setup.ts.
const APPROVED_ORIGINS = [
  "http://localhost:5173",
  "https://staging.astrix.example",
  "https://astrix-preview-abc.vercel.app",
];

// Platform-shaped origins that were never explicitly approved.
const BLOCKED_ORIGINS = [
  "https://unrelated-project.vercel.app",
  "https://unrelated-app.onrender.com",
  "https://astrix-preview-abc.vercel.app.evil.example",
  "https://evil.example.com",
];

function preflight(origin?: string) {
  const req = request(app)
    .options(HEALTH)
    .set("Access-Control-Request-Method", "POST")
    .set("Access-Control-Request-Headers", "content-type,x-csrf-token");
  return origin === undefined ? req : req.set("Origin", origin);
}

describe("CORS origin allowlisting", () => {
  it.each(APPROVED_ORIGINS)("reflects approved origin %s on preflight", async (origin) => {
    const res = await preflight(origin);
    expect(res.status).toBe(204);
    expect(res.headers["access-control-allow-origin"]).toBe(origin);
    expect(res.headers["access-control-allow-credentials"]).toBe("true");
    expect(res.headers["access-control-allow-methods"]).toContain("POST");
    expect(res.headers["access-control-allow-headers"]).toContain("X-CSRF-Token");
    expect(res.headers.vary).toContain("Origin");
  });

  it.each(APPROVED_ORIGINS)("reflects approved origin %s on normal requests", async (origin) => {
    const res = await request(app).get(HEALTH).set("Origin", origin);
    expect(res.status).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBe(origin);
    expect(res.headers["access-control-allow-credentials"]).toBe("true");
    expect(res.headers.vary).toContain("Origin");
  });

  it.each(BLOCKED_ORIGINS)("does not allow unlisted origin %s on preflight", async (origin) => {
    const res = await preflight(origin);
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
    expect(res.headers["access-control-allow-credentials"]).toBeUndefined();
  });

  it.each(BLOCKED_ORIGINS)("does not allow unlisted origin %s on normal requests", async (origin) => {
    const res = await request(app).get(HEALTH).set("Origin", origin);
    expect(res.status).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
    expect(res.headers["access-control-allow-credentials"]).toBeUndefined();
  });

  it("ignores spoofed forwarded headers when validating the origin", async () => {
    const res = await preflight("https://spoofed.example.com")
      .set("Host", "spoofed.example.com")
      .set("X-Forwarded-Host", "localhost:5173")
      .set("X-Forwarded-Proto", "http");
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
    expect(res.headers["access-control-allow-credentials"]).toBeUndefined();
  });

  it("does not treat a self-asserted forwarded host as a same-origin match", async () => {
    const res = await request(app)
      .get(HEALTH)
      .set("Origin", "https://attacker.example.com")
      .set("Host", "api.astrix.example")
      .set("X-Forwarded-Host", "attacker.example.com")
      .set("X-Forwarded-Proto", "https");
    expect(res.status).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("does not emit CORS headers when Origin is missing", async () => {
    const getRes = await request(app).get(HEALTH);
    expect(getRes.status).toBe(200);
    expect(getRes.headers["access-control-allow-origin"]).toBeUndefined();
    expect(getRes.headers["access-control-allow-credentials"]).toBeUndefined();

    const optionsRes = await preflight();
    expect(optionsRes.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
