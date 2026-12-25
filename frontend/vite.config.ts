import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig(({ mode }) => {
  const loaded = loadEnv(mode, process.cwd(), "");
  const backendUrl = process.env.BACKEND_URL ?? loaded.BACKEND_URL ?? `http://localhost:${process.env.PORT ?? "5000"}`;

  return {
    plugins: [react()],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
    server: {
      port: 5173,
      /* Dev requests to /api/* are proxied to the backend so the browser stays
         same-origin. BACKEND_URL is a server-side target (not a browser URL):
         `vercel dev` injects it from the frontend -> backend service binding;
         locally set it in frontend/.env or the shell when the backend runs on
         another host/port, e.g. http://localhost:5001. Do not set it manually
         on Vercel. */
      proxy: {
        "/api": backendUrl,
      },
    },
  };
});
