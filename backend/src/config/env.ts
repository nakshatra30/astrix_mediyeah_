import "dotenv/config";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim() === "") {
    throw new Error(
      `Missing required environment variable: ${name}. Copy backend/.env.example to backend/.env and configure it.`,
    );
  }
  return value.trim();
}

function optionalEnv(name: string, fallback: string): string {
  const value = process.env[name];
  return value !== undefined && value.trim() !== "" ? value.trim() : fallback;
}

function parsePositiveInt(name: string, fallback: string): number {
  const parsed = Number.parseInt(optionalEnv(name, fallback), 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`Environment variable ${name} must be a positive integer.`);
  }
  return parsed;
}

const NON_BROWSER_HOSTS = new Set(["0.0.0.0", "::", "[::]"]);

function parseBrowserOrigin(name: string, value: string): string {
  const candidate = value.replace(/\/+$/, "");
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(`Environment variable ${name} contains an invalid origin: ${value}`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Environment variable ${name} only supports http/https origins: ${value}`);
  }
  if (parsed.origin !== candidate) {
    throw new Error(
      `Environment variable ${name} must contain origins only (no paths, query strings, or fragments): ${value}`,
    );
  }
  if (NON_BROWSER_HOSTS.has(parsed.hostname)) {
    throw new Error(
      `Environment variable ${name} must be a browser-accessible origin, not ${parsed.hostname}; use localhost or the deployed host.`,
    );
  }
  return parsed.origin;
}

function parseOriginList(name: string): string[] {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return [];

  return raw
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry !== "")
    .map((entry) => {
      if (entry.includes("*")) {
        throw new Error(`Environment variable ${name} must not contain wildcard origins.`);
      }
      return parseBrowserOrigin(name, entry);
    });
}

const nodeEnv = process.env.NODE_ENV?.trim() || "development";

export const env = {
  nodeEnv,
  isProduction: nodeEnv === "production",
  isTest: nodeEnv === "test",
  port: parsePositiveInt("PORT", "5000"),
  databaseUrl: requireEnv("DATABASE_URL"),
  sessionSecret: requireEnv("SESSION_SECRET"),
  sessionCookieName: optionalEnv("SESSION_COOKIE_NAME", "astrix.sid"),
  sessionTtlHours: parsePositiveInt("SESSION_TTL_HOURS", "8"),
  bcryptRounds: parsePositiveInt("BCRYPT_ROUNDS", "12"),
  clientUrl: parseBrowserOrigin("CLIENT_URL", optionalEnv("CLIENT_URL", "http://localhost:5173")),
  corsAllowedOrigins: parseOriginList("CORS_ALLOWED_ORIGINS"),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() || "",
    apiKey: process.env.CLOUDINARY_API_KEY?.trim() || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET?.trim() || "",
    folder: optionalEnv("CLOUDINARY_FOLDER", "astrix-media"),
  },
} as const;

export function publicBaseUrl(): string {
  const configured = process.env.PUBLIC_BASE_URL?.trim() ?? "";
  if (configured !== "") return parseBrowserOrigin("PUBLIC_BASE_URL", configured);
  // Fall back to the local listening port; set PUBLIC_BASE_URL to the
  // deployed API origin when serving from a different host/port.
  return `http://localhost:${env.port}`;
}

export function sessionCookieSecure(): boolean {
  return env.isProduction && env.clientUrl.startsWith("https://");
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);
}
