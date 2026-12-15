import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const file = pathToFileURL(resolve("dist/EnergieKlar.html")).href;

test("the saved file explains how to open a blocked preview", async ({
  browser,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  try {
    await page.goto(file);
    await expect(page.getByText("104,00 €")).toBeVisible();
    await expect(page.getByText(/mit JavaScript/)).toBeVisible();
    await page.locator("summary").click();
    await expect(page.getByText(/JavaScript enabled/)).toBeVisible();
  } finally {
    await page.close();
  }
});

test("appliance controls work when canvas creation fails", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: () => null,
    });
  });
  await page.goto(file);
  await page.getByRole("navigation").getByText("Energie-Labor").click();
  await page.getByText("Gerät in 3D auswählen").click();
  await expect(page.getByText(/über die Tasten unten/)).toBeVisible();
  await page.locator(".devices").getByText("Fernseher").click();
  await page.locator(".devices").getByText("Wäschetrockner").click();
  await page.getByLabel("Trockengänge verringern").click();
  await page.getByText("In Prognose übernehmen").click();
  await expect(page.locator(".heroSum")).toContainText("92,44");
});

test("help and reset work without the native dialog API", async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ["showModal", "close"])
      Object.defineProperty(HTMLDialogElement.prototype, name, {
        value: undefined,
      });
  });
  await page.goto(file);
  await page.getByLabel("Hilfe zur Demo").click();
  await page.getByText("Zum Energie-Labor").click();
  await page.getByLabel("Trockengänge verringern").click();
  await page.getByText("In Prognose übernehmen").click();
  await page.getByText("Demo zurücksetzen").click();
  await page.getByText("Ausgangswerte wiederherstellen").click();
  await expect(page.locator(".heroSum")).toContainText("104,00");
});

test("a slow Unity load can be cancelled without losing a draft", async ({
  page,
}) => {
  await page.route("http://localhost:43993/**", (route) => {
    if (new URL(route.request().url()).pathname === "/")
      return route.fulfill({
        path: "dist/EnergieKlar.html",
        contentType: "text/html",
      });
    return route.fulfill({ contentType: "text/html", body: "<p>Loading</p>" });
  });
  await page.goto("http://localhost:43993/?unity=1");
  await page.getByRole("navigation").getByText("Energie-Labor").click();
  await page.getByLabel("Trockengänge verringern").click();
  await page.getByText("Gerät in 3D auswählen").click();
  await page.getByText("Ohne Unity fortfahren").click();
  await expect(page.locator("iframe")).toHaveCount(0);
  await expect(page.getByText(/Lokale 3D-Ansicht/)).toBeVisible();
  await page.getByText("In Prognose übernehmen").click();
  await expect(page.locator(".heroSum")).toContainText("92,44");
});
