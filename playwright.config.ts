import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./ui",
  workers: 1,
  timeout: 20000,
  use: {
    channel: process.env.EK_BROWSER || "chrome",
    headless: true,
    locale: "de-DE",
    viewport: { width: 1440, height: 1000 },
  },
});
