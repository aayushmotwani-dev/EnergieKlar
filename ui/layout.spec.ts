import { test, expect } from "./offline";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const url = pathToFileURL("dist/EnergieKlar.html").href;
const css = readFileSync("src/style.css", "utf8");
const boundaries = [...css.matchAll(/(?:min|max)-width:\s*(\d+)px(?=\))/g)].map(
  (m) => Number(m[1]),
);
const widths = Array.from(
  new Set([
    320,
    390,
    768,
    1024,
    1440,
    ...boundaries.flatMap((w) => [w - 1, w, w + 1]),
  ]),
).sort((a, b) => a - b);
for (const font of ["Inter", "Arial", "Verdana"])
  test("header sizing with " + font, async ({ page }, info) => {
    test.setTimeout(150000);
    await page.goto(url);
    if (font === "Inter" && process.env.EK_INTER_FILE) {
      const bytes = readFileSync(process.env.EK_INTER_FILE).toString("base64");
      await page.addStyleTag({
        content:
          "@font-face{font-family:Inter;src:url(data:font/ttf;base64," +
          bytes +
          ")}",
      });
    }
    await page.addStyleTag({
      content:
        'html, body, button, input, select {font-family:"' +
        font +
        '",sans-serif!important}',
    });
    await page.evaluate(async (font) => {
      await document.fonts.load('14px "' + font + '"');
      await document.fonts.ready;
    }, font);
    for (const lang of ["Deutsch", "English"]) {
      await page.getByRole("button", { name: lang, exact: true }).click();
      for (const width of widths) {
        await page.setViewportSize({ width, height: 960 });
        const errors = await page.evaluate(() => {
          window.dispatchEvent(new Event("resize"));
          const el = (s: string) => document.querySelector<HTMLElement>(s)!;
          const links = Array.from(document.querySelectorAll("nav button")).map(
            (n) => n.getBoundingClientRect(),
          );
          return {
            body: document.documentElement.scrollWidth - innerWidth,
            header: el(".top").scrollWidth - el(".top").clientWidth,
            nav: el("nav").scrollWidth - el("nav").clientWidth,
            wrapped:
              Math.abs(
                el(".logo").getBoundingClientRect().y -
                  el(".utilities").getBoundingClientRect().y,
              ) > 10,
            overlap: links.some(
              (r, i) =>
                r.width < 1 || (i > 0 && links[i - 1].right > r.left + 1),
            ),
          };
        });
        expect
          .soft(errors.body, lang + " page " + width)
          .toBeLessThanOrEqual(1);
        expect
          .soft(errors.header, lang + " header " + width)
          .toBeLessThanOrEqual(1);
        expect.soft(errors.nav, lang + " nav " + width).toBeLessThanOrEqual(1);
        expect
          .soft(errors.wrapped || errors.overlap, lang + " overlap " + width)
          .toBe(false);
      }
    }
    info.annotations.push({
      type: "coverage",
      description: widths.length + " widths per language, " + font + " stack",
    });
  });
test.describe("tap", () => {
  test.use({ hasTouch: true });
  test("touch picks an appliance without leaving a tooltip", async ({
    page,
  }) => {
    await page.goto(url);
    await page.locator(".apartment button").tap();
    const canvas = page.locator("canvas");
    await expect
      .poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.width))
      .toBeGreaterThan(12);
    const box = await canvas.boundingBox();
    if (!box) throw Error("Missing lab canvas");
    await canvas.tap({
      position: { x: box.width * 0.37, y: box.height * 0.54 },
    });
    await expect(page.locator(".devices [aria-pressed=true]")).toHaveText(
      "Waschmaschine",
    );
    await expect(page.getByRole("tooltip")).toBeHidden();
  });
});
