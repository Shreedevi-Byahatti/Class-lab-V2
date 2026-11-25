import { spawn } from "node:child_process"; import fs from "node:fs";
const OUT="/private/tmp/claude-501/-Users-suneetjagdev-class-lab/8accc9f2-734e-486d-9c3e-2de310b5f870/scratchpad";
const PORT=9490, CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const URL="file://"+OUT+"/coordinate-treasure.html";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const chrome=spawn(CHROME,["--headless=new","--disable-gpu","--force-device-scale-factor=2",`--remote-debugging-port=${PORT}`,"--window-size=1360,860","--no-first-run",`--user-data-dir=${OUT}/cdp-coord`,"about:blank"]);
async function wsu(){for(let i=0;i<50;i++){try{const j=await(await fetch(`http://localhost:${PORT}/json/version`)).json();if(j.webSocketDebuggerUrl)return j.webSocketDebuggerUrl;}catch{}await sleep(150);}throw 0;}
const u=await wsu(); const sock=new WebSocket(u); let id=0; const P=new Map();
const send=(m,p={},s)=>new Promise(r=>{const _id=++id;P.set(_id,r);sock.send(JSON.stringify({id:_id,method:m,params:p,sessionId:s}));});
sock.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.id&&P.has(m.id)){P.get(m.id)(m.result);P.delete(m.id);}});
await new Promise(r=>sock.addEventListener("open",r));
const {targetInfos}=await send("Target.getTargets"); const pg=targetInfos.find(t=>t.type==="page");
const {sessionId}=await send("Target.attachToTarget",{targetId:pg.targetId,flatten:true});
const S=(m,p)=>send(m,p,sessionId); await S("Page.enable"); await S("Runtime.enable");
const errs=[]; sock.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.method==="Runtime.exceptionThrown")errs.push(m.params.exceptionDetails?.exception?.description||m.params.exceptionDetails?.text);});
async function e(x){const r=await S("Runtime.evaluate",{expression:x,returnByValue:true});return r.result&&r.result.value;}
async function shot(n){const {data}=await S("Page.captureScreenshot",{format:"png"});fs.writeFileSync(`${OUT}/${n}.png`,Buffer.from(data,"base64"));console.log("shot",n);}

await S("Page.navigate",{url:URL}); await sleep(1200);
await shot("vt-1-start");
await e("document.querySelector('[data-act=start]').click()"); await sleep(700);
await e("showHover([G.targets[0][0], G.targets[0][1], 0])"); await sleep(300);
await shot("vt-2-round1-helper");
// wrong dig with x/y swapped -> misconception nudge
const miss=await e("(()=>{const t=G.targets[0];let sx=t[1],sy=t[0];if(sx<-12||sx>12||sy<-7||sy>7||(sx===t[0]&&sy===t[1])){sx=t[0]-3;sy=t[1]-2;}showHover(null);tryPlace(sx,sy);return [t,[sx,sy]];})()");
console.log("miss:",JSON.stringify(miss)); await sleep(900);
await shot("vt-3-miss");
// solve all 6
for(let i=0;i<6;i++){ await e("(()=>{const t=G.targets[G.round];tryPlace(t[0],t[1]);})()"); await sleep(1000); }
await sleep(3600);
await shot("vt-4-map");
console.log("phase after solve:", await e("G.phase"), "placed:", await e("G.placed.length"));
// create mode
await e("startCreate()"); await sleep(500);
await e("createPlace(3,2); createPlace(-4,3); createPlace(6,-2); createPlace(-3,-4);"); await sleep(600);
await shot("vt-5-create");
await e("finish()"); await sleep(4200);
await shot("vt-6-create-map");
console.log("errors:", errs.slice(0,8));
sock.close(); chrome.kill(); process.exit(0);
