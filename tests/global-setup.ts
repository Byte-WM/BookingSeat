import { execSync } from "node:child_process";
import type { TestProject } from "vitest/node";

// Before the run: reset the local Supabase database from migrations + seed, then hand the tests its URL and keys.
// Needs Docker running and the local stack started (`npx supabase start`).
export default function setup(project: TestProject) {
  const run = (cmd: string) => execSync(cmd, { stdio: ["ignore", "pipe", "pipe"], encoding: "utf8" });

  let status: Record<string, string>;
  try {
    status = JSON.parse(run("npx supabase status -o json"));
  } catch {
    throw new Error("Local Supabase is not running. Start Docker, then run `npx supabase start`.");
  }

  if (process.env.SKIP_DB_RESET !== "1") run("npx supabase db reset");

  project.provide("supabase", {
    url: status.API_URL,
    publishableKey: status.PUBLISHABLE_KEY,
    secretKey: status.SECRET_KEY,
  });

  // After the run: reset again, so no test film or test user is left in the local site.
  return () => {
    if (process.env.SKIP_DB_RESET !== "1") run("npx supabase db reset");
  };
}

declare module "vitest" {
  export interface ProvidedContext {
    supabase: { url: string; publishableKey: string; secretKey: string };
  }
}
