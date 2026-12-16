import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  appliances,
  maxMonthlyCents,
  project,
  scenario,
  type Uses,
} from "../src/energy";
import { test, expect, type Page } from "./offline";

// Random clicks, keys, text, drags and history steps. Every run has a fixed seed,
// so a failure can be repeated. EK_STEPS and EK_SEED allow longer runs.
const steps = Number(process.env.EK_STEPS || 120);
const first = Number(process.env.EK_SEED || 1);
const url = pathToFileURL(resolve("dist/EnergieKlar.html")).href;
const screens: Record<string, string[]> = {
  uebersicht: ["Stromübersicht", "Electricity overview"],
  rechnung: ["Jahresrechnung 2025", "2025 annual bill"],
  abschlag: ["Abschlag planen", "Plan payments"],
  zaehlerstand: ["Zählerstand korrigieren", "Correct the meter reading"],
  "energie-labor": ["Energie-Labor", "Energy Lab"],
};
const texts = [
  "",
  "0",
  "14100",
  "014100",
  "13999",
  "19999",
  "99999999",
  "999999999999999999999",
  "-5",
  "1e5",
  "85,5",
  "96,00 €",
  "1000",
  "1000,01",
  "1.000,00",
  "0,005",
  "NaN",
  "٣٤",
  "１２",
  "🔌🔌",
  "<b>x</b>",
  " ",
  "٫",
  "a".repeat(3000),
];
const keys = [
  ..."Tab Tab Tab Shift+Tab Enter Space Escape Home End".split(" "),
  ..."ArrowLeft ArrowRight ArrowUp ArrowDown PageUp PageDown".split(" "),
  ..."Backspace Delete Control+a 7 , x".split(" "),
];
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Amounts use "1.234,56 €" in German and "€1,234.56" in English.
const cents = (s: string) => Number(s.replace(/\D/g, ""));

