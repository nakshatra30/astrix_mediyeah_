import { afterEach, describe, expect, it, vi } from "vitest";

const ORIGIN_KEYS = ["PUBLIC_BASE_URL", "CLIENT_URL", "CORS_ALLOWED_ORIGINS"] as const;
const initialEnv = Object.fromEntries(ORIGIN_KEYS.map((key) => [key, process.env[key]]));
const initialNodeEnv = process.env.NODE_ENV;

async function loadEnvModule() {
  vi.resetModules();
  return import("../../src/config/env.js");
}

afterEach(() => {
  for (const key of ORIGIN_KEYS) {
    if (initialEnv[key] === undefined) delete process.env[key];
    else process.env[key] = initialEnv[key];
  }
  process.env.NODE_ENV = initialNodeEnv;
});

describe("browser-facing origin configuration", () => {
  it("defaults to a browser-accessible localhost URL in development", async () => {
    process.env.NODE_ENV = "development";
    const { publicBaseUrl } = await loadEnvModule();
    expect(publicBaseUrl()).toBe("http://localhost:5000");
  });

  it("defaults to the local listening port in production when PUBLIC_BASE_URL is unset", async () => {
    process.env.NODE_ENV = "production";
    process.env.CLIENT_URL = "https://astrix.example";
    const { publicBaseUrl } = await loadEnvModule();
    expect(publicBaseUrl()).toBe("http://localhost:5000");
  });

  it("uses PUBLIC_BASE_URL when configured with a deployed origin", async () => {
    process.env.NODE_ENV = "development";
    process.env.PUBLIC_BASE_URL = "https://api.astrix.example/";
    const { publicBaseUrl } = await loadEnvModule();
    expect(publicBaseUrl()).toBe("https://api.astrix.example");
  });

  it.each(["http://0.0.0.0:5000", "http://[::]:5000"])(
    "rejects non-browser-accessible PUBLIC_BASE_URL %s",
    async (value) => {
      process.env.PUBLIC_BASE_URL = value;
      await expect(loadEnvModule().then(({ publicBaseUrl }) => publicBaseUrl())).rejects.toThrow(
        /browser-accessible/,
      );
    },
  );

  it.each(["CLIENT_URL", "CORS_ALLOWED_ORIGINS"])("rejects 0.0.0.0 in %s", async (key) => {
    process.env[key] = "http://0.0.0.0:5173";
    await expect(loadEnvModule()).rejects.toThrow(/browser-accessible/);
  });

  it("normalizes the configured frontend origin for CORS", async () => {
    process.env.CLIENT_URL = "http://localhost:5173/";
    const { env } = await loadEnvModule();
    expect(env.clientUrl).toBe("http://localhost:5173");
  });

  it("keeps session cookies usable over HTTP localhost in production mode", async () => {
    process.env.NODE_ENV = "production";
    process.env.CLIENT_URL = "http://localhost:5173";
    const { sessionCookieSecure } = await loadEnvModule();
    expect(sessionCookieSecure()).toBe(false);
  });

  it("enables Secure session cookies when the production frontend origin is https", async () => {
    process.env.NODE_ENV = "production";
    process.env.CLIENT_URL = "https://astrix.example";
    const { sessionCookieSecure } = await loadEnvModule();
    expect(sessionCookieSecure()).toBe(true);
  });
});
