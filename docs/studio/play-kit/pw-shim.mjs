// Lets the repo's own Playwright scripts (Playwright 1.56.1 is pinned) launch this machine's browser, unmodified:
//   node --import ./docs/studio/play-kit/pw-shim.mjs scripts/<walk>.mjs ...
// The browser path comes from PW_CHROMIUM, else /opt/pw-browsers/chromium.
import { createRequire } from "node:module";
const pw = createRequire(new URL("../../../scripts/_.js", import.meta.url))("playwright");
const orig = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = (opts = {}) => orig({ executablePath: process.env.PW_CHROMIUM || "/opt/pw-browsers/chromium", ...opts });
