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

/** Injected FIRST in <head> so it traps errors from every later <script>. */
function shim(): string {
  return `<script>(function(){
    var TAG=${JSON.stringify(PREVIEW_MSG)};
    function send(kind,text){ try{ parent.postMessage({__tag:TAG,kind:kind,text:String(text)},"*"); }catch(e){} }
    window.addEventListener("error",function(e){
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