async function problems(page: Page) {
  return page.evaluate((screens) => {
    const found: string[] = [];
    const root = document.getElementById("root") ?? document.body;
    const title = document.querySelector("h1")?.textContent ?? "";
    const english = document.documentElement.lang === "en";
    if (!root.querySelector("h1")) return ["The app is not on the page"];
    const shown = Object.keys(screens).find((k) => screens[k].includes(title));
    if (!shown) found.push("Unknown screen " + title);
    else if (screens[shown][english ? 1 : 0] !== title)
      found.push("Title in the wrong language: " + title);
    const hash = location.hash.slice(1);
    if (hash in screens && hash !== shown)
      found.push(`Address ${hash} shows ${shown}`);
    const bad = root.innerText.match(
      /.*(NaN|undefined|Infinity|\[object|-0[.,]?0*\s?€|€-0).*/,
    );
    if (bad) found.push("Broken text: " + bad[0]);
    const wide = document.documentElement.scrollWidth - innerWidth;
    if (wide > 1) found.push(`Page is ${wide} px too wide`);
    for (const el of root.querySelectorAll<HTMLInputElement>("[type=range]"))
      if (Number(el.max) <= 0 || Number(el.value) > Number(el.max))
        found.push("Slider outside its range");
    const dialog = document.querySelector("dialog")!;
    if (dialog.open && !dialog.querySelector("h2")!.textContent)
      found.push("Empty dialog");
    return found;
  }, screens);
}

// Compares every screen with the real calculation.
async function audit(page: Page) {
  if (await page.locator("dialog").isVisible())
    await page.locator("dialog .iconbtn").click();
  const open = (i: number) => page.locator("nav button").nth(i).click();
  const row = (card: number, i: number) =>
    page.locator("section.card").nth(card).locator("dd").nth(i).innerText();
  const reading = async () => {
    await open(3);
    return cents((await row(0, 1)).replace(/[^\d]/g, ""));
  };
  const uses = {} as Uses;
  const meter = await reading();
  await open(2);
  // The slider moves in whole euros, so read the exact amount above it.
  const monthly = cents(await page.locator(".control strong").innerText());
  // Leave the Lab first, so only applied values are read.
  await open(0);
  await open(4);
  for (const [i, a] of appliances.entries()) {
    await page.locator(".devices button").nth(i).click();
    uses[a.id] = Number(
      await page.locator(".control input[type=range]").inputValue(),
    );
  }
  expect(monthly).toBeLessThanOrEqual(maxMonthlyCents);
  const plan = project(meter, monthly, uses);
  const balance = Math.abs(plan.balanceCents);
  expect(cents(await row(1, 0)), "Lab: annual cost").toBe(plan.totalCents);
  expect(cents(await row(1, 1)), "Lab: balance").toBe(balance);
  await open(2);
  expect(cents(await row(1, 0)), "Payments: annual cost").toBe(plan.totalCents);
  expect(cents(await row(1, 2)), "Payments: four payments").toBe(monthly * 4);
  expect(cents(await row(1, 3)), "Payments: total").toBe(
    monthly * 4 + scenario.paidCents,
  );
  const outcome = page.locator(".outcome");
  expect(cents(await outcome.locator("strong").innerText())).toBe(balance);
  for (const label of [0, 1]) {
    await page.locator(".languages button").nth(label).click();
    await expect(outcome).toContainText(
      (plan.balanceCents > 0
        ? ["Nachzahlung", "Balance due"]
        : plan.balanceCents < 0
          ? ["Guthaben", "Credit"]
          : ["Ausgeglichen", "Paid in full"])[label],
    );
  }
  await open(0);
  expect(cents(await page.locator(".heroSum").innerText())).toBe(balance);
  expect(cents(await page.locator(".annual").innerText())).toBe(
    plan.totalCents,
  );
}

for (let seed = first; seed < first + 3; seed++)
  test(
    "random use never breaks the app, seed " + seed,
    async ({ page, isMobile }) => {
      test.setTimeout(60000 + steps * 600);
      const next = random(seed);
      const pick = <T>(list: readonly T[]) =>
        list[Math.floor(next() * list.length)];
      const errors: string[] = [];
      const log: string[] = [];
      page.on("pageerror", (e) => errors.push("Exception: " + e.message));
      page.on("console", (m) => {
        if (m.type() === "error" || m.type() === "warning")
          errors.push("Console: " + m.text());
      });
      await page.addInitScript(() => (window.print = () => {}));
      await page.goto(url);
      const actions: Record<string, () => Promise<unknown>> = {
        async button() {
          const all = await page
            .locator("dialog[open] button, main button, header button")
            .all();
          const visible = [];
          const modal = await page.locator("dialog").isVisible();
          for (const b of all)
            if (
              (await b.isVisible()) &&
              (!modal || (await b.evaluate((e) => !!e.closest("dialog"))))
            )
              visible.push(b);
          if (!visible.length) return;
          const b = pick(visible);
          log.push("  " + (await b.innerText()).slice(0, 40));
          // Like a real mouse: press even if the button is inactive or covered.
          const clickCount = pick([1, 1, 1, 2, 3]);
          // The End key may still be scrolling the button out of view.
          await expect(() => b.click({ clickCount, force: true })).toPass({
            timeout: 5000,
          });
        },
        async point() {
          const size = page.viewportSize()!;
          const x = next() * size.width,
            y = next() * size.height;
          log.push(`  ${x | 0},${y | 0}`);
          if (isMobile) await page.touchscreen.tap(x, y);
          else await page.mouse.click(x, y);
        },
        async drag() {
          const size = page.viewportSize()!;
          const slider = page.locator("input[type=range]:visible").first();
          const box = (await slider.count()) && (await slider.boundingBox());
          const y = box ? box.y + box.height / 2 : next() * size.height;
          await page.mouse.move(box ? box.x + next() * box.width : 5, y);
          await page.mouse.down();
          for (let i = 0; i < 4; i++)
            await page.mouse.move(next() * size.width, y + next() * 20);
          await page.mouse.up();
        },
        async key() {
          const key = pick(keys);
          log.push("  " + key);
          await page.keyboard.press(key);
        },
        async type() {
          const field = page.locator("input.field:visible");
          if (
            !(await field.count()) ||
            (await page.locator("dialog").isVisible())
          )
            return;
          const text = pick(texts);
          log.push("  " + JSON.stringify(text.slice(0, 30)));
          await field.fill(text);
          const box = page.locator("form [type=checkbox]");
          if ((await box.count()) && next() < 0.5) await box.check();
          if (next() < 0.7) await field.press("Enter");
        },
        back: () => page.goBack(),
        forward: () => page.goForward(),
        resize: () =>
          page.setViewportSize({
            width: pick([320, 390, 768, 1024, 1440]),
            height: pick([480, 800, 1000]),
          }),
        async look() {
          await page.emulateMedia({
            colorScheme: pick(["light", "dark"]),
            reducedMotion: pick(["reduce", "no-preference"]),
            media: pick(["screen", "screen", "print"]),
          });
        },
        async reload() {
          if (next() < 0.2) await page.reload();
        },
      };
      const weighted = Object.keys(actions).flatMap((name) =>
        Array<string>(
          { button: 8, point: 5, key: 5, type: 5, drag: 3 }[name] ?? 1,
        ).fill(name),
      );
      for (let i = 0; i < steps; i++) {
        const name = pick(weighted);
        log.push(i + " " + name);
        await actions[name]();
        // Retries while a page loads. Going back past the first screen leaves the
        // app, as on any site, and Backspace does the same in WebKit.
        await expect(async () => {
          if (!page.url().startsWith("file:")) await page.goto(url);
          const found = [...errors, ...(await problems(page))];
          expect(found, "After:\n" + log.slice(-14).join("\n")).toEqual([]);
        }).toPass({ timeout: 5000 });
      }
      await page.emulateMedia({ media: "screen" });
      await test.step("audit after " + log.slice(-8).join(" "), () =>
        audit(page),
      );
      expect(errors).toEqual([]);
    },
  );
