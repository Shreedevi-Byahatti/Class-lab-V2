// Async-rejection safety net for express@4 routers.
//
// WHY THIS EXISTS
// express@4's Layer.handle_request (node_modules/express/lib/router/layer.js:93-99)
// invokes a handler inside a *synchronous* try/catch:
//
//     try { fn(req, res, next); } catch (err) { next(err); }
//
// An `async` handler returns a Promise. If that Promise rejects, the rejection is
// never seen by that catch, so it never reaches the error middleware in index.ts —
// the request is simply never answered. Measured against staging on 2026-08-16: a
// malformed POST /api/play/hello body produced NO response at all until the client
// gave up after 40s. A child whose /play link was truncated sat on "Getting your
// lab ready" indefinitely.
//
// The primary fix is to not throw: routes now use `safeParse`, matching the
// convention auth.routes.ts already follows. This wrapper is the SECOND line of
// defence, for the rejections `safeParse` cannot prevent — a Supabase call that
// throws, a network failure, a bug in a util. 29 of 49 async handlers have no
// top-level try/catch; this gives all of them a floor.
//
// SCOPE, HONESTLY: this walks the router's stack ONCE, at mount time. Handlers
// registered after safeRouter() runs are NOT wrapped. That is acceptable for a
// safety net applied to fully-built routers in index.ts, but it is why this is
// not the primary fix.
//
// Express 5 forwards async rejections natively and would make this file
// unnecessary; that upgrade is a separate class-C migration (path-to-regexp v8,
// req.query becoming a getter).
import type { Request, Response, NextFunction, Router } from "express";

type Handler = (req: Request, res: Response, next: NextFunction) => unknown;

/** Marks a handler as already wrapped so a double-mount can't double-wrap it. */
const WRAPPED = Symbol.for("classlab.asyncWrapped");

function wrap(fn: Handler): Handler {
  // Arity matters: express treats `fn.length > 3` as ERROR middleware
  // (layer.js:89). Wrapping a 4-arg handler in a 3-arg function would silently
  // convert the error handler into a request handler. Leave those alone.
  if (fn.length > 3) return fn;
  if ((fn as any)[WRAPPED]) return fn;

  const wrapped: Handler = (req, res, next) => {
    let out: unknown;
    try {
      out = fn(req, res, next);
    } catch (err) {
      // Synchronous throw — express would have caught this itself, but we are
      // standing in front of it now, so forward it the same way.
      return next(err);
    }
    if (out && typeof (out as Promise<unknown>).catch === "function") {
      (out as Promise<unknown>).catch(next);
    }
    return out;
  };
  (wrapped as any)[WRAPPED] = true;
  // Preserve the name so express debug output and stack traces stay readable.
  Object.defineProperty(wrapped, "name", { value: fn.name || "asyncHandler" });
  return wrapped;
}

/**
 * Re-wraps every handler already registered on `router` so a rejected promise
 * reaches express's error middleware instead of vanishing. Mutates in place and
 * returns the same router, so it reads naturally at the mount site:
 *
 *     app.use("/api/play", safeRouter(playRoutes));
 */
export function safeRouter(router: Router): Router {
  const stack = (router as any).stack as any[] | undefined;
  if (!Array.isArray(stack)) return router;

  for (const layer of stack) {
    // Router-level middleware, e.g. rooms.routes.ts's `router.use(requireAuth)`.
    // requireStudent and the idempotency middleware are async and unguarded too,
    // so this branch matters as much as the route branch below.
    if (typeof layer.handle === "function" && !layer.route) {
      layer.handle = wrap(layer.handle);
      continue;
    }
    // Route handlers: layer.route.stack holds one layer per method handler.
    const routeStack = layer.route?.stack;
    if (Array.isArray(routeStack)) {
      for (const routeLayer of routeStack) {
        if (typeof routeLayer.handle === "function") {
          routeLayer.handle = wrap(routeLayer.handle);
        }
      }
    }
  }
  return router;
}
