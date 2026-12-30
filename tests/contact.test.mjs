import test from 'node:test';
import assert from 'node:assert/strict';
import { validateContact, buildNotificationSubject } from '../lib/contact.js';
import {
  buildNotificationEmailHtml,
  buildConfirmationEmailHtml,
} from '../lib/contactEmails.js';

const valid = {
  name: '  Alice  ',
  email: '  alice@example.com ',
  message: '  Hello there!  ',
};

test('validateContact accepts and trims valid input', () => {
  const result = validateContact(valid);
  assert.equal(result.ok, true);
  assert.deepEqual(result.values, {
    name: 'Alice',
    email: 'alice@example.com',
    message: 'Hello there!',
  });
});

test('validateContact rejects missing fields', () => {
  for (const body of [{}, null, undefined, { name: 'A' }, { name: 'A', email: 'a@b.co', message: '   ' }]) {
    const result = validateContact(body);
    assert.equal(result.ok, false);
    assert.equal(result.error, 'All fields are required.');
  }
});

test('validateContact rejects invalid email', () => {
  const result = validateContact({ ...valid, email: 'not-an-email' });
  assert.equal(result.ok, false);
  assert.equal(result.error, 'Please provide a valid email address.');
});

test('validateContact enforces length limits', () => {
  assert.equal(validateContact({ ...valid, name: 'a'.repeat(101) }).ok, false);
  assert.equal(validateContact({ ...valid, email: `${'a'.repeat(190)}@example.com` }).ok, false);
  assert.equal(validateContact({ ...valid, message: 'a'.repeat(2001) }).ok, false);
  assert.equal(validateContact({ ...valid, name: 'a'.repeat(100) }).ok, true);
  assert.equal(validateContact({ ...valid, message: 'a'.repeat(2000) }).ok, true);
});

test('buildNotificationSubject sanitizes header injection', () => {
  assert.equal(buildNotificationSubject('Alice\r\nBcc: evil@example.com'), 'New Inquiry: Alice Bcc: evil@example.com');
  assert.equal(buildNotificationSubject('Bob'), 'New Inquiry: Bob');
});

test('notification email escapes name, email, and message', () => {
  const html = buildNotificationEmailHtml({
    name: '<img src=x onerror=alert(1)>',
    email: 'x" onmouseover="alert(2)@example.com',
    message: '<script>alert(3)</script> & <b>bold</b>',
    sentAt: new Date('2026-01-01T00:00:00Z'),
  });

  assert.ok(!html.includes('<img src=x'));
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('<b>bold</b>'));
  assert.ok(!html.includes('onmouseover="alert'));
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(html.includes('x&quot; onmouseover=&quot;alert(2)@example.com'));
  assert.ok(html.includes('&lt;script&gt;alert(3)&lt;/script&gt; &amp; &lt;b&gt;bold&lt;/b&gt;'));
});

test('notification email keeps normal content intact', () => {
  const html = buildNotificationEmailHtml({
    name: 'Alice',
    email: 'alice@example.com',
    message: 'Hi Tanish,\nLove the portfolio!',
    sentAt: new Date('2026-01-01T00:00:00Z'),
  });

  assert.ok(html.includes('>Alice<'));
  assert.ok(html.includes('>alice@example.com<'));
  assert.ok(html.includes('Hi Tanish,\nLove the portfolio!'));
  assert.ok(html.includes('Incoming Shipment'));
});

test('confirmation email escapes the sender name and keeps normal content', () => {
  const evil = buildConfirmationEmailHtml({ name: '<svg onload=alert(1)>' });
  assert.ok(!evil.includes('<svg'));
  assert.ok(evil.includes('&lt;svg onload=alert(1)&gt;'));

  const normal = buildConfirmationEmailHtml({ name: 'Alice' });
  assert.ok(normal.includes('Hey Alice!'));
  assert.ok(normal.includes('Tanish Rajput, AI Engineer'));
});
