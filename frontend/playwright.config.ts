import { defineConfig, devices } from "@playwright/test";

const PORT = 4173;
const isCI = Boolean(process.env.CI);

/**
 * The tests run against the production build, which is what visitors get, and the real API. The API needs
 * the database, and is not started again if `make dev` is already running.
 */
export default defineConfig({
  testDir: "e2e",
  forbidOnly: isCI,
  reporter: isCI ? "github" : "list",
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [
    { name: "chromium", use: devices["Desktop Chrome"] },
    { name: "firefox", use: devices["Desktop Firefox"] },
    // Only the test without an account, because WebKit does not accept secure cookies without HTTPS.
    { name: "webkit", use: devices["Desktop Safari"], testMatch: "playBeat.spec.ts" },
  ],
  webServer: [
    {
      command: "uv run alembic upgrade head && uv run uvicorn app.main:app --port 8000",
      cwd: "../backend",
      url: "http://localhost:8000/api/health",
      reuseExistingServer: !isCI,
    },
    {
      command: `pnpm run build && pnpm exec vite preview --port ${PORT} --strictPort`,
      port: PORT,
      reuseExistingServer: !isCI,
    },
  ],
});
