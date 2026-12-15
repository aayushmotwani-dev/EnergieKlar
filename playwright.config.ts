import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./ui",
  workers: 1,
  timeout: 20000,
  use: {
    channel: process.env.EK_BROWSER || "chrome",
    headless: true,
    offline: true,
    launchOptions: {
      args: [
        "--disable-background-networking",
        "--disable-sync",
        "--disable-component-update",
        "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
      ],
    },
    locale: "de-DE",
    viewport: { width: 1440, height: 1000 },
  },
});
