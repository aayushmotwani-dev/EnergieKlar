// Run from the repository root after building and integrating Unity WebGL.
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { existsSync } from "node:fs";

if (!existsSync("dist/Room/host.html"))
  throw new Error("Run node scripts/integrate.mjs first.");
const host = await preview({ preview: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.EK_BROWSER || "chrome",
    args: ["--disable-background-networking", "--disable-sync", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"],
  });
  for (const width of [1440, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 }, locale: "de-DE" });
    await page.route("**/*", route => route.request().url().startsWith(host.resolvedUrls.local[0])
      ? route.continue() : route.abort());
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => {
      if (m.type() === "error" || /Exception|shader error/i.test(m.text()))
        errors.push(m.text().slice(0, 400));
    });
    try {
      await page.goto(host.resolvedUrls.local[0] + "?unity=1");
      await page.getByRole("navigation").getByText("Energie-Labor").click();
      await page.getByText("Gerät in 3D auswählen").click();
      await expect(page.locator(".ekRoom small")).toContainText("Unity WebGL", { timeout: 50000 });
      const room = page.frameLocator(".roomView iframe").locator("canvas");
      await room.scrollIntoViewIfNeeded();
      const bounds = await room.boundingBox();
      if (!bounds) throw new Error("Missing Unity canvas");
      const label = page.locator(".roomControls strong");
      for (const [name, x, y] of [
        ["Waschmaschine", 0.37, 0.54],
        ["Fernseher", 0.63, 0.43],
        ["Beleuchtung", 0.824, 0.42],
        ["Wäschetrockner", 0.25, 0.515],
      ]) {
        await room.click({ position: { x: bounds.width * x, y: bounds.height * y }, delay: 120 });
        await expect(label).toHaveText(name);
      }
      // Verify that the player renders changes while keyboard focus stays outside its iframe.
      const before = await room.screenshot();
      const isOriginal = async () => (await room.screenshot()).equals(before);
      const buttons = page.locator(".devices");
      await buttons.getByText("Fernseher").click();
      await expect.poll(isOriginal).toBe(false);
      await buttons.getByText("Wäschetrockner").click();
      await expect.poll(isOriginal).toBe(true);
      const slider = page.getByLabel("Blickwinkel");
      await slider.press("End");
      await expect(slider).toHaveValue("33");
      await expect.poll(isOriginal).toBe(false);
      await expect(slider).toBeFocused();
      await page.getByRole("button", { name: "English", exact: true }).click();
      await expect(room).toHaveAttribute("aria-label", "Apartment");
      await expect(label).toHaveText("Dryer");
      await expect(page.getByLabel("Viewing angle")).toHaveValue("33");
      const player = await room.elementHandle();
      await page.locator(".themeSwitch").click();
      await expect(label).toHaveText("Dryer");
      await expect(page.getByLabel("Viewing angle")).toHaveValue("33");
      expect(await player.evaluate(canvas => canvas.isConnected)).toBe(true);
      await page.locator(".themeSwitch").click();
      await page.getByRole("button", { name: "Deutsch", exact: true }).click();
      await expect(room).toHaveAttribute("aria-label", "Wohnung");
      await page.getByLabel("Trockengänge verringern").click();
      await page.getByText("In Prognose übernehmen").click();
      await expect(page.locator(".heroSum")).toContainText("92,44");
      expect(errors).toEqual([]);
      console.log("PASS", width, "Unity WebGL, German/English, both themes, four selections, camera and dryer forecast");
    } catch (e) {
      await page.locator(".ekRoom").screenshot({ path: "test-results/unity-" + width + ".png", timeout: 3000 }).catch(() => {});
      throw e;
    } finally { await page.close(); }
  }
} finally {
  await browser?.close();
  await host.close();
}
