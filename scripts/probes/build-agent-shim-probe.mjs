#!/usr/bin/env node
// Builds scripts/probes/agent-shim-probe.html: the REAL classlab.ai Python shim
// (client/src/lib/agent/pythonShim.ts CLASSLAB_AI_PY) run in the app's Pyodide
// version against a FAKE bridge. Open the HTML in a browser; the page prints the
// observed behaviour. Re-run this builder after any shim change.
//   node scripts/probes/build-agent-shim-probe.mjs
// What it does NOT exercise: the real worker bridge (worker.ts / session.ts),
// the app console, the request counter, or any model.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";

const shimTs = readFileSync("client/src/lib/agent/pythonShim.ts", "utf8");
const shim = shimTs.match(/CLASSLAB_AI_PY = String\.raw`([\s\S]*?)`;/)[1];
const pyodideTs = readFileSync("client/src/lib/pyodide.ts", "utf8");
const cdn = pyodideTs.match(/const CDN = "([^"]+)"/)[1];
const shimSha = createHash("sha256").update(shim).digest("hex").slice(0, 16);
let rev = "unknown";
try { rev = execSync("git rev-parse --short HEAD").toString().trim(); } catch {}

const html = `<!doctype html><html><head><meta charset="utf-8"><title>agent shim probe</title>
<script src="${cdn}/pyodide.js"></script></head>
<body style="font:13px monospace;white-space:pre-wrap;padding:12px" id="out">running…</body>
<script>
const META = ${JSON.stringify({ pyodide: cdn, shimSha256_16: shimSha, gitRev: rev })};
const out=["META "+JSON.stringify(META)];const log=s=>out.push(s);
let calls=0;let queue=[];
const bridge={ step:async(p)=>{calls++;const s=queue.shift()||{type:"text",text:"recorded reply"};return JSON.stringify(s);},
  registerTool:(n)=>{}, recordToolResult:(j)=>{log("  [bridge] toolResult "+j)}, recordToolRan:(n)=>{log("  [bridge] ran "+n)}, trace:()=>"(trace)"};
async function run(code,label,setup){ calls=0;queue=setup||[];log("\\n=== "+label);
  try{ await window.py.runPythonAsync(code); }catch(e){ log("  EXC: "+String(e.message).trim().split("\\n").slice(-1)[0]); }
  log("  fake-bridge step() calls = "+calls); }
(async()=>{
  const py=await loadPyodide({indexURL:"${cdn}/"});window.py=py;
  py.setStdout({batched:s=>log("  stdout: "+s)});py.setStderr({batched:s=>log("  stderr: "+s)});
  py.globals.set("__classlab_agent_bridge",bridge);
  await py.runPythonAsync(${JSON.stringify(shim)});
  const tool = "from classlab import ai\\n@ai.tool\\ndef get_chapter_notes(chapter):\\n    return 'notes for ' + repr(chapter) + ' type=' + type(chapter).__name__\\ns = await ai.step('q')\\nprint(s)\\nprint(ai.run_tool(s.tool, s.args))";
  await run("from classlab import ai\\nanswer = await ai.ask('q')\\nprint(answer)","P1 awaited ask");
  await run("from classlab import ai\\nanswer = ai.ask('q')\\nprint(answer)\\nimport gc; del answer; gc.collect()","P2 missing await");
  await run("from classlab import ai\\nanswer = await ai.ask('q')","P3 ask() on an error step",[{type:"error",status:503,message:"live AI is off"}]);
  await run("from classlab import ai\\ns = await ai.step('q')\\nprint(s, s.type, s.status)","P4 step() on an error step",[{type:"error",status:503,message:"live AI is off"}]);
  await run(tool,"P5a tool_call, bridge supplies a STRING arg",[{type:"tool_call",tool:"get_chapter_notes",args:{chapter:"4"}}]);
  await run(tool,"P5b tool_call, bridge supplies a NUMBER arg",[{type:"tool_call",tool:"get_chapter_notes",args:{chapter:4}}]);
  await run("from classlab import ai\\ns = await ai.step('q')\\nai.run_tool(s.tool, s.args)","P6 run_tool on a text step");
  await run("from classlab import ai\\ns = await ai.step('q')\\nai.run_tool(s.tool, s.args)","P7 run_tool unknown tool",[{type:"tool_call",tool:"post_quiz",args:{}}]);
  await run("from classlab import ai\\ns = await ai.step('q', tool_result='notes')","P8 follow-up keyword (tool_result=)");
  log("\\n=== J1 JS async function called without await (generic JS; NOT the future M8 bridge)");
  let j=0; const ai={explain:async(q)=>{j++; await new Promise(r=>setTimeout(r,5)); return "why";}};
  const shown=String(ai.explain("q")); log("  rendered = "+shown+" | body ran before its first await: "+j+" time(s)");
  document.getElementById("out").textContent=out.join("\\n");
})();
</script></html>`;
writeFileSync("scripts/probes/agent-shim-probe.html", html);
console.log("wrote scripts/probes/agent-shim-probe.html", { shimSha, rev, cdn });
