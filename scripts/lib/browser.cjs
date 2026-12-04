// The one way every script launches Chromium.
//
// PW_CHROMIUM (or the older CHROMIUM) names a Chromium binary to use. Without it, Playwright's own browser is
// used: `pnpm exec playwright install chromium` installs the build that matches the pinned Playwright version.
// There is no hard-coded path: before this helper, 32 scripts passed no path at all and failed wherever
// Playwright's own browser was missing, and 7 more hard-coded /opt/pw-browsers/chromium, which exists only in
// some sandboxes.
//
//   ESM:  import { launchChromium } from "./lib/browser.cjs";
//   CJS:  const { launchChromium } = require("./lib/browser.cjs");
//   const browser = await launchChromium({ headless: true });   // same options as chromium.launch
function browserPath() {
  return process.env.PW_CHROMIUM || process.env.CHROMIUM || undefined;
}

async function launchChromium(options = {}) {
  const { chromium } = require("playwright");
  const executablePath = browserPath();
  return chromium.launch({ ...options, ...(executablePath ? { executablePath } : {}) });
}

exports.browserPath = browserPath;
exports.launchChromium = launchChromium;
