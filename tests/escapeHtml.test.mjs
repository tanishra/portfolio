import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, sanitizeHeaderValue } from '../lib/escapeHtml.js';

test('escapeHtml escapes all HTML-sensitive characters', () => {
  assert.equal(
    escapeHtml('<img src="x" onerror=\'alert(1)\'> & more'),
    '&lt;img src=&quot;x&quot; onerror=&#39;alert(1)&#39;&gt; &amp; more'
  );
});

test('escapeHtml handles null/undefined and numbers', () => {
  assert.equal(escapeHtml(null), '');
  assert.equal(escapeHtml(undefined), '');
  assert.equal(escapeHtml(42), '42');
});

test('escapeHtml leaves plain text untouched', () => {
  assert.equal(escapeHtml('Hello, Tanish!'), 'Hello, Tanish!');
});

test('sanitizeHeaderValue strips CR/LF and trims', () => {
  assert.equal(sanitizeHeaderValue('Alice\r\nBcc: evil@example.com'), 'Alice Bcc: evil@example.com');
  assert.equal(sanitizeHeaderValue('  Bob\n'), 'Bob');
  assert.equal(sanitizeHeaderValue(null), '');
});
