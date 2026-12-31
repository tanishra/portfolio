#!/usr/bin/env node
/**
 * Zero-dependency production smoke test.
 * Starts the built Next.js app on a free port, checks critical markup,
 * self-hosted assets, accessibility CSS hooks, and non-network API error paths.
 *
 * Run after `npm run build`: `npm run smoke`
 */
import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const START_TIMEOUT_MS = 30_000;
const REQUEST_TIMEOUT_MS = 10_000;

const failures = [];
const passed = [];

function check(name, condition, detail = '') {
  if (condition) {
    passed.push(name);
  } else {
    failures.push(detail ? `${name} (${detail})` : name);
  }
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function waitForServer(baseUrl) {
  const deadline = Date.now() + START_TIMEOUT_MS;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const res = await fetchWithTimeout(baseUrl, { redirect: 'manual' });
      if (res.status > 0) return;
    } catch (err) {
      lastError = err;
    }
    await sleep(250);
  }
  throw new Error(`Server did not become ready within ${START_TIMEOUT_MS}ms: ${lastError?.message ?? 'no response'}`);
}

async function stopServer(child) {
  if (!child || child.exitCode !== null) return;
  const exited = new Promise((resolve) => child.once('exit', resolve));
  child.kill('SIGTERM');
  const timeout = sleep(5000).then(() => 'timeout');
  if ((await Promise.race([exited, timeout])) === 'timeout') {
    child.kill('SIGKILL');
    await exited;
  }
}

const nextBin = path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');
const port = await getFreePort();
const baseUrl = `http://127.0.0.1:${port}`;
let serverLog = '';
let child;

try {
  child = spawn(process.execPath, [nextBin, 'start', '-H', '127.0.0.1', '-p', String(port)], {
    cwd: ROOT,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      NEXT_TELEMETRY_DISABLED: '1',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.on('data', (chunk) => { serverLog += chunk.toString(); });
  child.stderr.on('data', (chunk) => { serverLog += chunk.toString(); });

  await waitForServer(baseUrl);

  // ── Home page ────────────────────────────────────────────────
  const homeRes = await fetchWithTimeout(`${baseUrl}/`);
  const html = await homeRes.text();
  const htmlLower = html.toLowerCase();

  check('GET / returns 200', homeRes.status === 200, `status ${homeRes.status}`);
  check('home page renders a skip link', html.includes('href="#main-content"') && html.includes('id="main-content"'));
  for (const id of ['hero', 'about', 'experience', 'skills', 'projects', 'contributions', 'contact']) {
    check(`section #${id} is present`, html.includes(`id="${id}"`));
  }
  check('exactly one h1 on the home page', (html.match(/<h1[\s>]/g) || []).length === 1);

  const projectNames = [
    'Cortex-OS',
    'VoyagerAI',
    'ARGUS',
    'AuthoGraph AI',
    'AI Flight Search Telegram Bot',
    'LinkedIn Post Automation (n8n)',
  ];
  for (const name of projectNames) {
    check(`project "${name}" is rendered`, html.includes(name));
  }
  for (const name of ['OmniBrief', 'Taxyn', 'FileBuddy']) {
    check(`removed project "${name}" is absent`, !html.includes(name));
  }

  check('visitor counter is rendered in the footer', /\blucide-eye\b/.test(html) && html.includes('Connect'));
  check('Friday voice agent remains hidden', !html.includes('friday-token') && !html.includes('voice-grid'));

  check('no Google Fonts origins in HTML', !htmlLower.includes('fonts.googleapis') && !htmlLower.includes('fonts.gstatic'));
  check('no Cloudinary origins in HTML', !htmlLower.includes('res.cloudinary'));

  // ── Stylesheet ───────────────────────────────────────────────
  const cssLinks = [...html.matchAll(/href="(\/_next\/static\/css\/[^"]+\.css)"/g)].map((m) => m[1]);
  check('page links a compiled stylesheet', cssLinks.length > 0);
  let css = '';
  for (const href of new Set(cssLinks)) {
    const res = await fetchWithTimeout(`${baseUrl}${href}`);
    check(`stylesheet ${href} returns 200`, res.status === 200, `status ${res.status}`);
    css += await res.text();
  }
  const cssLower = css.toLowerCase();
  check('compiled CSS is non-empty', css.length > 1000);
  check('compiled CSS has reduced-motion rules', /prefers-reduced-motion:\s*reduce/.test(cssLower));
  check('compiled CSS has focus-visible styling', cssLower.includes(':focus-visible'));
  check('compiled CSS uses accessible accent token', cssLower.includes('#a64f39'));
  check('compiled CSS uses accessible muted token', cssLower.includes('#6b6b6b'));
  check('compiled CSS has no legacy muted grey', !cssLower.includes('#a3a3a3'));
  check('compiled CSS declares self-hosted font faces', cssLower.includes('@font-face') && cssLower.includes('/fonts/fraunces-'));
  check('compiled CSS has no Google Fonts origins', !cssLower.includes('fonts.googleapis') && !cssLower.includes('fonts.gstatic'));

  // ── Font asset ───────────────────────────────────────────────
  const fontRes = await fetchWithTimeout(`${baseUrl}/fonts/inter-normal-latin.woff2`);
  const fontBytes = Buffer.from(await fontRes.arrayBuffer());
  check('self-hosted font is served', fontRes.status === 200, `status ${fontRes.status}`);
  check('font payload is a woff2 file', fontBytes.length > 1000 && fontBytes.subarray(0, 4).toString('ascii') === 'wOF2');

  // ── 404 page ─────────────────────────────────────────────────
  const notFoundRes = await fetchWithTimeout(`${baseUrl}/this-route-does-not-exist-xyz`);
  const notFoundHtml = await notFoundRes.text();
  check('unknown route returns 404', notFoundRes.status === 404, `status ${notFoundRes.status}`);
  check('404 page renders its message', notFoundHtml.includes('Page not found.'));

  // ── API error paths (no external network required) ───────────
  const invalidContactRes = await fetchWithTimeout(`${baseUrl}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  const invalidContactJson = await invalidContactRes.json().catch(() => ({}));
  check('POST /api/contact rejects empty body with 400', invalidContactRes.status === 400, `status ${invalidContactRes.status}`);
  check('POST /api/contact returns validation error', invalidContactJson.error === 'All fields are required.', JSON.stringify(invalidContactJson));

  const badGhRes = await fetchWithTimeout(`${baseUrl}/api/github-contributions`);
  const badGhJson = await badGhRes.json().catch(() => ({}));
  check('GET /api/github-contributions rejects missing username with 400', badGhRes.status === 400, `status ${badGhRes.status}`);
  check('GET /api/github-contributions returns error payload', badGhJson.error === 'Invalid username', JSON.stringify(badGhJson));
} catch (err) {
  failures.push(`smoke runner error: ${err.message}`);
} finally {
  await stopServer(child);
}

if (failures.length > 0) {
  console.error(`\n✗ Smoke test failed (${failures.length} failed, ${passed.length} passed):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  if (serverLog) console.error('\n--- next start output ---\n' + serverLog.slice(-2000));
  process.exit(1);
}

console.log(`✓ Smoke test passed (${passed.length} checks)`);
