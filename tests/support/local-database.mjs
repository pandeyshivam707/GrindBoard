// Test infrastructure ONLY. Fail closed before touching anything non-loopback.
import { execFileSync } from "node:child_process";
export const localStatus = JSON.parse(
  execFileSync(
    process.execPath,
    ["node_modules/supabase/dist/supabase.js", "status", "--output", "json"],
    { stdio: ["ignore", "pipe", "pipe"] },
  ).toString(),
);
const api = new URL(localStatus.API_URL);
if (api.hostname !== "127.0.0.1" || api.port !== "54321")
  throw new Error("Tests require the isolated local Supabase stack.");
export function localSql(sql) {
  return execFileSync(
    "docker",
    [
      "--host=unix:///var/run/docker.sock",
      "exec",
      "-i",
      "supabase_db_grindboard-phase03b",
      "psql",
      "-U",
      "postgres",
      "-d",
      "postgres",
      "-XAt",
      "-v",
      "ON_ERROR_STOP=1",
    ],
    { input: sql, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] },
  ).trim();
}
