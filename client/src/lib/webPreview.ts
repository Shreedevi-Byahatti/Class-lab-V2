/**
 * webPreview — assemble a student's HTML/CSS/JS files into ONE self-contained
 * document for the sandboxed phone-frame preview (see PhonePreview.tsx).
 *
 * Why inline everything: the preview runs in an `<iframe sandbox="allow-scripts"
 * srcDoc={...}>` — an opaque origin with no server, so external `<link
 * href="style.css">` / `<script src="script.js">` can never resolve. We strip
 * those refs and inline the CSS/JS directly. A tiny error+console shim is injected
 * first so runtime errors/logs post back to the parent (reused in the Console
 * panel) and a `loaded` ping lets the runner decide `preview_ok`.
 *
 * Dependency-free (like validatorOps.ts) so schema/runtime can both import it.
 */

export type WebFile = { name: string; language: string; text: string };

/** Tag on every shim message so the parent can tell our traffic from any other
 *  postMessage. The parent authenticates by `event.source`, not origin (a
 *  sandboxed doc's origin is the opaque string "null"). */
export const PREVIEW_MSG = "__classlab_preview__";

/** Marker in the shim that `injectStorageSeed` swaps for the preview's saved
 *  storage. It is a valid empty object on its own, so an un-seeded doc (the
 *  grader's, a test's) still runs. Kept OUT of the hashed doc: the seed is
 *  injected after PhonePreview hashes, so a storage write never remounts. */
export const STORAGE_SEED_MARK = "/*__classlab_seed__*/{}";

/** Preview storage caps, like a real browser's quota (which is ~5MB; a planner
 *  needs a few KB). A write past them throws QuotaExceededError. */
export const PREVIEW_STORAGE_MAX_VALUE = 20_000;
export const PREVIEW_STORAGE_MAX_TOTAL = 100_000;

/** Injected FIRST in <head> so it traps errors from every later <script>.
 *
 *  Beyond errors/logs it gives the sandboxed preview two things a real browser
 *  tab has and a `sandbox` without allow-same-origin does not:
 *
 *  1. STORAGE. `localStorage` throws SecurityError in an opaque origin, so the
 *     planner's `remember()` could never work in the phone (its catch kept the
 *     step green over an app that forgot everything). This swaps in an
 *     in-memory Storage seeded by the parent and mirrored back to it, so the
 *     child's REAL code runs and really remembers across rebuilds and restarts.
 *
 *  2. A SAFE RELOAD. A form send that no student code stopped would navigate
 *     the frame: Chrome/Safari reload it (the typed task vanishes), Firefox
 *     shows its own "Hmm. That address doesn't look right" error page, which
 *     is what teachers saw as a broken preview. The window-level listener runs
 *     after the student's own listeners (bubble phase), so their
 *     `preventDefault()` still wins. When nothing stopped it, the shim cancels
 *     the navigation and tells the parent, which acts the reload out with a
 *     fresh mount: the task still vanishes, like in a real browser, but in
 *     every browser and with a line saying why. */
