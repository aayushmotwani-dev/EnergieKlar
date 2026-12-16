// Run from the repository root after building and integrating Unity WebGL.
import { chromium, firefox, webkit, devices, expect } from "@playwright/test";
import { preview } from "vite";
import { existsSync } from "node:fs";

if (!existsSync("dist/Room/host.html"))
  throw new Error("Run node scripts/integrate.mjs first.");
const engine = process.env.EK_ENGINE || "chromium";
if (!["chromium", "firefox", "webkit"].includes(engine))
  throw Error("Unknown EK_ENGINE");
const profile = process.env.EK_DEVICE;
if (profile && !["Pixel 5", "iPhone 13"].includes(profile))
  throw Error("Unknown EK_DEVICE");
if (profile && devices[profile].defaultBrowserType !== engine)
  throw Error("Device and browser do not match");
const host = await preview({ preview: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  browser = await { chromium, firefox, webkit }[engine].launch(
    engine === "chromium"
      ? {
          channel: process.env.EK_BROWSER || "chrome",
          args: [
            "--disable-background-networking",
            "--disable-sync",
            "--disable-component-update",
            "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
          ],
        }
      : {},
  );
  for (const width of profile
    ? [devices[profile].viewport.width]
    : [1440, 390, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: 1000 },
      ...(profile ? devices[profile] : {}),
      locale: "de-DE",
    });
    await page.route("**/*", (route) =>
      route.request().url().startsWith(host.resolvedUrls.local[0])
        ? route.continue()
        : route.abort(),
    );
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      // Firefox warns about the exception format in Unity's compiled WASM.
      if (
        m.type() === "error" ||
        (m.type() !== "warning" && /Exception|shader error/i.test(m.text()))
      )
        errors.push(m.text().slice(0, 400));
    });
    try {
      await page.goto(host.resolvedUrls.local[0]);
      await page.getByRole("navigation").getByText("Energie-Labor").click();
      await page.getByRole("button", { name: "Unity WebGL" }).click();
      await expect(page.locator(".ekRoom small")).toContainText("Unity WebGL", {
        timeout: 50000,
      });
      const room = page.frameLocator(".roomView iframe").locator("canvas");
      await room.scrollIntoViewIfNeeded();
      const bounds = await room.boundingBox();
      if (!bounds) throw new Error("Missing Unity canvas");
      const label = page.locator(".roomControls strong");
      for (const [name, x, y] of [
        ["Waschmaschine", 0.37, 0.54],
        ["Fernseher", 0.63, 0.43],
        ["Beleuchtung", 0.79, 0.42],
        ["Wäschetrockner", 0.25, 0.515],
      ]) {
        const position = { x: bounds.width * x, y: bounds.height * y };
        if (profile) await room.tap({ position });
        else await room.click({ position, delay: 120 });
        // A start logo would leave the first click unanswered for two seconds.
        await expect(label).toHaveText(name, { timeout: 1500 });
      }
      // Verify that the player renders changes while keyboard focus stays outside its iframe.
      await page.mouse.move(0, 0);
      await page.locator(".roomControls input").focus();
      await expect(page.getByRole("tooltip")).toBeHidden();
      const capture = async () => {
        await page
          .locator(".roomView")
          .evaluate((el) =>
            el.scrollIntoView({ block: "center", behavior: "instant" }),
          );
        return room.screenshot({ scale: "css" });
      };
      const before = await capture();
      const isOriginal = async () => (await capture()).equals(before);
      const buttons = page.locator(".devices");
      await buttons.getByText("Fernseher").click();
      await expect.poll(isOriginal).toBe(false);
      await buttons.getByText("Wäschetrockner").click();
      await page.mouse.move(0, 0);
      await page.locator(".roomControls input").focus();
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
      expect(await player.evaluate((canvas) => canvas.isConnected)).toBe(true);
      await page.locator(".themeSwitch").click();
      await page.getByRole("button", { name: "Deutsch", exact: true }).click();
      await expect(room).toHaveAttribute("aria-label", "Wohnung");
      await page.getByLabel("Trockengänge verringern").click();
      if (!profile) {
        await room.hover();
        const top = await page.evaluate(() => scrollY);
        await page.mouse.wheel(0, 200);
        await expect
          .poll(() => page.evaluate(() => scrollY), {
            message: "The wheel scrolls the page over Unity",
          })
          .toBeGreaterThan(top);
        await room.focus();
        // Firefox stops once on the frame document.
        for (let i = 0; i < 2; i++) await page.keyboard.press("Tab");
        await expect(page.locator("iframe")).not.toBeFocused();
      }
      await page.getByText("In Prognose übernehmen").click();
      await expect(page.locator(".heroSum")).toContainText("92,44");
      expect(errors).toEqual([]);
      console.log(
        "PASS",
        engine,
        profile || "desktop",
        width,
        "Unity WebGL, German/English, both themes, four selections, camera and dryer forecast",
      );
    } catch (e) {
      await page
        .locator(".ekRoom")
        .screenshot({
          path: "test-results/unity-" + width + ".png",
          timeout: 3000,
        })
        .catch(() => {});
      throw e;
    } finally {
      await page.close();
    }
  }
} finally {
  await browser?.close();
  await host.close();
}
