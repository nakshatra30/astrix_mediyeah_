import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../helpers.js";

const BASE = "/api/v1";

const PUBLIC_GET_ROUTES = [
  `${BASE}/health`,
  `${BASE}/public/home`,
  `${BASE}/public/projects`,
  `${BASE}/public/services`,
  `${BASE}/public/testimonials`,
  `${BASE}/public/site-settings`,
  `${BASE}/projects`,
  `${BASE}/categories`,
  `${BASE}/services`,
  `${BASE}/testimonials`,
  `${BASE}/site-settings`,
];

describe("Unauthenticated API access", () => {
  it.each(PUBLIC_GET_ROUTES)("serves %s without a session", async (route) => {
    const res = await request(app).get(route);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("data");
    expect(res.body.error).toBeUndefined();
  });

  it("returns 401 UNAUTHENTICATED for /auth/me without a session", async () => {
    const res = await request(app).get(`${BASE}/auth/me`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("returns 401 UNAUTHENTICATED for admin routes without a session", async () => {
    const res = await request(app).get(`${BASE}/admin/projects`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });
});
