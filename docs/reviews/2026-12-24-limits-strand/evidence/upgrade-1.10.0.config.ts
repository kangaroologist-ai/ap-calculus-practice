// OLD_DIST=<dist of 1.10.0> NEW_DIST=<dist of this version> npx playwright test -c docs/reviews/2026-12-24-limits-strand/evidence/upgrade-1.10.0.config.ts
import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: ".",
  testMatch: "upgrade-1.10.0.spec.ts",
  timeout: 60_000,
  workers: 1,
  outputDir: "../../../../artifacts/upgrade",
  use: { browserName: "chromium", ignoreHTTPSErrors: true, trace: "off", screenshot: "only-on-failure", actionTimeout: 10_000 },
});
