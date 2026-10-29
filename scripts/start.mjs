import { cpSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectDirectory = fileURLToPath(new URL("../", import.meta.url));
const bundleDirectory = join(projectDirectory, ".next", "standalone");
const serverPath = join(bundleDirectory, "server.js");

if (!existsSync(serverPath)) {
  console.error(
    "Production output is missing. Run npm run build before npm run start.",
  );
  process.exit(1);
}

// Next.js deliberately omits static assets from standalone output. Copy them on every
// start so this command is repeatable after builds on both Windows and Unix.
for (const relativePath of ["public", ".next/static"]) {
  const source = join(projectDirectory, relativePath);
  if (existsSync(source))
    cpSync(source, join(bundleDirectory, relativePath), { recursive: true });
}

// Run in this process so supervisors and terminal signals reach Next.js directly.
process.env.HOSTNAME = process.env.GRINDBOARD_HOST || "0.0.0.0";
await import(pathToFileURL(serverPath).href);
