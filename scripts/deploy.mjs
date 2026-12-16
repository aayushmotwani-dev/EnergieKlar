// Collect the public site in site/. Publish it only with --push.
import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { markUnity } from "./unity-marker.mjs";

const list = (dir) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((f) => !f.isDirectory())
    .map((f) => relative(dir, join(f.parentPath, f.name)).replaceAll("\\", "/"))
    .sort();
const player = [
  "Room/host.html",
  ...["data", "framework.js", "loader.js", "wasm"].map(
    (ext) => "Room/Build/Room." + ext,
  ),
];
const allowed = [".nojekyll", "NOTICE.txt", "index.html", ...player].sort();

// Unity has to be rebuilt by hand. Git also updates these times on checkout.
const built = statSync("Unity/Build/Room/Build/Room.wasm").mtimeMs;
const newer = list("Unity/Assets").filter(
  (f) => statSync(join("Unity/Assets", f)).mtimeMs > built,
);
if (newer.length)
  console.warn("Newer than the Unity build, rebuild it if you edited:", newer.join(", "));

rmSync("site", { recursive: true, force: true });
for (const file of ["NOTICE.txt", ...player]) {
  mkdirSync(join("site", dirname(file)), { recursive: true });
  cpSync(join("dist", file), join("site", file));
}
writeFileSync("site/.nojekyll", "");
writeFileSync(
  "site/index.html",
  markUnity(readFileSync("dist/EnergieKlar.html", "utf8")),
);

// Compare with the integrated player too, so an unexpected Unity file cannot go unnoticed.
const files = list("site");
const extra = [
  ...files.filter((f) => !allowed.includes(f)),
  ...list("dist/Room")
    .map((f) => "Room/" + f)
    .filter((f) => !allowed.includes(f)),
];
const missing = allowed.filter((f) => !files.includes(f));
for (const f of files)
  console.log(String(statSync(join("site", f)).size).padStart(10), f);
if (extra.length || missing.length)
  throw Error("Not allowed: " + extra + " | Missing: " + missing);

if (!process.argv.includes("--push"))
  console.log("Ready in site/. Nothing was published.");
else {
  const tree = mkdtempSync(join(tmpdir(), "energieklar-pages-"));
  const git = (...args) => execFileSync("git", args, { stdio: "inherit" });
  const source = execFileSync("git", ["rev-parse", "--short", "HEAD"], {
    encoding: "utf8",
  }).trim();
  try {
    git("fetch", "origin", "gh-pages");
    git("worktree", "add", "--detach", tree, "origin/gh-pages");
    git("-C", tree, "rm", "-rq", ".");
    cpSync("site", tree, { recursive: true });
    git("-C", tree, "-c", "core.autocrlf=false", "add", "-A");
    git("-C", tree, "commit", "-m", "Publish the demo from " + source);
    git("-C", tree, "push", "origin", "HEAD:gh-pages");
  } finally {
    if (existsSync(join(tree, ".git")))
      git("worktree", "remove", "--force", tree);
  }
}
