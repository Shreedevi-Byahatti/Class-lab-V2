// Test-only: a jsdom window for rendering page components under `node --test`,
// with `.css` imports stubbed and `import.meta.env` pointing nowhere (Vite
// provides both in the app; node provides neither). Plain JS on purpose: it is
// node-only code, outside the client's browser typecheck.
// jsdom is not a direct dependency: it is resolved through blockly, which
// depends on it, so no install is needed to run these tests offline.
import { createRequire, register } from "node:module";

const req = createRequire(createRequire(import.meta.url).resolve("blockly"));
const { JSDOM } = req("jsdom");

// An unreachable Supabase host: nothing here may reach a real project.
// Parenthesised, so `import.meta.env.X` stays an expression wherever it sits
// (after `=>` a bare `{` would open a block). DEV false: production behaviour.
const ENV = `(${JSON.stringify({ VITE_SUPABASE_URL: "https://offline.invalid", VITE_SUPABASE_ANON_KEY: "offline", DEV: false, PROD: true, MODE: "production" })})`;
const HOOKS = `const ENV = ${JSON.stringify(ENV)};
export async function load(url, context, next) {
  if (url.endsWith(".css")) return { format: "module", source: "export default {};", shortCircuit: true };
  const out = await next(url, context);
  if (out.source == null || !url.includes("/client/src/")) return out;
  const src = typeof out.source === "string" ? out.source : new TextDecoder().decode(out.source);
  return { ...out, source: src.replaceAll("import.meta.env", ENV) };
}`;

/** Install a browser-like global window (localStorage, document). Every fetch
 *  rejects, so a component's effects can never reach a server: they take their
 *  offline path, as on a dropped classroom network. */
export function installDom(url = "https://offline.invalid/projects") {
  register(`data:text/javascript,${encodeURIComponent(HOOKS)}`);
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url, pretendToBeVisual: true });
  const g = globalThis;
  g.window = dom.window;
  g.document = dom.window.document;
  g.localStorage = dom.window.localStorage;
  g.HTMLElement = dom.window.HTMLElement;
  g.Node = dom.window.Node;
  g.Event = dom.window.Event;
  g.MouseEvent = dom.window.MouseEvent;
  g.PointerEvent = dom.window.MouseEvent;
  if (!("navigator" in globalThis)) g.navigator = dom.window.navigator;
  // jsdom has no layout, so no scrolling: these are no-ops, as on a page that fits.
  dom.window.Element.prototype.scrollTo = () => {};
  dom.window.Element.prototype.scrollIntoView = () => {};
  // window.setTimeout goes through node's global timer at CALL time, so a
  // test's mock.timers controls `setTimeout` and `window.setTimeout` alike.
  dom.window.setTimeout = (...a) => globalThis.setTimeout(...a);
  dom.window.clearTimeout = (id) => globalThis.clearTimeout(id);
  // No cross-tab channel. supabase-js opens a BroadcastChannel whenever it sees
  // a browser (auth-js GoTrueClient), and in node that is a live MessagePort
  // that never closes, so the test process would never exit on its own.
  g.BroadcastChannel = undefined;
  g.IS_REACT_ACT_ENVIRONMENT = true;
  g.fetch = () => Promise.reject(new Error("offline test: no network"));
  dom.window.fetch = g.fetch;
}
