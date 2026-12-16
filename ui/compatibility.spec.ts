import { test, expect, unityPage } from "./offline";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const file = pathToFileURL(resolve("dist/EnergieKlar.html")).href;

test("the saved file explains how to open a blocked preview", async ({
  browser,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  try {
    await page.route(/^https?:/, (route) => route.abort());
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
      return route.fulfill(unityPage());
    return route.fulfill({ contentType: "text/html", body: "<p>Loading</p>" });
  });
  await page.goto("http://localhost:43993/?unity=1");
  await page.getByRole("navigation").getByText("Energie-Labor").click();
  await page.getByLabel("Trockengänge verringern").click();
  await page.getByRole("button", { name: "Lokale 3D-Ansicht" }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
  await expect(page.locator(".ekRoom small")).toContainText(
    "Lokale 3D-Ansicht",
  );
  await page.getByText("In Prognose übernehmen").click();
  await expect(page.locator(".heroSum")).toContainText("92,44");
});

test("pages without a Unity player never offer it", async ({ page }) => {
  const requests: string[] = [];
  await page.route("http://localhost:43995/**", (route) => {
    requests.push(new URL(route.request().url()).pathname);
    return route.fulfill({
      path: "dist/EnergieKlar.html",
      contentType: "text/html",
    });
  });
  await page.goto("http://localhost:43995/?unity=1");
  await page.locator("nav button").nth(4).click();
  await expect(page.locator(".roomView canvas")).toBeVisible();
  await expect(page.locator(".roomEngine")).toHaveCount(0);
  await expect(page.locator("iframe")).toHaveCount(0);
  expect(requests.some((p) => p.startsWith("/Room/"))).toBe(false);
});
