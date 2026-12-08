/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  timeout: 180000,
  expect: { timeout: 15000 },
  fullyParallel: false,
  workers: 1,
  reporter: [
    ["list"],
    ["json", { outputFile: "docs/test-results/playwright.json" }],
  ],
  outputDir: "test-results",
  use: {
    baseURL: process.env.BAAKI_TEST_URL || "http://localhost:3000",
    launchOptions: {
      executablePath: "/usr/bin/chromium",
      args: ["--no-sandbox"],
    },
    ignoreHTTPSErrors: true,
    video: "off",
    trace: "retain-on-failure",
  },
});
