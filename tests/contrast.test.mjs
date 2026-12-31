import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function luminance(hex) {
  const c = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4]
    .map((i) => parseInt(c.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const globals = read('app/globals.css');
const tokens = Object.fromEntries(
  [...globals.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6});/g)].map((m) => [m[1], m[2]])
);

test('muted, secondary, and primary text meet WCAG AA on all light surfaces', () => {
  const surfaces = ['bg', 'bg-secondary', 'surface'];
  for (const surface of surfaces) {
    for (const [fg, min] of [
      ['text-primary', 7],
      ['text-secondary', 4.5],
      ['text-muted', 4.5],
    ]) {
      const ratio = contrast(tokens[fg], tokens[surface]);
      assert.ok(ratio >= min, `${fg} (${tokens[fg]}) on ${surface} (${tokens[surface]}) is ${ratio.toFixed(2)}:1, expected >= ${min}`);
    }
  }
});

test('accent text colour meets WCAG AA on light and warm surfaces', () => {
  for (const surface of ['bg', 'bg-secondary', 'surface', 'accent-warm']) {
    const ratio = contrast(tokens['accent-text'], tokens[surface]);
    assert.ok(ratio >= 4.5, `accent-text on ${surface} is ${ratio.toFixed(2)}:1, expected >= 4.5`);
  }
});

test('white text on accent buttons meets WCAG AA in default and hover states', () => {
  assert.ok(contrast('#FFFFFF', tokens['accent-cta']) >= 4.5, 'white on accent-cta should be >= 4.5:1');
  assert.ok(contrast('#FFFFFF', tokens['accent-dark']) >= 4.5, 'white on accent-dark should be >= 4.5:1');
});

test('status colours meet WCAG AA on their tinted backgrounds', () => {
  assert.ok(contrast(tokens.success, '#F0FAF5') >= 4.5, 'success text on #F0FAF5 should be >= 4.5:1');
  assert.ok(contrast('#B91C1C', '#FEF2F2') >= 4.5, 'error text on #FEF2F2 should be >= 4.5:1');
});

test('design tokens stay in sync with Tailwind config', () => {
  const tailwind = read('tailwind.config.js');
  assert.ok(tailwind.includes("muted: '#6B6B6B'"), 'tailwind ink.muted should be #6B6B6B');
  assert.match(tailwind, /'2xs':\s*'0\.75rem'/, 'tailwind 2xs should be 12px');
  assert.ok(tailwind.includes("text: '#A64F39'"), 'tailwind accent.text should be #A64F39');
});

test('fonts are self-hosted with no external Google Fonts requests', () => {
  const layout = read('app/layout.js');
  const fontsCss = read('app/fonts.css');

  assert.ok(!globals.includes('fonts.googleapis'), 'globals.css must not import Google Fonts');
  assert.ok(!globals.includes('fonts.gstatic'), 'globals.css must not reference gstatic');
  assert.ok(!layout.includes('fonts.googleapis'), 'layout.js must not preconnect to Google Fonts');
  assert.ok(!layout.includes('fonts.gstatic'), 'layout.js must not preconnect to gstatic');
  assert.ok(layout.includes("import './fonts.css'"), 'layout.js should import local fonts.css');

  assert.ok(!/url\(['"]?https?:/i.test(fontsCss), 'font-face URLs must be local');
  for (const family of ['Fraunces', 'Inter', 'JetBrains Mono']) {
    assert.ok(fontsCss.includes(`font-family: '${family}'`), `${family} @font-face missing`);
  }
  assert.ok((fontsCss.match(/@font-face/g) || []).length >= 6, 'expected self-hosted font faces');

  const urls = [...fontsCss.matchAll(/url\('(\/fonts\/[^']+)'\)/g)].map((m) => m[1]);
  assert.ok(urls.length > 0, 'expected local font URLs');
  for (const url of urls) {
    assert.ok(fs.existsSync(path.join(ROOT, 'public', url)), `missing font asset ${url}`);
  }
});

test('reduced-motion support is wired in CSS and React', () => {
  assert.match(globals, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(globals, /animation-duration:\s*0\.01ms\s*!important/);
  assert.ok(globals.includes('scroll-behavior: auto'));

  const layout = read('app/layout.js');
  assert.ok(layout.includes('MotionProvider'), 'layout should wrap content in MotionProvider');
  const provider = read('components/MotionProvider.jsx');
  assert.ok(provider.includes('MotionConfig reducedMotion="user"'));
});

test('focus-visible outline uses the accessible accent token', () => {
  assert.match(globals, /:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--accent-text\)/s);
  assert.match(globals, /:focus-visible\s*\{[^}]*outline-offset:\s*2px/s);
});

test('visible source has no legacy muted grey or sub-12px text sizes', () => {
  const files = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(rel);
      else if (/\.(jsx?|css)$/.test(entry.name)) files.push(rel);
    }
  };
  walk('components');
  walk('app');
  walk('lib');

  const excluded = (rel) =>
    rel.includes('VoiceAgent') ||
    rel.includes('VoiceWidget') ||
    rel.includes('friday-token');

  const offenders = [];
  for (const rel of files) {
    if (excluded(rel)) continue;
    const src = read(rel);
    if (src.includes('#A3A3A3')) offenders.push(`${rel}: legacy #A3A3A3 muted grey`);
    if (/text-\[(9|10|11)px\]/.test(src)) offenders.push(`${rel}: sub-12px Tailwind text size`);
    for (const m of src.matchAll(/(?:fontSize|font-size):\s*['"]?(0\.[0-9]+)rem/g)) {
      if (parseFloat(m[1]) < 0.75) offenders.push(`${rel}: font-size ${m[1]}rem (< 12px)`);
    }
  }
  assert.deepEqual(offenders, []);
});
