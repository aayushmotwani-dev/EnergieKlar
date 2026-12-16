// Run from the repository root after npm run build and EnergyBuild.Build.
import {
  cpSync,
  existsSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { markUnity } from "./unity-marker.mjs";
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
  productVersion: "0.3.1",
};
const loader = byExt(".loader.js");
cpSync(source, "dist/Room/Build", { recursive: true });
const host = `<!doctype html><html lang="de"><meta charset="utf-8"><title>EnergieKlar · Wohnung</title>
<style>body{margin:0;background:#e1f4e9}canvas{display:block;width:100vw;height:100vh;touch-action:manipulation}</style>
<canvas id="view" tabindex="0" aria-label="Wohnung"></canvas>
<script>
// Unity would block scrolling and the Tab key. The player needs only the mouse,
// and browsers turn a tap into mouse events.
for(const type of ["wheel","keydown","keypress","keyup","touchstart","touchmove","touchend","touchcancel"])
 window.addEventListener(type,event=>event.stopImmediatePropagation(),{capture:true,passive:true})
</script>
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
 const d=event.detail
 if(d?.version===1&&d.type==="appliance:selected"&&allowed.includes(d.id))emit({version:1,type:d.type,id:d.id})
})
let interactive=false,pointing=false
function hover(id){
 canvas.style.cursor=id?"pointer":"default"
 emit({version:1,type:"appliance:hovered",id})
}
window.addEventListener("energie:hover",event=>{
 const d=event.detail
 if(d?.version!==1||d.type!=="appliance:hovered"||!(d.id===null||allowed.includes(d.id)))return
 interactive=true
 if(pointing||d.id===null)hover(d.id)
})
async function run(){
 const unity=await createUnityInstance(canvas,{
   ...${JSON.stringify(config)},
   errorHandler:fallback,
   showBanner:(message,type)=>type==="error"?fallback(message):console.warn(message)
 })
 if(failed)return
 function pointer(on){
   if(on===pointing)return
   pointing=on
   if(!on)hover(null)
   if(interactive)unity.SendMessage("EnergyRoom","SetPointer",on?"on":"off")
 }
 for(const type of ["pointermove","pointerdown"])canvas.addEventListener(type,e=>pointer(e.pointerType==="mouse"||e.pointerType==="pen"),true)
 for(const type of ["pointerleave","pointercancel"])canvas.addEventListener(type,()=>pointer(false))
 window.addEventListener("blur",()=>pointer(false))
 if(interactive)unity.SendMessage("EnergyRoom","SetPointer","off")
 window.addEventListener("message",e=>{
  if(e.source!==parent||e.origin!==location.origin||e.data?.type!=="ek:state")return
  const {id,angle,lang,keyboard,theme,version}=e.data
 if(version!==1||!allowed.includes(id)||!(keyboard===null||allowed.includes(keyboard))||
 !Number.isInteger(angle)||angle<3||angle>33||!["light","dark"].includes(theme)||!["de","en"].includes(lang))return
 document.body.style.backgroundColor=theme==="dark"?"#1b3c39":"#e1f4e9"
 if(interactive){
 unity.SendMessage("EnergyRoom","SetKeyboard",keyboard||"")
 unity.SendMessage("EnergyRoom","SetTheme",theme)
 }
  document.documentElement.lang=lang
   const label=lang==="en"?"Apartment":"Wohnung"
   document.title="EnergieKlar · "+label
   canvas.setAttribute("aria-label",label)
  unity.SendMessage("EnergyRoom","SelectDevice",id)
  unity.SendMessage("EnergyRoom","SetAngle",String(angle))
 })
 emit({type:"ek:ready"})
}
run().catch(fallback)
</script></html>`;
writeFileSync("dist/Room/host.html", host);
writeFileSync(
  "dist/index.html",
  markUnity(readFileSync("dist/index.html", "utf8")),
);
