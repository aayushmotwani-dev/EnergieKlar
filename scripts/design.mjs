// Produce vector hand-off files from the app's rendered components.
import { chromium } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const browser = await chromium.launch({
  channel: process.env.EK_BROWSER || "chrome",
});
mkdirSync("design", { recursive: true });
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
for (const width of [1440, 390]) {
  const page = await browser.newPage({
    viewport: { width, height: width > 400 ? 960 : 844 },
    reducedMotion: "reduce",
  });
  await page.goto(pathToFileURL(resolve("dist/EnergieKlar.html")).href);
  const names = [
    "Uebersicht",
    "Rechnung",
    "Abschlag",
    "Zaehler",
    "Labor",
    "Vergleich",
    "Ausgleich",
  ];
  for (let i = 0; i < names.length; i++) {
    const nav = page.locator("nav button");
    if (i < 5) await nav.nth(i).click();
    if (i === 5) await page.getByLabel("Trockengänge verringern").click();
    if (i === 6) {
      await nav.nth(2).click();
      await page.getByText(/96,00.*übernehmen/).click();
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    const { layers, height } = await page.evaluate(() => {
      let layers = [];
      const rect = (e) => {
        let b = e.getBoundingClientRect();
        return [b.x, b.y, b.width, b.height].map((n) => Number(n.toFixed(2)));
      };
      const paint = (x, y, w, h, fill, r = 0) => {
        layers.push({ x, y, w, h, r, fill });
      };
      const solid = (c) => c !== "rgba(0, 0, 0, 0)" && c !== "transparent";
      function walk(e) {
        if (e.nodeType === 3) {
          if (!e.textContent.trim()) return;
          const st = getComputedStyle(e.parentElement),
            range = document.createRange(),
            lines = [];
          for (let i = 0; i < e.length; i++) {
            range.setStart(e, i);
            range.setEnd(e, i + 1);
            const b = range.getBoundingClientRect();
            if (!b.width) continue;
            if (!lines.length || Math.abs(lines.at(-1).top - b.y) > 2)
              lines.push({
                x: b.x,
                top: b.y,
                y: b.y + b.height * 0.5 + parseFloat(st.fontSize) * 0.35,
                text: "",
                size: st.fontSize,
                color: st.color,
                weight: st.fontWeight,
                letter: st.letterSpacing,
              });
            lines.at(-1).text += e.textContent[i];
          }
          layers.push(...lines);
          return;
        }
        if (
          e.nodeType !== 1 ||
          e.matches("script,.skip,dialog,details:not([open]) p")
        )
          return;
        const s = getComputedStyle(e),
          [x, y, w, h] = rect(e);
        if (s.display === "none" || s.visibility === "hidden" || !w || !h)
          return;
        if (e.tagName.toLowerCase() === "svg") {
          let art = e.cloneNode(true);
          for (const a of ["width", "height", "class", "aria-hidden", "xmlns"])
            art.removeAttribute(a);
          art.setAttribute("stroke-width", s.strokeWidth.replace("px", ""));
          layers.push({
            x,
            y,
            w,
            h,
            svg: art.outerHTML.replaceAll("currentColor", s.color),
            scene: e.classList.contains("scene"),
          });
          return;
        }
        const r = Math.min(
          w / 2,
          h / 2,
          parseFloat(s.borderTopLeftRadius) || 0,
        );
        if (e.matches(".hero")) paint(x, y, w, h, "url(#sky)", r);
        else if (e.matches(".pred i,.hatch"))
          paint(x, y, w, h, "url(#stripes)", 3);
        else if (solid(s.backgroundColor))
          paint(x, y, w, h, s.backgroundColor, r);
        if (
          parseFloat(s.borderTopWidth) > 0 &&
          s.borderTopStyle !== "none" &&
          s.borderTopColor !== s.backgroundColor
        ) {
          if (parseFloat(s.borderRightWidth))
            layers.push({
              x,
              y,
              w,
              h,
              r,
              fill: "none",
              stroke: s.borderTopColor,
            });
          else paint(x, y, w, 1, s.borderTopColor);
        }
        if (parseFloat(s.borderBottomWidth) && !parseFloat(s.borderLeftWidth))
          paint(x, y + h - 1, w, 1, s.borderBottomColor);
        if (e.hasAttribute("aria-current"))
          paint(x, y + h - 2, w, 3, "#00825d");
        if (e.matches("input[type=range]")) {
          let length = ((w - 23) * Number(e.value)) / Number(e.max) + 11;
          paint(x, y, w, 8, "#d7e3de", 4);
          paint(x, y, length, 8, "#087456", 4);
          paint(x + length - 11, y - 7, 22, 22, "#087456", 11);
          paint(x + length - 5, y - 1, 10, 10, "white", 5);
        } else if (e.matches("input"))
          layers.push({
            text: e.value || e.placeholder,
            x: x + 14,
            y: y + h / 2 + 6,
            size: "17px",
            color: "#385e50",
            weight: 400,
          });
        for (const child of e.childNodes) walk(child);
      }
      walk(document.body);
      return { layers, height: document.documentElement.scrollHeight };
    });
    let out =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      width +
      '" height="' +
      height +
      '" viewBox="0 0 ' +
      width +
      " " +
      height +
      '"><defs><linearGradient id="sky"><stop stop-color="#ddf5e6"/><stop offset="1" stop-color="#c9eeeb"/></linearGradient><pattern id="stripes" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#d9eae1"/><rect width="2" height="6" fill="#abd7c3"/></pattern></defs><rect width="100%" height="100%" fill="#f5f7f6"/>';
    for (let l of layers) {
      let { x, y, w, h, r, fill, text, stroke, svg } = l;
      if (svg) {
        let content = svg.replace(
          "<svg ",
          '<svg x="' +
            x +
            '" y="' +
            y +
            '" width="' +
            w +
            '" height="' +
            h +
            '" ',
        );
        if (l.scene) {
          const a = layers.find((n) => n.fill === "url(#sky)");
          content =
            '<clipPath id="hero"><rect x="' +
            a.x +
            '" y="' +
            a.y +
            '" width="' +
            a.w +
            '" height="' +
            a.h +
            '" rx="' +
            a.r +
            '"/></clipPath><g clip-path="url(#hero)">' +
            content +
            "</g>";
        }
        out += content;
      } else if (text !== undefined)
        out +=
          '<text x="' +
          x +
          '" y="' +
          y +
          '" fill="' +
          l.color +
          '" font-family="Segoe UI, sans-serif" font-weight="' +
          (Number(l.weight) > 520 ? 600 : 400) +
          '" font-size="' +
          l.size +
          '" letter-spacing="' +
          (l.letter || "normal") +
          '">' +
          escape(text) +
          "</text>";
      else
        out +=
          '<rect x="' +
          x +
          '" y="' +
          y +
          '" width="' +
          w +
          '" height="' +
          h +
          '" rx="' +
          r +
          '" fill="' +
          fill +
          '" ' +
          (stroke ? 'stroke="' + stroke + '"' : "") +
          "/>";
    }
    out =
      out.replace(
        /fill="rgba\((\d+), (\d+), (\d+), ([.0-9]+)\)"/g,
        'fill="rgb($1,$2,$3)" fill-opacity="$4"',
      ) + "</svg>";
    writeFileSync(
      "design/" + width + "-" + (i + 1) + "-" + names[i] + ".svg",
      out,
    );
    if (i > 4)
      await page.screenshot({
        path: "test-results/view-" + width + "-" + i + ".png",
        fullPage: true,
      });
  }
  await page.close();
}
await browser.close();
