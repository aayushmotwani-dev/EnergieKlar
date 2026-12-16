import { test, expect, type Page } from "./offline";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const url = pathToFileURL(resolve("dist/EnergieKlar.html")).href;
const language = (page: Page, name: "Deutsch" | "English") =>
  page.getByRole("button", { name, exact: true }).click();
const nav = (page: Page, name: string) =>
  page.getByRole("navigation").getByText(name, { exact: true }).click();
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (error) => {
    throw error;
  });
  await page.goto(url);
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  await expect(page.getByRole("button", { name: "Deutsch" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("language changes keep the selected month, view and open billing terms", async ({
  page,
}) => {
  await page.getByRole("button", { name: /Oktober/ }).click();
  await language(page, "English");
  await expect(page.locator(".chartInfo")).toContainText("October 2026");
  await expect(page.locator(".heroSum")).toHaveText("€104.00");
  await page.getByText("Table", { exact: true }).click();
  await language(page, "Deutsch");
  await expect(page.locator("table")).toContainText("März");
  await language(page, "English");
  await expect(page.locator("table")).toContainText("March");
  await page.getByLabel("Show calculation").click();
  await expect(page.getByRole("dialog")).toContainText("Annual usage");
  await page.getByLabel("Close", { exact: true }).click();
  await nav(page, "Bill");
  await page.locator("summary").first().click();
  await language(page, "Deutsch");
  await expect(page.locator("details[open]")).toContainText("Arbeitspreis");
  await language(page, "English");
  await expect(page.locator("details[open]")).toContainText("Unit rate");
  await expect(page.locator("dl")).toContainText("€36.00");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page).toHaveTitle(/Electricity forecast 2026/);
  // Opening the link again always starts in German.
  const fresh = await page.context().newPage();
  await fresh.goto(url);
  await expect(fresh.locator("html")).toHaveAttribute("lang", "de");
  await fresh.close();
  await page.getByLabel("Demo help").click();
  await page.getByRole("dialog").getByText("Open Energy Lab").click();
  await expect(page.locator("h1")).toHaveText("Energy Lab");
});

test("payment, validation, meter drafts and forecast survive both directions", async ({
  page,
}) => {
  await nav(page, "Abschlag");
  await page.locator("#euro").fill("85,50");
  await language(page, "English");
  await expect(page.locator("#euro")).toHaveValue("85.50");
  await expect(page.locator(".outcome")).toContainText("€42.00");
  await page.locator("#euro").fill("-1");
  await expect(page.getByRole("alert")).toContainText("valid amount");
  await language(page, "Deutsch");
  await expect(page.locator("#euro")).toHaveValue("-1");
  await expect(page.getByRole("alert")).toContainText("gültigen Betrag");
  await page.locator("#euro").fill("70");
  await nav(page, "Zählerstand");
  const input = page.locator("#reading");
  await input.fill("12000");
  await page.getByText("Prognose aktualisieren").click();
  await language(page, "English");
  await expect(input).toHaveValue("12000");
  await expect(page.locator("#problem")).toContainText("July");
  await input.fill("20001");
  await page.getByText("Update forecast").click();
  await expect(page.locator("#problem")).toContainText("unusually high");
  await input.fill("014100");
  await page.getByText("Update forecast").click();
  await page.getByText("Back to overview").click();
  await expect(page.locator(".heroSum")).toHaveText("€130.86");
  await language(page, "Deutsch");
  await expect(page.locator(".heroSum")).toContainText("130,86");
  await language(page, "English");
  await page.getByText("Reset demo").click();
  await page.getByText("Restore original values").click();
  await expect(page.locator(".heroSum")).toHaveText("€104.00");
});

test("the selected appliance, draft, angle and totals stay in sync", async ({
  page,
}) => {
  await nav(page, "Energie-Labor");
  const result = page.locator(".outcome");
  await page.getByLabel("Trockengänge erhöhen").click();
  await expect(result).toContainText("Mehrkosten");
  await expect(result).toHaveClass("outcome cost");
  await page.getByLabel("Trockengänge verringern").click();
  await expect(result).toHaveClass("outcome ");
  await page.getByLabel("Trockengänge verringern").click();
  await expect(result).toContainText("Ersparnis");
  await expect(result).toHaveClass("outcome saving");
  await page.getByLabel("Blickwinkel").press("End");
  await page.locator(".devices").getByText("Waschmaschine").click();
  await language(page, "English");
  await expect(page.locator(".roomControls strong")).toHaveText(
    "Washing machine",
  );
  await expect(page.getByLabel("Viewing angle")).toHaveValue("33");
  await expect(page.locator(".outcome")).toContainText("€11.56");
  await page.locator(".devices").getByText("Dryer").click();
  await expect(page.getByRole("slider", { name: "Drying cycles" })).toHaveValue(
    "2",
  );
  await page.getByText("Apply to forecast").click();
  await expect(page.locator(".heroSum")).toHaveText("€92.44");
  await language(page, "Deutsch");
  await expect(page.locator(".heroSum")).toContainText("92,44");
});

test("switch still works when storage is disabled", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "sessionStorage", {
      get() {
        throw new Error("disabled");
      },
    }),
  );
  await page.reload();
  await language(page, "English");
  await expect(page.locator("h1")).toHaveText("Electricity overview");
});

for (const width of [1440, 1120, 1024, 971, 840, 768, 390, 320])
  test("English screens fit at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width > 900 ? 960 : 844 });
    await language(page, "English");
    for (const [index, name] of [
      "Overview",
      "Bill",
      "Payments",
      "Meter",
      "Energy Lab",
    ].entries()) {
      await nav(page, name);
      await expect(page.locator("main")).not.toContainText(
        /Übersicht|Zählerstand|Rechnung|Strom|Abschlag|Energie-Labor|Wäsche|Trockengänge|Jahreskosten|Prognose|Blickwinkel|Ersparnis|Monat|kWh im Jahr|Nachzahlung/,
      );
      const sizes = await page.evaluate(() => ({
        page: document.documentElement.scrollWidth,
        top: document.querySelector(".top")!.scrollWidth,
        available: document.querySelector(".top")!.clientWidth,
      }));
      expect(sizes.page).toBeLessThanOrEqual(width);
      expect(sizes.top).toBeLessThanOrEqual(sizes.available + 1);
      if (width === 1440 || width === 390 || width === 320)
        await page.screenshot({
          path: test.info().outputPath("en-" + width + "-" + index + ".png"),
          fullPage: true,
          animations: "disabled",
        });
    }
  });
