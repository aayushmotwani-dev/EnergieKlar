import fs from "node:fs";
let html = fs.readFileSync("dist/index.html", "utf8");
html = html
  .replace(
    /<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/,
    (_, path) =>
      "<style>" + fs.readFileSync("dist/" + path, "utf8") + "</style>",
  )
  .replace(
    /<script type="module"[^>]*src="\/([^"]+)"[^>]*><\/script>/,
    (_, path) =>
      '<script type="module">' +
      fs
        .readFileSync("dist/" + path, "utf8")
        .replace(/<\/script/gi, "<\\/script") +
      "</script>",
  );
if (
  /(?:src|href)="\/assets\//.test(html) ||
  !html.includes("<style>") ||
  !html.includes('<script type="module">')
)
  throw Error("Unexpected build format");
const notices = fs.readFileSync("NOTICE.txt", "utf8").replaceAll("--", "–");
html = html.replace("</body>", () => "<!--" + notices + "--></body>");
fs.writeFileSync("dist/NOTICE.txt", notices);
fs.writeFileSync("dist/EnergieKlar.html", html);
