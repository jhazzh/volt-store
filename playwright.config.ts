import { defineConfig } from "@playwright/test";

// Override to point the suite at an already-running server (e.g. `npm run
// dev:prod`, or a preview deploy). Defaults to the dev server Playwright starts.
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e",
  // Purchase walk needs a live `stripe listen`; run it explicitly, not in CI.
  testIgnore: process.env.INCLUDE_WALK ? [] : ["**/purchase-walk.spec.ts"],
  use: {
    baseURL,
    // Traces can contain authenticated URLs and request data. Keep no browser
    // artifacts by default; enable them temporarily while debugging locally.
    trace: "off",
    video: "off",
    screenshot: "off",
  },
  webServer: {
    command: "npm run dev",
    url: baseURL,
    // Off by default: reusing whatever holds the port silently ran the whole
    // suite against an unrelated service once, and it reported green. With
    // this off Playwright refuses to start when the port is busy. Opt in only
    // when you know what is listening.
    reuseExistingServer: process.env.E2E_REUSE_SERVER === "1",
  },
});
