import { test, expect } from "@playwright/test";
for (const failure of ["error", "timeout"])
  test("local controls survive WebGL " + failure, async ({ page }) => {
    await page.clock.install();
    await page.route("http://localhost:43992/**", (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === "/")
        return route.fulfill({
          path: "dist/EnergieKlar.html",
          contentType: "text/html",
        });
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
    await page.getByText("Gerät in 3D auswählen").click();
    if (failure === "timeout") {
      await expect(page.getByText(/Unity lädt/)).toBeVisible();
      await page.clock.fastForward(46000);
    }
    await expect(page.getByText(/Unity nicht verfügbar/)).toBeVisible();
    await expect(page.locator("iframe")).toHaveCount(0);
    await page.getByLabel("Trockengänge verringern").click();
    await page.getByText("Wohnung ausblenden").click();
    await page.getByText("Gerät in 3D auswählen").click();
    await page.getByText("In Prognose übernehmen").click();
    await expect(page.locator(".heroSum")).toContainText("92,44");
  });
