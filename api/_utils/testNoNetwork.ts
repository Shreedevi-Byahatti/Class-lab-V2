// TEST HELPER (never imported by runtime code). Refuses every socket that is
// not loopback in this test process, whatever opens it: global fetch, the
// OpenAI SDK, fal, http/https. A blocked fetch alone is not enough: the OpenAI
// SDK does not use globalThis.fetch, and a route test once reached
// api.openai.com with its fake key that way. Install at the top of a test file.
import net from "node:net";
import tls from "node:tls";

const loopback = (host: unknown) =>
  host === undefined || host === "localhost" || host === "127.0.0.1" || host === "::1";

function hostOf(args: unknown[]): unknown {
  const a = args[0];
  if (Array.isArray(a)) return hostOf(a);
  if (a && typeof a === "object") {
    const o = a as { host?: string; hostname?: string; path?: string };
    return o.host ?? o.hostname ?? (o.path ? "localhost" : undefined);
  }
  return typeof args[1] === "string" ? args[1] : undefined;
}

let installed = false;
/** Returns a counter of refused attempts, so a test can assert it stayed at 0. */
export function installNoNetwork(): { refused: () => number } {
  let refused = 0;
  if (!installed) {
    installed = true;
    const connect = net.Socket.prototype.connect;
    net.Socket.prototype.connect = function (this: net.Socket, ...args: unknown[]) {
      const host = hostOf(args);
      if (!loopback(host)) {
        refused += 1;
        this.destroy(new Error(`test network blocked: ${String(host)}`));
        return this;
      }
      return (connect as (...a: unknown[]) => net.Socket).apply(this, args);
    } as typeof net.Socket.prototype.connect;
    const tlsConnect = tls.connect;
    (tls as { connect: unknown }).connect = (...args: unknown[]) => {
      const host = hostOf(args);
      if (!loopback(host)) {
        refused += 1;
        throw new Error(`test network blocked: ${String(host)}`);
      }
      return (tlsConnect as (...a: unknown[]) => tls.TLSSocket)(...args);
    };
  }
  return { refused: () => refused };
}
