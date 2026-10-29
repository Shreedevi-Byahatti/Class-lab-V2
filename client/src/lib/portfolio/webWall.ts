// The web-app piece on a wall: the child's frozen files as ONE document for a
// locked iframe. Pure, so it is tested without a browser.
//
// The walls, outermost first (the freezer's check at send is only the first
// filter, offWallReasons in freeze.ts):
//   1. sandbox: never allow-same-origin, allow-top-navigation or allow-popups,
//      so the app cannot read the page around it, leave it or open a window.
//      The still gets sandbox="" (no scripts at all).
//   2. CSP, as the very first element: no request of any kind leaves the frame
//      (no tracking pixel, no outside picture, no form post). A meta policy
//      cannot be loosened by anything that comes after it.
//   3. The shim (run mode only): storage that lives in memory and is gone on
//      reload, and a form send nothing stopped does not reload the frame.
//   4. WebAppView treats any second `load` as an escape and stops the app.

import { appendBodyScript, assembleDoc, type WebFile } from "../webPreview";

export const WALL_CSP =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; " +
  "connect-src 'none'; media-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'";

/** Runs before the child's script: in-memory localStorage and sessionStorage
 *  (an opaque origin throws on the real ones, and a visitor's typing must not
 *  outlive the page), and a form send left unstopped is cancelled. */
const WALL_SHIM = `<script>(function(){
  function mem(){ var m={}; var s={
    getItem:function(k){ k=String(k); return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null; },
    setItem:function(k,v){ v=String(v); if(v.length>20000) throw new Error("QuotaExceededError"); m[String(k)]=v; },
    removeItem:function(k){ delete m[String(k)]; }, clear:function(){ m={}; },
    key:function(i){ var ks=Object.keys(m); return i<ks.length?ks[i]:null; } };
    Object.defineProperty(s,"length",{get:function(){ return Object.keys(m).length; }}); return s; }
  try{ Object.defineProperty(window,"localStorage",{value:mem(),configurable:false}); }catch(_){}
  try{ Object.defineProperty(window,"sessionStorage",{value:mem(),configurable:false}); }catch(_){}
  window.addEventListener("submit",function(e){ if(!e.defaultPrevented) e.preventDefault(); });
})();</script>`;

/** The card's short demo, after the child's own script: it types a few tasks
 *  into the app's first text box and sends its form, then taps the first item,
 *  so the child's real code does the adding (and crossing off, if it does).
 *  An app without a text box in a form just runs; nothing is faked. */
export const DEMO_DRIVER = `(function(){
  var box=document.querySelector("form input:not([type]), form input[type=text]");
  if(!box||!box.form) return;
  var form=box.form, words=["Read chapter 3","Pack my school bag"], i=0;
  function type(t,done){ var k=0; (function next(){ box.value=t.slice(0,++k); box.dispatchEvent(new Event("input",{bubbles:true}));
    if(k<t.length) setTimeout(next,85); else setTimeout(done,380); })(); }
  function step(){
    if(i>=words.length){ setTimeout(function(){ var li=document.querySelector("li"); if(li) li.click(); },700); return; }
    type(words[i++],function(){ if(form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})); setTimeout(step,650); });
  }
  setTimeout(step,700);
})();`;

/** One document for the wall's frame. `run: false` is the still: every script
 *  removed (the frame also gets no allow-scripts). `demo` adds DEMO_DRIVER. */
export function wallDoc(files: WebFile[], run: boolean, opts?: { demo?: boolean }): string {
  let doc = assembleDoc(files, { shim: false }).replace(/^\s*<!doctype[^>]*>/i, "");
  if (!run) doc = doc.replace(/<script\b[\s\S]*?<\/script\s*>/gi, "").replace(/<script\b[\s\S]*$/i, "");
  else if (opts?.demo) doc = appendBodyScript(doc, DEMO_DRIVER);
  // Before the child's own <html>/<head>: the parser puts these in the head
  // it creates, so the policy is in force before any of the child's markup.
  return (
    `<!doctype html><meta http-equiv="Content-Security-Policy" content="${WALL_CSP}">` +
    `<meta name="referrer" content="no-referrer">` +
    (run ? WALL_SHIM : "") +
    doc
  );
}
