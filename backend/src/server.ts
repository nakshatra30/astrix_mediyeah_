import "dotenv/config";
import type { Express } from "express";

const [{ createApp }, { prisma }, { env, publicBaseUrl }] = await Promise.all([
  import("./app.js"),
  import("./config/prisma.js"),
  import("./config/env.js"),
]);

const app: Express = createApp();
const browserBaseUrl = publicBaseUrl();

if (process.env.VERCEL !== "1") {
  const port = env.port;
  const server = app.listen(port, "0.0.0.0", () => {
    console.log(`[astrix-media-api] listening on ${browserBaseUrl} (bound on all interfaces)`);
  });

  function shutdown(signal: string): void {
    console.log(`\n[astrix-media-api] ${signal} received — shutting down gracefully`);
    server.close(() => {
      prisma
        .$disconnect()
        .then(() => process.exit(0))
        .catch(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  }

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

export default app;

