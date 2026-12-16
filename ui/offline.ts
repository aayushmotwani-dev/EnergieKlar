import { readFileSync } from "node:fs";
import { markUnity } from "../scripts/unity-marker.mjs";
import { test as base, expect, type Page } from "@playwright/test";
export { expect, type Page };
// The offline flag blocks file: pages in Windows WebKit and localhost in Firefox.
// Deny network requests at the context instead.
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.route(/^https?:/, (route) => route.abort());
    await use(context);
  },
});
// The portable page as deployed next to a Unity player.
export const unityPage = () => ({
  body: markUnity(readFileSync("dist/EnergieKlar.html", "utf8")),
  contentType: "text/html",
});
