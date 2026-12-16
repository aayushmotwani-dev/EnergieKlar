import { test, expect, unityPage } from "./offline";
for (const failure of ["error", "timeout"])
  test("local controls survive WebGL " + failure, async ({ page }) => {
    await page.clock.install();
    await page.route("http://localhost:43992/**", (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === "/") return route.fulfill(unityPage());
      return route.fulfill({
        contentType: "text/html",
        body:
          failure === "error"
            ? '<script>parent.postMessage({type:"ek:error"},location.origin)</script>'
            : "<p>Loading</p>",
      });
    });
    await page.goto("http://localhost:43992/?unity=1");
    await page.getByRole("navigation").getByText("Energie-Labor").click();
    if (failure === "timeout") {
      await expect(page.getByText(/Unity lädt/)).toBeVisible();
      // Slow connections get three minutes before the player is given up.
      await page.clock.fastForward(170000);
      await expect(page.getByText(/Unity lädt/)).toBeVisible();
      await page.clock.fastForward(11000);
    }
    await expect(page.getByText(/Unity nicht verfügbar/)).toBeVisible();
    await expect(page.locator("iframe")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Lokale 3D-Ansicht" }),
    ).toHaveAttribute("aria-pressed", "true");
    await page.getByLabel("Trockengänge verringern").click();
    await page.getByText("In Prognose übernehmen").click();
    await expect(page.locator(".heroSum")).toContainText("92,44");
  });

test("low memory devices keep the portable apartment without loading Unity", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "deviceMemory", { value: 2 }),
  );
  const requests: string[] = [];
  await page.route("http://localhost:43994/**", (route) => {
    requests.push(new URL(route.request().url()).pathname);
    if (requests.at(-1) !== "/") return route.abort();
    return route.fulfill(unityPage());
  });
  await page.goto("http://localhost:43994/?unity=1");
  await page.locator("nav button").nth(4).click();
  await expect(page.locator(".roomView canvas")).toBeVisible();
  await expect(page.locator(".ekRoom small")).toContainText(
    "Lokale 3D-Ansicht",
  );
  await expect(page.locator("iframe")).toHaveCount(0);
  await expect(page.locator(".roomEngine")).toHaveCount(0);
  expect(requests.some((p) => p.startsWith("/Room/"))).toBe(false);
});
