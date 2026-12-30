import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { projects, experience } from '../lib/data.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const EXPECTED_PROJECTS = [
  'Cortex-OS',
  'VoyagerAI',
  'ARGUS',
  'AuthoGraph AI',
  'AI Flight Search Telegram Bot',
  'LinkedIn Post Automation (n8n)',
];

const REMOVED_PROJECTS = ['OmniBrief', 'Taxyn', 'FileBuddy'];

test('projects list contains exactly the 6 expected projects', () => {
  assert.deepEqual(projects.map((p) => p.name), EXPECTED_PROJECTS);
});

test('removed projects are absent from project data', () => {
  const raw = readFileSync(join(root, 'lib/data.js'), 'utf8');
  for (const name of REMOVED_PROJECTS) {
    assert.ok(!projects.some((p) => p.name === name), `${name} should be removed`);
    assert.ok(!raw.toLowerCase().includes(name.toLowerCase()), `${name} should not appear in lib/data.js`);
  }
});

test('project names are unique and required fields are present', () => {
  assert.equal(new Set(projects.map((p) => p.name)).size, projects.length);
  for (const p of projects) {
    for (const field of ['name', 'tagline', 'description', 'category', 'image', 'github']) {
      assert.ok(p[field], `${p.name} missing ${field}`);
    }
    assert.ok(Array.isArray(p.tech) && p.tech.length > 0, `${p.name} missing tech`);
  }
});

test('every project image exists locally', () => {
  for (const p of projects) {
    assert.ok(p.image.startsWith('/'), `${p.name} image should be a local public path`);
    assert.ok(existsSync(join(root, 'public', p.image)), `missing file for ${p.name}: public${p.image}`);
  }
});

test('removed project images are deleted', () => {
  for (const file of ['omnibrief.png', 'taxyn.png', 'filebuddy.png']) {
    assert.ok(!existsSync(join(root, 'public/projects', file)), `${file} should be deleted`);
  }
});

test('experience logos are self-hosted and exist locally', () => {
  for (const exp of experience) {
    assert.ok(exp.logoUrl.startsWith('/logos/'), `${exp.company} logo should be local`);
    assert.ok(existsSync(join(root, 'public', exp.logoUrl)), `missing logo file for ${exp.company}`);
  }
});

test('llms-full.txt lists all 6 remaining projects and none of the removed ones', () => {
  const llms = readFileSync(join(root, 'public/llms-full.txt'), 'utf8');
  for (const name of ['Cortex-OS', 'VoyagerAI', 'ARGUS', 'AuthoGraph AI', 'AI Flight Search Telegram Bot', 'LinkedIn Post Automation']) {
    assert.ok(llms.includes(name), `llms-full.txt missing ${name}`);
  }
  for (const name of REMOVED_PROJECTS) {
    assert.ok(!llms.includes(name), `llms-full.txt still mentions ${name}`);
  }
});
