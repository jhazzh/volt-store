import fs from "node:fs";
import { randomUUID } from "node:crypto";

const envFile = fs.existsSync(".env.local")
  ? fs.readFileSync(".env.local", "utf8")
  : "";

/** Reads local test configuration without ever printing its value. */
export function env(name: string): string {
  const fromFile = envFile.match(new RegExp(`^${name}=(.*)$`, "m"))?.[1];
  const value = process.env[name] ?? fromFile;
  if (!value) throw new Error(`Missing env: ${name}`);
  return value;
}

/** A run-specific suffix prevents cleanup from touching another test run's data. */
export const runId = (process.env.E2E_RUN_ID ?? randomUUID()).replace(/[^a-z0-9-]/gi, "");

export function testEmail(prefix: string): string {
  return `${prefix}-${runId}@example.invalid`;
}

const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

function assertLocal(hostname: string, whose: string): void {
  const local = hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  if (!local && process.env.E2E_ALLOW_REMOTE !== "1") {
    throw new Error(
      `Refusing side-effecting tests: ${whose} targets remote host ${hostname}. ` +
        "Set E2E_ALLOW_REMOTE=1 only for an isolated test project.",
    );
  }
}

/**
 * Tests that use the Supabase admin key, flood endpoints, or create payments
 * must be deliberately enabled. Remote targets require a second acknowledgement.
 *
 * Checks both targets, because they can differ: the test process reads
 * .env.local, while `npm run dev:prod` loads .env.prod.local into the server
 * only. Checking the file alone would call a run "local" while the app it is
 * driving writes to production.
 * @return {Promise<void>} resolves when both targets are safe
 */
export async function assertSafeE2ETarget(): Promise<void> {
  if (process.env.E2E_TEST_MODE !== "1") {
    throw new Error("Refusing side-effecting E2E test. Set E2E_TEST_MODE=1 explicitly.");
  }

  // What this test process writes to directly with the admin key.
  assertLocal(new URL(env("NEXT_PUBLIC_SUPABASE_URL")).hostname, "the test process");

  // What the app under test writes to. Fails closed when it cannot be read —
  // a deployed build 404s this route, and an unknown target is not a safe one.
  const res = await fetch(`${BASE_URL}/api/e2e-target`).catch(() => null);
  if (!res?.ok) {
    throw new Error(
      `Refusing side-effecting tests: cannot confirm which Supabase the server ` +
        `at ${BASE_URL} uses (${res ? `HTTP ${res.status}` : "unreachable"}). ` +
        "This route is dev-only, so a 404 means the target is a production build.",
    );
  }
  const { supabaseHost } = (await res.json()) as { supabaseHost: string };
  assertLocal(supabaseHost, `the server at ${BASE_URL}`);
}
