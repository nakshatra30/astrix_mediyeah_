import { rename } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packageDir = path.join(root, "node_modules", "sanitize-html");
const entry = path.join(packageDir, "index.js");
const bundled = path.join(packageDir, "index.bundle.cjs");

await build({
  entryPoints: [entry],
  bundle: true,
  minify: true,
  platform: "node",
  format: "cjs",
  target: "node20",
  outfile: bundled,
  logLevel: "warning",
});

await rename(bundled, entry);
