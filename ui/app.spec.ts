import { test, expect } from "./offline";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const url = pathToFileURL(resolve("dist/EnergieKlar.html")).href;
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (err) => {
    throw err;
  });
  await page.goto(url);
  await expect(
    page.getByRole("heading", { name: "Stromübersicht" }),
  ).toBeVisible();
});
for (const width of [1440, 1024, 840, 768, 390, 320]) {
  test("screen " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width > 900 ? 960 : 844 });
    for (const [i, n] of [
      "Übersicht",
      "Rechnung",
      "Abschlag",
      "Zählerstand",
      "Energie-Labor",
    ].entries()) {
      await page.getByRole("navigation").getByText(n, { exact: true }).click();
      await expect(page.locator("h1")).toBeVisible();
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width);
      if (width === 1440 || width === 390 || i === 0)
        await page.screenshot({
          path: test.info().outputPath("view-" + width + "-" + i + ".png"),
          fullPage: true,
        });
    }
  });
}
test("payment changes the amount due and leaves annual cost unchanged", async ({
  page,
}) => {
  await page.getByText("Abschlag prüfen").click();
  await page.getByRole("button", { name: /96,00.*übernehmen/ }).click();
  await expect(page.getByRole("status").first()).toContainText("Ausgeglichen");
  await page.getByLabel("Betrag in Euro").fill("120,00");
  await expect(page.locator(".outcome")).toContainText("Guthaben");
  await expect(page.locator(".outcome")).toContainText("96,00");
  await page.getByLabel("Betrag in Euro").fill("-1");
  await expect(page.getByRole("alert")).toBeVisible();
  await page.getByLabel("Betrag in Euro").fill("85,50");
  await page.getByText("Zur Übersicht").click();
  await expect(page.locator(".annual")).toContainText("944,00");
  await expect(page.locator(".heroSum")).toContainText("42,00");
});
test("monthly payments stop at €1,000 and keep the last valid forecast", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.getByText("Abschlag prüfen").click();
  const field = page.locator("#euro"),
    outcome = page.locator(".outcome"),
    alert = page.getByRole("alert");
  await field.fill("0");
  await expect(outcome).toContainText("384,00");
  await field.fill("1000");
  await expect(alert).toHaveCount(0);
  await expect(outcome).toContainText("3.616,00");
  await field.fill("1000,01");
  await expect(alert).toContainText("höchstens 1.000 €");
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(outcome).toContainText("3.616,00");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await expect(alert).toContainText("no more than €1,000");
  await field.fill("1000");
  await page.getByText("Back to overview").click();
  await expect(page.locator(".heroSum")).toHaveText("€3,616.00");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
test("the suggested payment stays within the limit for extreme usage", async ({
  page,
}) => {
  await page.getByText("Zählerstand korrigieren").click();
  await page.locator("#reading").fill("99999999");
  await page.getByRole("checkbox").check();
  await page.getByText("Prognose aktualisieren").click();
  await page.getByRole("navigation").getByText("Abschlag").click();
  await expect(page.getByText(/Die Demo erlaubt höchstens/)).toBeVisible();
  await page.getByRole("button", { name: /1.000,00.*übernehmen/ }).click();
  await expect(page.locator("#euro")).toHaveValue("1000,00");
  await expect(page.getByRole("alert")).toHaveCount(0);
});
test("chart labels fit beside the bars for every scale", async ({ page }) => {
  const fits = () =>
    page.evaluate(() => {
      const card = document.querySelector(".chart")!.getBoundingClientRect();
      const plot = document.querySelector(".plot")!.getBoundingClientRect();
      return Array.from(document.querySelectorAll(".gridline span")).every(
        (s) => {
          const r = s.getBoundingClientRect();
          return r.left > card.left && r.right < plot.left;
        },
      );
    });
  expect(await fits()).toBe(true);
  for (const reading of ["18000", "30000", "99999999"]) {
    await page.getByRole("navigation").getByText("Zählerstand").click();
    await page.locator("#reading").fill(reading);
    const confirm = page.getByRole("checkbox");
    if (await confirm.count()) await confirm.check();
    await page.getByText("Prognose aktualisieren").click();
    await page.getByRole("navigation").getByText("Übersicht").click();
    for (const width of [320, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await fits(), reading + " at " + width).toBe(true);
    }
  }
});
test("meter correction, warning, reset", async ({ page }) => {
  await page.getByText("Zählerstand korrigieren").click();
  const field = page.locator("#reading"),
    submit = page.getByText("Prognose aktualisieren");
  await field.fill("12.100");
  await submit.click();
  await expect(page.getByRole("alert")).toContainText("Ziffern");
  await field.fill("12000");
  await submit.click();
  await expect(page.getByRole("alert")).toContainText("Juli");
  await field.fill("20001");
  await submit.click();
  await expect(page.getByRole("checkbox")).toBeVisible();
  await expect(page.getByRole("alert")).toContainText("hoch");
  await field.fill("014100");
  await submit.click();
  await page.getByText("Zur Übersicht").click();
  await expect(page.locator(".annual")).toContainText("970,86");
  await expect(page.locator(".heroSum")).toContainText("130,86");
  await page.getByText("Demo zurücksetzen").click();
  await page.getByText("Ausgangswerte wiederherstellen").click();
  await expect(page.locator(".heroSum")).toContainText("104,00");
});
test("lab applies only the 17-week delta once", async ({ page }) => {
  await page.getByRole("navigation").getByText("Energie-Labor").click();
  await page.getByLabel("Trockengänge verringern").click();
  await expect(page.locator(".outcome")).toContainText("11,56");
  await expect(page.locator("dl").first()).toHaveText(
    /Bisher: Nachzahlung104,00\s€Ersparnis bis Jahresende−\s11,56\s€Neu: Nachzahlung92,44\s€/,
  );
  await expect(page.locator("dl").last()).toContainText("35,36");
  // With a credit, the same saving is added instead.
  await page.getByRole("navigation").getByText("Abschlag").click();
  await page.locator("#euro").fill("120");
  await page.getByRole("navigation").getByText("Energie-Labor").click();
  await page.getByLabel("Trockengänge verringern").click();
  await expect(page.locator("dl").first()).toHaveText(
    /Bisher: Guthaben96,00\s€Ersparnis bis Jahresende\+\s11,56\s€Neu: Guthaben107,56\s€/,
  );
  await page.getByRole("navigation").getByText("Abschlag").click();
  await page.locator("#euro").fill("70");
  await page.getByRole("navigation").getByText("Energie-Labor").click();
  await page.getByLabel("Trockengänge verringern").click();
  await page.getByText("In Prognose übernehmen").click();
  await expect(page.locator(".heroSum")).toContainText("92,44");
  await page.getByRole("navigation").getByText("Energie-Labor").click();
  await page.getByText("In Prognose übernehmen").click();
  await expect(page.locator(".annual")).toContainText("932,44");
  await page.reload();
  await expect(page.locator(".annual")).toContainText("944,00");
});
test("monthly consumption, accessible data table and details", async ({
  page,
}) => {
  await page.getByRole("button", { name: /Januar 240/ }).click();
  await expect(page.locator(".chartInfo")).toContainText("240 kWh");
  await page.getByRole("button", { name: "€", exact: true }).click();
  await expect(page.locator(".chartInfo")).toContainText("81,60");
  await page.getByText("Tabelle").click();
  await expect(page.locator("tbody tr")).toHaveCount(12);
  await page.getByRole("button", { name: "Berechnung anzeigen" }).click();
  await expect(page.getByRole("dialog")).toContainText("2.400");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
});
test("keyboard, help and accessible controls", async ({ page }) => {
  await page.getByLabel("Hilfe zur Demo").click();
  await page.getByText("Zum Energie-Labor").click();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await page.getByRole("slider", { name: "Trockengänge" }).press("ArrowLeft");
  await expect(page.locator(".outcome")).toContainText("11,56");
  await page.getByText("Änderungen verwerfen").click();
  await page.getByText("Abschlag prüfen").click();
  await page.getByRole("slider").press("ArrowRight");
  await expect(page.locator(".outcome")).toContainText("100,00");
});
test("high reading only after confirmation", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.getByText("Zählerstand korrigieren").click();
  await page.locator("#reading").fill("99999999");
  await page.getByRole("checkbox").check();
  await page.getByText("Prognose aktualisieren").click();
  await page.getByText("Zur Übersicht").click();
  await expect(page.locator(".annual")).toContainText("€");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
test("invoice, keyboard glossary and network isolation", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (req) => {
    if (/^https?:/.test(req.url())) requests.push(req.url());
  });
  await page.reload();
  await page.getByText("Rechnung ansehen").click();
  await expect(page.locator("dl")).toContainText("36,00");
  const summary = page.locator("summary").first();
  await summary.focus();
  await expect(summary).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText(/Jede verbrauchte/)).toBeVisible();
  expect(requests).toEqual([]);
});
test("moderation guide keeps anonymous notes through export and reimport", async ({
  page,
}) => {
  await page.goto(
    pathToFileURL(resolve("research/Studienleitfaden.html")).href,
  );
  await expect(page.locator("article")).toHaveCount(0);
  await page.locator("#consent").check();
  await expect(page.locator("article")).toHaveCount(5);
  await page.locator("article textarea").first().fill("Lokaler Funktionstest");
  await page.locator("article select").first().selectOption({ index: 1 });
  await page.locator("#pid").selectOption("1");
  await page.locator("#consent").check();
  await expect(page.locator("article").nth(1)).toContainText("Geräte");
  const exported = page.waitForEvent("download");
  await page.locator("#save").click();
  const download = await exported;
  await page.reload();
  await page.locator("#load").setInputFiles(await download.path());
  await expect(page.locator("article textarea").first()).toHaveValue(
    "Lokaler Funktionstest",
  );
  await expect(page.locator("#stats")).toContainText("2 von 6");
  // A file edited by hand must not bring back notes without consent.
  const notes = JSON.parse(readFileSync(await download.path(), "utf8"));
  notes.people[0].consent = false;
  page.on("dialog", (d) => d.accept());
  await page.locator("#load").setInputFiles({
    name: "edited.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(notes)),
  });
  await expect(page.locator("#stats")).toContainText("1 von 6");
  await page.locator("#consent").check();
  await expect(page.locator("article textarea").first()).toHaveValue("");
});

