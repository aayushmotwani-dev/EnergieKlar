import { test, expect, type Page } from "./offline";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const url = pathToFileURL(resolve("dist/EnergieKlar.html")).href;
const theme = (page: Page) => page.locator(".themeSwitch");
const nav = (page: Page, name: string) =>
  page.getByRole("navigation").getByText(name, { exact: true }).click();
const check = async (page: Page, value: string) => {
  await expect(page.locator("html")).toHaveAttribute("data-theme", value);
  await expect(page.locator("html")).toHaveCSS("color-scheme", value);
};
test.beforeEach(({ page }) => {
  page.on("pageerror", (e) => {
    throw e;
  });
});

test("device appearance, explicit choice and reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(url);
  await check(page, "dark");
  await expect(theme(page)).toHaveAccessibleName("Hellen Modus aktivieren");
  await page.emulateMedia({ colorScheme: "light" });
  await check(page, "light");
  await theme(page).press("Enter");
  await check(page, "dark");
  await page.reload();
  await check(page, "dark");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await expect(theme(page)).toHaveAccessibleName("Switch to light mode");
  await nav(page, "Payments");
  await page.locator("#euro").fill("85.50");
  await theme(page).click();
  await check(page, "light");
  await expect(page.locator("#euro")).toHaveValue("85.50");
  await expect(page.locator(".outcome")).toContainText("€42.00");
  await page.emulateMedia({ colorScheme: "dark" });
  await check(page, "light");
});
test("no storage, reduced motion and legible light printout", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("blocked");
      },
    }),
  );
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto(url);
  await theme(page).click();
  await check(page, "dark");
  await nav(page, "Rechnung");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  await expect(page.locator("header")).toBeHidden();
  await expect(page.locator("dl")).toContainText("36,00");
  await expect(page.locator("dl")).toBeVisible();
  await page.emulateMedia({ media: "screen" });
  await check(page, "dark");
});
test("all five screens fit in dark mode across phone, tablet and desktop breakpoints", async ({
  page,
}) => {
  test.setTimeout(160000);
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto(url);
  await check(page, "dark");
  for (const width of [
    320, 360, 375, 390, 412, 521, 620, 768, 831, 910, 911, 971, 1041, 1121,
    1181, 1221, 1271, 1440,
  ]) {
    await page.setViewportSize({ width, height: 960 });
    for (const [i, name] of [
      "Übersicht",
      "Rechnung",
      "Abschlag",
      "Zählerstand",
      "Energie-Labor",
    ].entries()) {
      await nav(page, name);
      const bounds = await page.evaluate(() => {
        const top = document.querySelector(".top")!;
        const logo = document.querySelector(".logo")!.getBoundingClientRect();
        const utilities = document
          .querySelector(".utilities")!
          .getBoundingClientRect();
        return [
          document.documentElement.scrollWidth - innerWidth,
          top.scrollWidth - top.clientWidth,
          Math.abs(logo.y - utilities.y),
        ];
      });
      expect(bounds[0], name + " viewport " + width).toBeLessThanOrEqual(1);
      expect(bounds[1], name + " header " + width).toBeLessThanOrEqual(1);
      expect(bounds[2], name + " wrapping " + width).toBeLessThanOrEqual(10);
      if ([320, 390, 1440].includes(width))
        await page.screenshot({
          path: test.info().outputPath("dark-" + width + "-" + i + ".png"),
          fullPage: true,
          animations: "disabled",
        });
    }
  }
});
test("touch, orientation changes and appearance preserve appliance choices", async ({
  browser,
}) => {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    colorScheme: "dark",
  });
  try {
    await page.route(/^https?:/, (route) => route.abort());
    await page.goto(url);
    await page.getByRole("button", { name: "English", exact: true }).tap();
    await nav(page, "Energy Lab");
    await page.locator(".devices").getByText("Washing machine").tap();
    await page.getByLabel("Viewing angle").press("End");
    await theme(page).tap();
    await page.setViewportSize({ width: 844, height: 390 });
    await check(page, "light");
    await expect(page.locator(".roomControls strong")).toHaveText(
      "Washing machine",
    );
    await expect(page.getByLabel("Viewing angle")).toHaveValue("33");
    await expect(page.locator(".roomView canvas")).toBeVisible();
  } finally {
    await page.close();
  }
});
