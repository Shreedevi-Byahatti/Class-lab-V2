/**
 * webBehaviour — does the child's planner actually WORK? Grading on the web
 * runtime was source-only (validators read the code buffers), and source can
 * lie: on "Make Add work" a program missing 📥 get-what-they-typed passed, and
 * so did one whose only list code came from the 💾 remember helper, while
 * pressing Add in the phone threw every time.
 *
 * So before a Check is graded, the page runs the child's app in a HIDDEN,
 * throwaway sandboxed frame (same sandbox as the phone, never shown, never
 * saved) and does what a person would:
 *   1. presses Add with an EMPTY box (nothing may     → add
 *      happen), then types "ClassLab check" + Add
 *   2. adds a second task, then taps the first       → crossoff
 *   3. closes the app and opens it again, with the   → remember
 *      storage it saved (the preview storage stand-in)
 * The grader ops add_works / crossoff_works / remember_works read the result,
 * the same way preview_ok reads whether the load threw.
 *
 * Browser-only (creates iframes). Nothing here reaches the visible phone or the
 * child's own preview storage.
 */
import { appendBodyScript, assembleDoc, injectStorageSeed, parseStorageSnapshot, PREVIEW_MSG, type WebFile } from "./webPreview";

export type WebBehaviour = { add: boolean; crossoff: boolean; remember: boolean };

export const PROBE_TASK = "ClassLab check";
const PROBE_TIMEOUT_MS = 3000;

/** The probe, run after the child's own script. "act" presses Add and taps
 *  the row; "reopen" only looks for the row the child's code restored. */
function probeScript(mode: "act" | "reopen"): string {
  return `(function(){
  var TAG=${JSON.stringify(PREVIEW_MSG)}, TASK=${JSON.stringify(PROBE_TASK)};
  function send(k,t){ try{ parent.postMessage({__tag:TAG,kind:k,text:String(t)},"*"); }catch(_){} }
  window.addEventListener("load",function(){ setTimeout(function(){
    var r={add:false,crossoff:false,reopened:false};
    try{
      var list=document.getElementById("list");
      if(${JSON.stringify(mode)}==="reopen"){
        // Each saved task back EXACTLY once: two 💾 blocks each restore the
        // list, so it doubles on every reopen (1, 2, 4, 8…).
        var count=function(t){ return list ? Array.prototype.filter.call(list.children,function(li){ return li.textContent===t; }).length : 0; };
        r.reopened=count(TASK)===1 && count(TASK+" 2")===1;
      } else {
        var form=document.getElementById("add-form"), box=document.getElementById("new-item");
        // The box and the Add button must be INSIDE the form: a button outside
        // it does not send the form, so a real press of Add does nothing.
        var btn=document.getElementById("add-btn");
        if(form && box && list && btn && form.contains(box) && form.contains(btn)){
          var send1=function(){ var e; try{ e=new SubmitEvent("submit",{bubbles:true,cancelable:true,submitter:btn}); }catch(_){ e=new Event("submit",{bubbles:true,cancelable:true}); } form.dispatchEvent(e); return window.__classlabSubmit||{}; };
          // First an EMPTY Add: the app must stop the reload AND add nothing.
          // 🙈 above 🚫 returns before the reload is stopped (the page reloads
          // and, before step 12, wipes the list); 🙈 after ➕ adds a blank row.
          var start=list.children.length;
          box.value="";
          var se=send1();
          var emptyOk=!!se.appStopped && !se.errored && list.children.length===start;
          var before=list.children.length;
          box.value=TASK;
          // Fire the send itself rather than requestSubmit(): Firefox sometimes
          // drops a scripted submit in a hidden frame (no event at all, so a
          // correct app failed). A dispatched submit runs exactly the child's
          // listeners, in every browser, and never navigates.
          var ev;
          try{ ev=new SubmitEvent("submit",{bubbles:true,cancelable:true,submitter:form.querySelector("button")}); }
          catch(_){ ev=new Event("submit",{bubbles:true,cancelable:true}); }
          form.dispatchEvent(ev);
          var s=window.__classlabSubmit||{}, li=list.lastElementChild;
          r.add=emptyOk && !!s.appStopped && !s.errored && list.children.length===before+1 && !!li && li.textContent===TASK;
          if(r.add){
            // Add a SECOND task before tapping the first: ☑️ nested inside the
            // Add handler attaches one more click listener per Add, so after
            // two Adds a tap toggles twice and nothing crosses off. One Add
            // would hide that (the real app breaks from the second task on).
            box.value=TASK+" 2";
            var ev2; try{ ev2=new SubmitEvent("submit",{bubbles:true,cancelable:true,submitter:form.querySelector("button")}); }catch(_){ ev2=new Event("submit",{bubbles:true,cancelable:true}); }
            form.dispatchEvent(ev2);
            li=Array.prototype.find.call(list.children,function(x){ return x.textContent===TASK; })||li;
            li.click();
            var cs=getComputedStyle(li), drawn=/line-through/.test(cs.textDecorationLine||cs.textDecoration||"");
            // Firefox can hand back stale computed style in a hidden frame, so
            // also accept a stylesheet rule of the app's own that matches this
            // row and draws the line (the same fact, read from the rules).
            if(!drawn){ try{ Array.prototype.forEach.call(document.styleSheets,function(sh){ Array.prototype.forEach.call(sh.cssRules,function(ru){
              if(ru.selectorText && li.matches(ru.selectorText) && /line-through/.test(ru.style.textDecorationLine||ru.style.textDecoration||"")) drawn=true; }); }); }catch(_){} }
            r.crossoff=li.classList.contains("done") && drawn;
          }
        }
      }
    }catch(e){}
    // Let the child's MutationObserver (remember) post its storage first.
    setTimeout(function(){ send("probe",JSON.stringify(r)); },40);
  },0); });
})();`;
}

