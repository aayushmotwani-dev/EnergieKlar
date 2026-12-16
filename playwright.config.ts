import { defineConfig, devices } from "@playwright/test";
const chromium = {
  browserName: "chromium" as const,
  channel: process.env.EK_BROWSER || undefined,
  launchOptions: {
    args: [
      "--disable-background-networking",
      "--disable-sync",
      "--disable-component-update",
      "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
    ],
  },
};
export default defineConfig({
  testDir: "./ui",
  workers: 3,
  timeout: 45000,
  use: {
    headless: true,
    offline: true,
    serviceWorkers: "block",
    locale: "de-DE",
    colorScheme: "light",
    viewport: { width: 1440, height: 1000 },
  },
  projects: [
    { name: "chromium", use: chromium },
    { name: "firefox", use: { browserName: "firefox", offline: false } },
    { name: "webkit", use: { browserName: "webkit", offline: false } },
    {
      name: "iphone",
      use: { ...devices["iPhone 13"], browserName: "webkit", offline: false },
    },
    { name: "android", use: { ...devices["Pixel 5"], ...chromium } },
  ],
});
