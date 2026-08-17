import test from "node:test";
import assert from "node:assert/strict";
import { Router } from "express";
import { safeRouter } from "./asyncRoute.js";

/** Pull the handler express would actually invoke for the first route layer. */
function routeHandlers(router: any): any[] {
  const out: any[] = [];
  for (const layer of router.stack ?? []) {
    if (layer.route?.stack) for (const l of layer.route.stack) out.push(l.handle);
    else if (layer.handle) out.push(layer.handle);
  }
  return out;
}

function run(fn: any) {
  const req: any = {};
  const res: any = {};
  return new Promise<any>((resolve) => {
    const next = (err?: any) => resolve(err);
    // Settle either way after a turn. The wrapper's .catch(next) is registered
    // before this one, so when it fires it wins the race and resolves with the
    // error; otherwise we resolve undefined, meaning "nothing reached next()".
    // Both branches MUST settle — resolving only on success is what made an
    // unwrapped rejection hang this test forever.
    const settle = () => setTimeout(() => resolve(undefined), 0);
    let out: any;
    try {
      out = fn(req, res, next);
    } catch {
      return settle();
    }
    if (out?.then) out.then(settle, settle);
    else settle();
  });
}

test("a rejected async handler reaches next(err) instead of vanishing", async () => {
  const router = Router();
  const boom = new Error("kaboom");
  router.get("/x", async () => { throw boom; });

  const [before] = routeHandlers(router);
  // Prove the premise: unwrapped, the rejection never reaches next().
  const unhandled = await run(before);
  assert.equal(unhandled, undefined, "express@4 does not forward async rejections");

  safeRouter(router);
  const [after] = routeHandlers(router);
  assert.equal(await run(after), boom, "wrapped handler must forward the rejection");
});

test("a synchronous throw is forwarded too", async () => {
  const router = Router();
  const boom = new Error("sync");
  router.get("/x", () => { throw boom; });
  safeRouter(router);
  assert.equal(await run(routeHandlers(router)[0]), boom);
});

test("error middleware (arity 4) is NOT wrapped", () => {
  const router = Router();
  const errMw = (_e: any, _req: any, _res: any, _next: any) => {};
  router.use(errMw);
  safeRouter(router);
  // Express identifies error handlers by fn.length > 3 (layer.js:89). Wrapping
  // one in a 3-arg function would silently demote it to request middleware.
  const [h] = routeHandlers(router);
  assert.equal(h, errMw, "4-arg handler must be left untouched");
  assert.equal(h.length, 4, "arity must stay 4");
});

test("router-level middleware is wrapped (rooms.routes.ts uses router.use)", async () => {
  const router = Router();
  const boom = new Error("mw");
  router.use(async () => { throw boom; });
  safeRouter(router);
  assert.equal(await run(routeHandlers(router)[0]), boom);
});

test("double-wrapping is a no-op", () => {
  const router = Router();
  router.get("/x", async () => {});
  safeRouter(router);
  const once = routeHandlers(router)[0];
  safeRouter(router);
  assert.equal(routeHandlers(router)[0], once, "second pass must not re-wrap");
});

test("a resolving handler still returns normally", async () => {
  const router = Router();
  router.get("/x", async () => "ok");
  safeRouter(router);
  assert.equal(await run(routeHandlers(router)[0]), undefined, "no error forwarded");
});
