// Run from the repository root after npm run build and EnergyBuild.Build.
import { cpSync, existsSync, readdirSync, writeFileSync } from "node:fs";
const source = "Unity/Build/Room/Build";
if (!existsSync("dist/index.html") || !existsSync(source))
  throw Error("Build the app and Unity WebGL player first.");
const files = readdirSync(source);
const byExt = (ext) => {
  const found = files.filter(
    (n) => n.endsWith(ext) && /^[a-zA-Z0-9._-]+$/.test(n),
  );
  if (found.length !== 1)
    throw Error("Expected one uncompressed Unity " + ext + " output");
  return "./Build/" + found[0];
};
const config = {
  dataUrl: byExt(".data"),
  frameworkUrl: byExt(".framework.js"),
  codeUrl: byExt(".wasm"),
  productName: "EnergieKlar",
  companyName: "EnergieKlar",
  productVersion: "0.3.0",
};
const loader = byExt(".loader.js");
cpSync(source, "dist/Room/Build", { recursive: true });
const host = `<!doctype html><html lang="de"><meta charset="utf-8"><title>EnergieKlar · Wohnung</title>
<style>body{margin:0;background:#e8f6ef}canvas{display:block;width:100vw;height:100vh}</style>
<canvas id="view" tabindex="0" aria-label="Wohnung"></canvas>
<script src="${loader}"></script>
<script>
const emit=data=>parent.postMessage(data,location.origin)
const allowed=["dryer","washer","tv","light"]
window.addEventListener("energie:selection",event=>{
 if(allowed.includes(event.detail?.id))emit(event.detail)
})
async function run(){
 const unity=await createUnityInstance(document.getElementById("view"),${JSON.stringify(config)})
 window.addEventListener("message",e=>{
  if(e.source!==parent||e.origin!==location.origin||e.data?.type!=="ek:state")return
  const {id,angle}=e.data
  if(allowed.includes(id))unity.SendMessage("EnergyRoom","SelectDevice",id)
  if(Number.isInteger(angle)&&angle>=3&&angle<=33)unity.SendMessage("EnergyRoom","SetAngle",String(angle))
 })
 emit({type:"ek:ready"})
}
run().catch(()=>emit({type:"ek:error"}))
</script></html>`;
writeFileSync("dist/Room/host.html", host);
