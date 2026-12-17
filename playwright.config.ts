import { defineConfig, devices } from "@playwright/test";

const PORT = 8788;
const SANDBOX_PORT = 8789;

export default defineConfig({
  testDir: "./e2e",
  timeout: 120_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "off" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [{
    // TEST_HOOKS turns on the local-only clock and dice hooks; it is never set in a deployed environment.
    // --persist-to keeps test rooms apart from `pnpm dev` rooms, so a test run never touches a game being played.
    // Each run starts with that folder empty: rooms left by earlier runs wake up again and slow the server until tests fail.
    command: `rm -rf apps/server/.wrangler/e2e-state && pnpm --filter @mte/web build && pnpm --filter @mte/server exec wrangler dev --port ${PORT} --var TEST_HOOKS:1 --persist-to .wrangler/e2e-state`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 180_000,
  }, {
    // The test sandbox is a build of its own (`pnpm sandbox`), on its own port.
    command: `rm -rf apps/server/.wrangler/e2e-sandbox-state && pnpm --filter @mte/web build:sandbox && pnpm --filter @mte/server exec wrangler dev --port ${SANDBOX_PORT} --assets ../web/dist-sandbox --var TEST_HOOKS:1 --persist-to .wrangler/e2e-sandbox-state`,
    url: `http://localhost:${SANDBOX_PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 180_000,
  }],
});
