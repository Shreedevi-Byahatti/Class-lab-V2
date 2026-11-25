// Offline component probe: no app server, env files, provider calls, or real accounts.
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const client = path.join(root, 'client');
process.chdir(client); // Match the real client's Tailwind/PostCSS resolution.
const requireClient = createRequire(path.join(client, 'package.json'));
const { createServer } = await import(pathToFileURL(path.join(path.dirname(requireClient.resolve('vite')), 'dist/node/index.js')));
const { default: react } = await import(pathToFileURL(path.join(path.dirname(requireClient.resolve('@vitejs/plugin-react')), 'index.js')));
const scratch = await mkdtemp(path.join(tmpdir(), 'classlab-harness2-probe-'));
const envDir = path.join(scratch, 'empty-env');
await mkdir(envDir);
const report = { sourceCommit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  scope: 'Real AppLabPanel, Blockly worker and MazeStage; synthetic controls, not lessons',
  dirtyTrackedFiles: execFileSync('git', ['diff', '--name-only', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim().split('\n').filter(Boolean),
  sourceHashes: {}, isolation: {}, cases: [], errors: [] };
for (const file of ['tasks/harness2-pilot/probe.mjs', 'tasks/harness2-pilot/fixture.tsx',
  'client/src/components/workspace/AppLabPanel.tsx', 'client/src/lib/blockly/worker.ts',
  'client/src/lib/blockly/worker-runtime.ts', 'client/src/lib/blockly/stages/MazeStage.tsx']) {
  report.sourceHashes[file] = createHash('sha256').update(readFileSync(path.join(root, file))).digest('hex');
}
let browser;
const server = await createServer({
  configFile: false, root: client, envDir, envPrefix: '__HARNESS2_NO_ENV__',
  cacheDir: path.join(scratch, 'vite-cache'),
  plugins: [react(), { name: 'offline-pilot', configureServer(vite) {
    vite.middlewares.use((req, res, next) => {
      const u = new URL(req.url, 'http://127.0.0.1');
      if (u.pathname.startsWith('/api/') || u.pathname.includes('.env') || u.pathname.includes('/.git/')) {
        res.statusCode = 403; res.end('Offline pilot: forbidden'); return;
      }
      if (u.pathname === '/__pilot') {
        res.setHeader('Content-Type', 'text/html');
        res.setHeader('Content-Security-Policy', "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; connect-src 'self'; worker-src 'self' blob:");
        res.end('<!doctype html><html><head><title>Offline pilot</title></head><body><div id="root"></div><script type="module" src="/@fs/' + path.join(here, 'fixture.tsx') + '"></script></body></html>'); return;
      }
      next();
    });
  } }],
  resolve: { alias: { '@': path.join(client, 'src'),
    react: path.join(client, 'node_modules/react'),
    'react-dom': path.join(client, 'node_modules/react-dom'),
    blockly: path.join(client, 'node_modules/blockly') } },
  define: {
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify('http://127.0.0.1:9'),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('offline-pilot-not-a-credential'),
  },
  server: { host: '127.0.0.1', port: 0, hmr: false, proxy: {}, fs: { allow: [root], deny: ['**/.env*', '**/.git/**', '**/*.{pem,key}'] } },
});
try {
  await server.listen();
  const address = server.httpServer.address();
  const base = `http://127.0.0.1:${address.port}`;
  report.isolation = { configFile: false, emptyEnvDir: true, noApiProxy: true,
    freshBrowserContexts: true, externalRequestsBlocked: true, serviceWorkersBlocked: true,
    dummySupabase: true, base };
  // Prove server rejects API and environment-file requests without returning their contents.
  for (const route of ['/api/state', '/.env', '/@fs/' + path.join(root, '.env')]) {
    const response = await fetch(base + route);
    if (response.status !== 403) throw new Error(`Isolation control failed: ${route} ${response.status}`);
  }
  console.log('PASS isolation: API/env routes denied; no env files loaded; dummy connection settings');
  browser = await chromium.launch({ headless: true,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--disable-background-networking'] });
  const cases = [
    ['intended', true], ['equivalent', true], ['unrolled', false],
    ['disconnected', false], ['zero-loop', false], ['short', false],
    ['tight-intended', true], ['tight-equivalent', true], ['tight-zero-loop', false],
    ['sequence', true, '?sequence=1'], ['overshoot', false, '?sequence=1'],
    ['unreachable', false, '?sequence=1&blocked=1', 'sequence'],
    ['conditional', true, '?conditional=1'],
    ['conditional-alternate', true, '?conditional=1&alternate=1', 'conditional'],
    ['always-move', false, '?conditional=1'], ['always-wait', false, '?conditional=1'],
    ['reversed', false, '?conditional=1'],
  ];
  for (const [name, expected, query, programOverride] of cases) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, serviceWorkers: 'block' });
    const blocked = [], errors = [];
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin === base && !url.pathname.startsWith('/api/')) return route.continue();
      blocked.push(url.origin + url.pathname);
      return route.abort('blockedbyclient');
    });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    try {
      const tight = name.startsWith('tight-');
      const program = programOverride ?? (tight ? name.slice(6) : name);
      await page.goto(base + '/__pilot' + (query ?? (tight ? '?tight=1' : '')));
      await page.waitForFunction(() => !!window.__ws, { timeout: 60000 });
      await page.getByRole('button', { name: program, exact: true }).click();
      await page.getByTestId('loaded').filter({ hasText: program }).waitFor();
      await page.getByRole('button', { name: 'Play', exact: true }).click();
      await page.getByRole('button', { name: 'Stop', exact: true }).waitFor({ timeout: 5000 });
      await page.getByRole('button', { name: 'Play', exact: true }).waitFor({ timeout: 30000 });
      const complete = await page.getByTestId('completion').innerText() === 'complete';
      const events = await page.getByTestId('events').innerText();
      await page.screenshot({ path: path.join(scratch, name + '.png'), fullPage: true });
      const expectedFeedback = expected ? '✓ Done!' : ['short', 'overshoot', 'unreachable', 'always-move', 'always-wait', 'reversed'].includes(name)
        ? 'Not there yet, press ▶ to try again!' : 'Use a Repeat loop that moves the robot.';
      const feedbackPresent = (await page.getByText(expectedFeedback, { exact: false }).count()) > 0;
      const noRuntimeError = !events.includes('stderr:');
      const passed = complete === expected && feedbackPresent && noRuntimeError && errors.length === 0 && blocked.length === 0;
      report.cases.push({ name, expectedComplete: expected, actualComplete: complete, passed,
        expectedFeedback, feedbackPresent, noRuntimeError, events, errors, blocked });
      console.log(`${passed ? 'PASS' : 'FAIL'} ${name}: expected complete=${expected}, actual=${complete}, errors=${errors.length}, blocked=${blocked.length}`);
    } catch (e) {
      report.cases.push({ name, passed: false, error: e.message, errors, blocked });
      console.log(`FAIL ${name}: ${e.message}`);
      await page.screenshot({ path: path.join(scratch, name + '-error.png') }).catch(() => {});
    } finally { await context.close(); }
  }
} catch (e) { report.errors.push(e.message); console.error(e.message); }
finally {
  await browser?.close();
  await server.close();
  await writeFile(path.join(scratch, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('Evidence: ' + scratch);
}
if (report.errors.length || report.cases.length !== 17 || report.cases.some(c => !c.passed)) process.exitCode = 1;
