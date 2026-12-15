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
const canvas=document.getElementById("view")
let failed=false
function fallback(reason){
 if(!failed){
   failed=true
   console.warn("Unity player unavailable",reason)
   emit({type:"ek:error"})
 }
 return true
}
canvas.addEventListener("webglcontextlost",()=>fallback("Graphics context lost"))
// This frame contains only the player. Preserve the parent app on engine failures.
window.addEventListener("error",event=>{fallback(event.message)})
window.addEventListener("unhandledrejection",event=>{
 fallback(event.reason)
 event.preventDefault()
})
window.addEventListener("energie:selection",event=>{
 if(allowed.includes(event.detail?.id))emit(event.detail)
})
async function run(){
 const unity=await createUnityInstance(canvas,{
   ...${JSON.stringify(config)},
   errorHandler:fallback,
   showBanner:(message,type)=>type==="error"?fallback(message):console.warn(message)
 })
 if(failed)return
 window.addEventListener("message",e=>{
  if(e.source!==parent||e.origin!==location.origin||e.data?.type!=="ek:state")return
  const {id,angle,lang}=e.data
  if(lang==="de"||lang==="en"){
   document.documentElement.lang=lang
   const label=lang==="en"?"Apartment":"Wohnung"
   document.title="EnergieKlar · "+label
   canvas.setAttribute("aria-label",label)
  }
  if(allowed.includes(id))unity.SendMessage("EnergyRoom","SelectDevice",id)
  if(Number.isInteger(angle)&&angle>=3&&angle<=33)unity.SendMessage("EnergyRoom","SetAngle",String(angle))
 })
 emit({type:"ek:ready"})
}
run().catch(fallback)
</script></html>`;
writeFileSync("dist/Room/host.html", host);
