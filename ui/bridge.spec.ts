import { test, expect, unityPage } from "./offline";
import { resolve, join } from "node:path";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

// Exercise the production host and .jslib. Only the Unity loader and WASM are simulated.
test("generated host relays selections and rejects unrelated messages", async ({
  page,
}, info) => {
  const tmp = info.outputPath("host");
  const build = join(tmp, "Unity/Build/Room/Build");
  mkdirSync(build, { recursive: true });
  mkdirSync(join(tmp, "dist"), { recursive: true });
  writeFileSync(
    join(tmp, "dist/index.html"),
    '<!doctype html><html lang="de">',
  );
  for (const suffix of ["data", "framework.js", "wasm"])
    writeFileSync(join(build, "Room." + suffix), "");
  const plugin = readFileSync(
    resolve("Unity/Assets/Plugins/WebGL/Energy.jslib"),
    "utf8",
  );
  writeFileSync(
    join(build, "Room.loader.js"),
    `
 const LibraryManager={library:{}},mergeInto=Object.assign,UTF8ToString=x=>x;
 ${plugin}
 async function createUnityInstance(canvas,config){
   if(config.codeUrl!=="./Build/Room.wasm")throw Error("Wrong WASM file")
   canvas.addEventListener("click",()=>LibraryManager.library.EKChoose("washer"))
   LibraryManager.library.EKHover("")
   canvas.addEventListener("pointermove",()=>LibraryManager.library.EKHover("tv"))
   let device=""
   return {SendMessage(name,method,value){
     if(name!=="EnergyRoom")throw Error("Wrong scene object")
     if(method==="SelectDevice")device=value
     else if(method==="SetAngle")document.body.dataset.state=device+"-"+value
     else if(["SetTheme","SetKeyboard","SetPointer"].includes(method)) document.body.setAttribute("data-"+method.toLowerCase(),value)
     else throw Error("Unexpected message")
   }}
 }`,
  );
  execFileSync(process.execPath, [resolve("scripts/integrate.mjs")], {
    cwd: tmp,
  });
  await page.route("http://localhost:43991/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/") return route.fulfill(unityPage());
    if (!["/Room/host.html", "/Room/Build/Room.loader.js"].includes(path))
      return route.abort();
    return route.fulfill({
      path: join(tmp, "dist", path),
      contentType: path.endsWith(".js")
        ? "application/javascript"
        : "text/html",
    });
  });
  await page.goto("http://localhost:43991/");
  await page.getByRole("navigation").getByText("Energie-Labor").click();
  await page.getByRole("button", { name: "Unity WebGL" }).click();
  await expect(page.locator("iframe")).toBeVisible();
  const room = page.frameLocator("iframe");
  await expect(room.locator("body")).toHaveAttribute("data-state", "dryer-19");
  await expect(room.locator("body")).toHaveAttribute("data-settheme", "light");
  await room.locator("canvas").hover();
  await expect(page.getByRole("tooltip")).toContainText("Fernseher");
  await page.mouse.move(1, 1);
  await expect(page.getByRole("tooltip")).toBeHidden();
  await page.evaluate(() =>
    window.postMessage(
      { version: 1, type: "appliance:hovered", id: "washer" },
      location.origin,
    ),
  );
  await room
    .locator("body")
    .evaluate(() =>
      parent.postMessage(
        { version: 1, type: "appliance:hovered", id: "invalid" },
        location.origin,
      ),
    );
  await page.locator(".themeSwitch").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(room.locator("body")).toHaveAttribute("data-settheme", "dark");
  await expect(page.getByRole("tooltip")).toBeHidden();
  await page.locator(".devices button").nth(2).hover();
  await expect(room.locator("body")).toHaveAttribute("data-setkeyboard", "tv");
  await page.getByLabel("Trockengänge verringern").click();
  await page.evaluate(() =>
    window.postMessage(
      { version: 1, type: "appliance:selected", id: "light" },
      location.origin,
    ),
  );
  await room
    .locator("body")
    .evaluate(() =>
      parent.postMessage(
        { version: 2, type: "appliance:selected", id: "tv" },
        location.origin,
      ),
    );
  await page.getByLabel("Blickwinkel").press("Home");
  await expect(room.locator("body")).toHaveAttribute("data-state", "dryer-3");
  await room.locator("canvas").click();
  await expect(page.locator(".roomControls strong")).toHaveText(
    "Waschmaschine",
  );
  // Firefox keeps key presses in the iframe until the slider is really clicked.
  await page.getByLabel("Blickwinkel").click();
  await page.getByLabel("Blickwinkel").press("End");
  await expect(room.locator("body")).toHaveAttribute("data-state", "washer-33");
  await room.locator("canvas").dispatchEvent("webglcontextlost");
  await expect(page.locator("iframe")).toHaveCount(0);
  await expect(page.locator(".roomControls strong")).toHaveText(
    "Waschmaschine",
  );
  await expect(page.getByLabel("Blickwinkel")).toHaveValue("33");
  await page.getByText("In Prognose übernehmen").click();
  await expect(page.locator(".heroSum")).toContainText("92,44");
});