function shim(): string {
  return `<script>(function(){
    var TAG=${JSON.stringify(PREVIEW_MSG)};
    function send(kind,text){ try{ parent.postMessage({__tag:TAG,kind:kind,text:String(text)},"*"); }catch(e){} }
    var mem=${STORAGE_SEED_MARK}, lastErrorAt=-1, submitAt=-2;
    function size(){ var n=0; for(var k in mem) n+=k.length+mem[k].length; return n; }
    function quota(){ try{ return new DOMException("The preview's storage is full.","QuotaExceededError"); }catch(_){ return new Error("QuotaExceededError"); } }
    var store={
      getItem:function(k){ k=String(k); return Object.prototype.hasOwnProperty.call(mem,k)?mem[k]:null; },
      setItem:function(k,v){ k=String(k); v=String(v);
        if(v.length>${PREVIEW_STORAGE_MAX_VALUE}) throw quota();
        var old=Object.prototype.hasOwnProperty.call(mem,k)?k.length+mem[k].length:0;
        if(size()-old+k.length+v.length>${PREVIEW_STORAGE_MAX_TOTAL}) throw quota();
        mem[k]=v; send("storage",JSON.stringify(mem)); },
      removeItem:function(k){ delete mem[String(k)]; send("storage",JSON.stringify(mem)); },
      clear:function(){ mem={}; send("storage","{}"); },
      key:function(i){ var ks=Object.keys(mem); return i<ks.length?ks[i]:null; }
    };
    Object.defineProperty(store,"length",{get:function(){ return Object.keys(mem).length; }});
    try{ Object.defineProperty(window,"localStorage",{value:store,configurable:true}); }catch(_){}
    window.addEventListener("submit",function(){ submitAt=Date.now(); },true);
    window.addEventListener("submit",function(e){
      window.__classlabSubmit={appStopped:e.defaultPrevented, errored:lastErrorAt>=submitAt};
      if(e.defaultPrevented) return;
      e.preventDefault();
      send("reload",JSON.stringify({errored:lastErrorAt>=submitAt}));
    });
    window.addEventListener("error",function(e){
      lastErrorAt=Date.now();
      send("error",(e && e.message ? e.message : "Script error")+(e&&e.lineno?" (line "+e.lineno+")":"")); });
    window.addEventListener("unhandledrejection",function(e){
      send("error","Unhandled promise: "+((e&&e.reason&&e.reason.message)||e.reason)); });
    var _log=console.log, _err=console.error;
    console.log=function(){ try{send("log",Array.prototype.join.call(arguments," "));}catch(_){} return _log.apply(console,arguments); };
    console.error=function(){ try{send("error",Array.prototype.join.call(arguments," "));}catch(_){} return _err.apply(console,arguments); };
    // Fires AFTER any synchronous uncaught error above → the parent grades
    // preview_ok on whether an "error" arrived before this "loaded".
    window.addEventListener("load",function(){ send("loaded",""); });
  })();</script>`;
}

/** Swap the storage marker for `seed`, as a JS object literal that can never
 *  end the <script> it sits in: every `<` becomes `<` (a task typed as
 *  `<!--<script>` otherwise swallows the rest of the page in Chromium) and the
 *  two JS line separators are escaped too. */
export function injectStorageSeed(doc: string, seed: Record<string, string>): string {
  const json = JSON.stringify(seed)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  return doc.replace(STORAGE_SEED_MARK, () => json);
}

/** Parse a storage snapshot the preview posted back. Anything that is not a
 *  flat string→string object inside the caps is dropped (the frame runs the
 *  child's code, so its messages are untrusted input). */
export function parseStorageSnapshot(text: string): Record<string, string> | null {
  if (text.length > PREVIEW_STORAGE_MAX_TOTAL * 2) return null;
  let v: unknown;
  try { v = JSON.parse(text); } catch { return null; }
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const out: Record<string, string> = {};
  let total = 0;
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
    if (typeof val !== "string") return null;
    total += k.length + val.length;
    if (val.length > PREVIEW_STORAGE_MAX_VALUE || total > PREVIEW_STORAGE_MAX_TOTAL) return null;
    out[k] = val;
  }
  return out;
}

/** Per-project preview storage for this tab session. Deliberately NOT in the
 *  persisted store: `projects[id]` is synced to the API, and this is a copy of
 *  whatever the child typed into their own app. It lasts until ClassLab is
 *  reloaded, and resetProject clears it. */
const previewStorage = new Map<string, Record<string, string>>();
export const getPreviewStorage = (projectId: string): Record<string, string> => previewStorage.get(projectId) ?? {};
export const setPreviewStorage = (projectId: string, s: Record<string, string>) => void previewStorage.set(projectId, s);
export const clearPreviewStorage = (projectId: string) => void previewStorage.delete(projectId);

/** Fill still-literal `{key}` placeholders for a PREVIEW: the child's pick
 *  (sheet) where made, else the lesson's declared field `default`s. Buffers
 *  are never changed by this, so the real pick still fills them later. */