test("the payment slider follows the mouse after a large typed amount", async ({
  page,
}) => {
  await page.getByText("Abschlag prüfen").click();
  await page.locator("#euro").fill("500");
  const slider = page.getByRole("slider");
  const box = (await slider.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width - 12, y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++)
    await page.mouse.move(box.x + box.width * (1 - i / 50) - 12, y);
  await page.mouse.up();
  const euros = Number(await slider.inputValue()) / 100;
  expect(euros).toBeGreaterThan(380);
  expect(euros).toBeLessThan(420);
});
test("typing cents never shows an error on the way", async ({ page }) => {
  await page.getByText("Abschlag prüfen").click();
  const field = page.locator("#euro");
  await field.fill("");
  for (const key of "85,50") {
    await field.pressSequentially(key);
    await expect(page.getByRole("alert")).toHaveCount(0);
  }
  await expect(field).toHaveValue("85,50");
  await field.fill("96,00 €");
  await expect(page.locator(".outcome")).toContainText("Ausgeglichen");
});
test("the browser history moves between screens and keeps the values", async ({
  page,
}) => {
  const title = page.getByRole("heading", { level: 1 });
  await page.getByText("Abschlag prüfen").click();
  await page.getByText(/96,00.*übernehmen/).click();
  await page.getByRole("navigation").getByText("Zählerstand").click();
  await page.getByLabel("Hilfe zur Demo").click();
  await page.goBack();
  await expect(title).toHaveText("Abschlag planen");
  await expect(title).toBeFocused();
  await expect(page.locator("dialog")).toBeHidden();
  await expect(page.locator(".outcome")).toContainText("0,00");
  await page.goBack();
  await expect(title).toHaveText("Stromübersicht");
  await page.goForward();
  await expect(title).toHaveText("Abschlag planen");
  await page.getByText("Zum Inhalt").focus();
  await page.keyboard.press("Enter");
  await expect(title).toHaveText("Abschlag planen");
  await page.reload();
  await expect(title).toHaveText("Stromübersicht");
  await page.getByRole("navigation").getByText("Rechnung").click();
  await page.reload();
  await expect(title).toHaveText("Jahresrechnung 2025");
  // Go back in the moment after the first render, as a quick Back after a reload can.
  await page.addInitScript(() =>
    new MutationObserver((_, observer) => {
      if (!document.querySelector("#root h1[tabindex]")) return;
      observer.disconnect();
      history.replaceState(null, "", "#abschlag");
      dispatchEvent(new PopStateEvent("popstate"));
    }).observe(document, { childList: true, subtree: true }),
  );
  await page.reload();
  await expect(title).toHaveText("Abschlag planen");
});
test("the minus button keeps the keyboard focus at zero", async ({ page }) => {
  await page.getByRole("navigation").getByText("Energie-Labor").click();
  const less = page.getByLabel("Trockengänge verringern");
  await less.focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press("Enter");
  await expect(page.locator(".control strong")).toHaveText("0 Trockengänge");
  await expect(less).toBeFocused();
  await expect(less).toBeDisabled();
});
test("page translators leave the bilingual app alone", async ({ page }) => {
  await expect(page.locator("html")).toHaveAttribute("translate", "no");
  await expect(page.locator("meta[name=google]")).toHaveAttribute(
    "content",
    "notranslate",
  );
});
