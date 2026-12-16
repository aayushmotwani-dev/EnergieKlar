import { test, expect } from "./offline";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
for (const width of [1440, 390, 320])
  test("3D appliance selection " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto(pathToFileURL(resolve("dist/EnergieKlar.html")).href);
    await page.getByRole("navigation").getByText("Energie-Labor").click();
    const canvas = page.locator(".roomView canvas");
    await expect(canvas).toBeVisible();
    await page.waitForFunction(() => {
      const c = document.querySelector("canvas");
      return (
        c &&
        c.width > 12 &&
        c.getContext("2d")?.getImageData(c.width / 2, c.height / 2, 1, 1)
          .data[3]
      );
    });
    await page
      .locator(".ekRoom")
      .screenshot({ path:test.info().outputPath("room-" + width + ".png") });
    if (width === 1440)
      await page.screenshot({
        path: test.info().outputPath("apartment.png"),
        fullPage: true,
      });
    const size = await canvas.boundingBox();
    if (!size) throw Error("No 3D view");
    for (const [name, x, y] of [
      ["Waschmaschine", 0.37, 0.54],
      ["Fernseher", 0.63, 0.43],
      ["Beleuchtung", 0.812, 0.414],
      ["Wäschetrockner", 0.25, 0.515],
    ] as const) {
      await canvas.click({
        position: { x: size.width * x, y: size.height * y },
      });
      await expect(page.locator(".roomControls strong")).toHaveText(name, {
        timeout: 5000,
      });
    }
    await page.getByLabel("Blickwinkel").press("End");
    await page.getByLabel("Trockengänge verringern").click();
    await page.getByText("In Prognose übernehmen").click();
    await expect(page.locator(".heroSum")).toContainText("92,44");
    expect(errors).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });

for (const width of [320, 390, 768, 1024, 1440])
  test("overview opens the chosen appliance at " + width, async ({ page }) => {
    if (width === 320)
      await page.addInitScript(() =>
        Object.defineProperty(window, "IntersectionObserver", {
          value: undefined,
        }),
      );
    await page.setViewportSize({ width, height: 800 });
    await page.goto(pathToFileURL(resolve("dist/EnergieKlar.html")).href);
    const c = page.locator(".apartment canvas");
    await c.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        c.evaluate(
          (el: HTMLCanvasElement) =>
            el.getContext("2d")?.getImageData(el.width / 2, el.height / 2, 1, 1)
              .data[3],
        ),
      )
      .toBe(255);
    const box = await c.boundingBox();
    if (!box) throw Error("Apartment missing");
    await c.click({ position: { x: box.width * 0.63, y: box.height * 0.43 } });
    await expect(page.locator(".devices [aria-pressed=true]")).toHaveText(
      "Fernseher",
    );
    await expect(page.locator(".roomHint")).toHaveCount(0);
  });
test("first-use hint and fallback controls", async ({ page }) => {
  await page.goto(pathToFileURL(resolve("dist/EnergieKlar.html")).href);
  await page.locator(".apartment button").click();
  await expect(page.locator(".roomHint")).toBeVisible();
  await page.locator(".devices button").nth(1).press("Enter");
  await expect(page.locator(".roomHint")).toHaveCount(0);
});

test("hover reuses the rendered room and touch clears pointer feedback", async ({
  page,
}) => {
  await page.goto(pathToFileURL(resolve("dist/EnergieKlar.html")).href);
  await page.locator(".apartment button").click();
  const canvas = page.locator(".roomView canvas");
  await canvas.scrollIntoViewIfNeeded();
  await expect
    .poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.width))
    .toBeGreaterThan(12);
  const box = await canvas.boundingBox();
  if (!box) throw Error("No canvas");
  const point = { x: box.width * 0.37, y: box.height * 0.54 };
  const tip = page.getByRole("tooltip");
  await canvas.hover({ position: point });
  await expect(tip).toContainText("Waschmaschine · 2,6 kWh / Woche");
  await expect(canvas).toHaveCSS("cursor", "pointer");
  await page
    .getByRole("button", { name: "English", exact: true })
    .press("Enter");
  await expect(tip).toContainText("Washing machine · 2.6 kWh / week");
  await canvas.dispatchEvent("pointerdown", { pointerType: "touch" });
  await expect(tip).toBeHidden();
  await canvas.hover({ position: { x: 16, y: 16 } });
  await expect(canvas).toHaveCSS("cursor", "default");
  await canvas.hover({ position: point });
  await page.mouse.move(0, 0);
  await expect(tip).toBeHidden();
  const image = () =>
    canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL());
  const before = await image();
  await page.locator(".devices button").nth(1).press("Tab");
  await expect.poll(async () => (await image()) !== before).toBe(true);
  await expect(page.locator(".devices [aria-pressed=true]")).toHaveText(
    "Dryer",
  );
});
