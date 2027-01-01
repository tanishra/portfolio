import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const skillsSource = read('components/Skills.jsx');
const iconRefs = [
  ...new Set(
    [...skillsSource.matchAll(/\$\{ICON_BASE\}\/([a-z0-9-]+\.(?:svg|png))/g)].map((m) => m[1])
  ),
];
const iconDir = path.join(ROOT, 'public/skills');
const localIcons = fs.readdirSync(iconDir).sort();

test('every skill icon referenced in Skills.jsx exists locally and no local icon is left unused', () => {
  assert.ok(iconRefs.length >= 39, `expected at least 39 referenced icons, found ${iconRefs.length}`);
  for (const icon of iconRefs) {
    const file = path.join(iconDir, icon);
    assert.ok(fs.existsSync(file), `missing local skill icon: public/skills/${icon}`);
    assert.ok(fs.statSync(file).size > 100, `icon file looks empty: public/skills/${icon}`);
  }
  for (const icon of localIcons) {
    assert.ok(iconRefs.includes(icon), `unused icon file: public/skills/${icon}`);
  }
});

test('tool orb tooltips use the tool name (no missing .name lookup)', () => {
  assert.ok(
    !skillsSource.includes('TOOLS[bubble.toolName].name'),
    'tooltips must not read TOOLS[...].name (TOOLS entries have no name field)'
  );
  assert.match(skillsSource, /data-name=\{bubble\.toolName\}/);
  assert.match(skillsSource, /showTip\(bubble\.toolName, event\)/);
});

test('LangChain, LangGraph and DeepAgents use their official dark-tile marks', () => {
  assert.match(skillsSource, /DeepAgents:\s*\{\s*icon:\s*`\$\{ICON_BASE\}\/deepagents\.svg`/);
  for (const icon of ['langchain.svg', 'langgraph.svg', 'deepagents.svg']) {
    const svg = read(`public/skills/${icon}`);
    assert.ok(svg.includes('#161F34'), `${icon} should use the official dark tile`);
    assert.ok(svg.includes('#7DC8FF'), `${icon} should use the official light-blue mark`);
  }
});