type ProbeResult = { add: boolean; crossoff: boolean; reopened: boolean; storage: Record<string, string> };

function runProbe(doc: string, seed: Record<string, string>, mode: "act" | "reopen"): Promise<ProbeResult> {
  return new Promise((resolve) => {
    const frame = document.createElement("iframe");
    // Same sandbox as the phone (PhonePreview.tsx). NEVER allow-same-origin.
    frame.setAttribute("sandbox", "allow-scripts allow-forms");
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    Object.assign(frame.style, { position: "fixed", left: "-10000px", top: "0", width: "216px", height: "384px", border: "0", visibility: "hidden" });
    let storage: Record<string, string> = { ...seed };
    let done = false;
    const finish = (r: Omit<ProbeResult, "storage">) => {
      if (done) return;
      done = true;
      window.removeEventListener("message", onMsg);
      window.clearTimeout(timer);
      frame.remove();
      resolve({ ...r, storage });
    };
    function onMsg(e: MessageEvent) {
      if (e.source !== frame.contentWindow) return;
      const d = e.data as { __tag?: string; kind?: string; text?: string } | null;
      if (!d || d.__tag !== PREVIEW_MSG) return;
      if (d.kind === "storage") {
        const s = parseStorageSnapshot(d.text ?? "");
        if (s) storage = s;
      } else if (d.kind === "probe") {
        let r: Partial<ProbeResult> = {};
        try { r = JSON.parse(d.text ?? "{}"); } catch { /* treated as a fail */ }
        finish({ add: r.add === true, crossoff: r.crossoff === true, reopened: r.reopened === true });
      }
    }
    // A hung or broken app counts as "doesn't work", never as a pass.
    const timer = window.setTimeout(() => finish({ add: false, crossoff: false, reopened: false }), PROBE_TIMEOUT_MS);
    window.addEventListener("message", onMsg);
    frame.srcdoc = injectStorageSeed(appendBodyScript(doc, probeScript(mode)), seed);
    document.body.appendChild(frame);
  });
}

/** Press Add, tap the row, then reopen the app with what it saved. */
export async function probeWebApp(files: WebFile[]): Promise<WebBehaviour> {
  const doc = assembleDoc(files);
  const act = await runProbe(doc, {}, "act");
  let remember = false;
  if (act.add && Object.keys(act.storage).length > 0) {
    remember = (await runProbe(doc, act.storage, "reopen")).reopened;
  }
  return { add: act.add, crossoff: act.crossoff, remember };
}
