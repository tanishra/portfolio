import test from 'node:test';
import assert from 'node:assert/strict';
import { parseVisitorCount } from '../lib/visitorCount.js';

const SAMPLE_BADGE = `<svg height="20" width="80.6" xmlns="http://www.w3.org/2000/svg"><g fill="#fff" font-family="DejaVu Sans,Verdana,Geneva,sans-serif" font-size="110" text-anchor="middle"><text fill="#010101" fill-opacity=".3" lengthAdjust="spacing" textLength="396.0" transform="scale(0.1)" x="258.0" y="150">visitors</text><text lengthAdjust="spacing" textLength="396.0" transform="scale(0.1)" x="258.0" y="140">visitors</text><text fill="#010101" fill-opacity=".3" lengthAdjust="spacing" textLength="210.0" transform="scale(0.1)" x="641.0" y="150">1,925</text><text lengthAdjust="spacing" textLength="210.0" transform="scale(0.1)" x="641.0" y="140">1,925</text></g></svg>`;

test('parseVisitorCount extracts the last numeric text node as a number', () => {
  assert.equal(parseVisitorCount(SAMPLE_BADGE), 1925);
});

test('parseVisitorCount handles zero', () => {
  assert.equal(parseVisitorCount('<svg><text>visitors</text><text>0</text></svg>'), 0);
});

test('parseVisitorCount returns null when no numeric count is present', () => {
  assert.equal(parseVisitorCount('<svg><text>visitors</text><text>error</text></svg>'), null);
  assert.equal(parseVisitorCount('<svg></svg>'), null);
  assert.equal(parseVisitorCount(''), null);
  assert.equal(parseVisitorCount(null), null);
});