export function fillPreviewPlaceholders(files: WebFile[], defaults: Record<string, string>, sheet: Record<string, string>): WebFile[] {
  const vals: Record<string, string> = { ...defaults };
  for (const [k, v] of Object.entries(sheet)) if (v) vals[k] = v;
  if (!Object.keys(vals).length) return files;
  return files.map((f) => {
    let text = f.text;
    for (const [k, v] of Object.entries(vals)) text = text.split(`{${k}}`).join(v);
    return { ...f, text };
  });
}

/** The `default` of every character-sheet field a lesson declares. */
export function previewDefaults(tasks: { cta?: { fields?: { key: string; default?: string }[] } }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of tasks) for (const f of t.cta?.fields ?? []) if (f.default) out[f.key] = f.default;
  return out;
}

/** Neutralize a closing `</script>`/`</style>` inside user text so the wrapping
 *  tag can't be terminated early. */
function escClose(s: string, tag: "script" | "style"): string {
  return s.replace(new RegExp(`</(${tag})`, "gi"), "<\\/$1");
}

/** Find a file by conventional name or by language. */
function pick(files: WebFile[], base: string, langs: string[]): string {
  const f = files.find(
    (x) => x.name.toLowerCase() === base || langs.includes((x.language || "").toLowerCase()),
  );
  return f?.text ?? "";
}

/**
 * Inline `style.css` into a <style> in <head> and `script.js` into a <script>
 * before </body> of `index.html` → one self-contained srcDoc string. Missing
 * files are tolerated (a bare skeleton is emitted so the shim still loads and
 * `preview_ok` is measurable).
 *
 * `opts.shim: false` omits the preview instrumentation. Use it for the SHIPPED
 * artifact (the .html a child downloads on step 12): the shim exists to talk to
 * a parent frame that is not there once the file is opened on its own, and it
 * monkey-patches console.log/console.error inside what is supposed to be the
 * child's own app. It also reads as alien code sitting above their HTML. The
 * default stays true so the preview + every `preview_ok` grade are unchanged.
 */
export function assembleDoc(files: WebFile[], opts?: { shim?: boolean }): string {
  const html = pick(files, "index.html", ["html"]).trim();
  const css = escClose(pick(files, "style.css", ["css"]), "style");
  const js = escClose(pick(files, "script.js", ["javascript", "js"]), "script");

  let doc =
    html ||
    "<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'></head><body></body></html>";

  // Drop external refs to the two inlined files (they'd 404 in the sandbox and
  // could double-run / mis-order). Case-insensitive, quote-optional.
  doc = doc
    .replace(/<link[^>]*href=["']?[^"'>]*style\.css["']?[^>]*>/gi, "")
    .replace(/<script[^>]*src=["']?[^"'>]*script\.js["']?[^>]*>\s*<\/script>/gi, "");

  const styleTag = css ? `<style>\n${css}\n</style>` : "";
  const scriptTag = js ? `<script>\n${js}\n</script>` : "";
  const head = (opts?.shim === false ? "" : shim()) + styleTag;

  // Inject shim+CSS into <head> (create one if absent).
  if (/<\/head>/i.test(doc)) doc = doc.replace(/<\/head>/i, `${head}</head>`);
  else if (/<head[^>]*>/i.test(doc)) doc = doc.replace(/<head[^>]*>/i, (m) => m + head);
  else if (/<html[^>]*>/i.test(doc)) doc = doc.replace(/<html[^>]*>/i, (m) => `${m}<head>${head}</head>`);
  else doc = `<head>${head}</head>` + doc;

  // Inject user JS last (before </body>, else append).
  if (/<\/body>/i.test(doc)) doc = doc.replace(/<\/body>/i, `${scriptTag}</body>`);
  else doc += scriptTag;

  return doc;
}

/** Add a <script> AFTER everything in an assembled doc (after the student's
 *  script), for the grader's behaviour probe. Replaces the LAST </body>. */
export function appendBodyScript(doc: string, js: string): string {
  const tag = `<script>\n${escClose(js, "script")}\n</script>`;
  const i = doc.toLowerCase().lastIndexOf("</body>");
  return i === -1 ? doc + tag : doc.slice(0, i) + tag + doc.slice(i);
}
