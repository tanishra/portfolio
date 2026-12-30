import { Resend } from 'resend';
import { NextResponse } from 'next/server';
import { validateContact, buildNotificationSubject } from '../../../lib/contact.js';
import { buildNotificationEmailHtml, buildConfirmationEmailHtml } from '../../../lib/contactEmails.js';

// ── Rate limiting: simple in-memory map (resets on cold start)
const rateMap = new Map();
const RATE_LIMIT = 3;       // max requests
const RATE_WINDOW = 60_000; // per 60 seconds
const RATE_MAP_MAX = 500;   // bound memory usage

function pruneRateMap(now) {
  for (const [key, entry] of rateMap) {
    if (now - entry.start > RATE_WINDOW) rateMap.delete(key);
  }
  while (rateMap.size > RATE_MAP_MAX) {
    const oldestKey = rateMap.keys().next().value;
    rateMap.delete(oldestKey);
  }
}

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = rateMap.get(ip);

  if (!entry || now - entry.start > RATE_WINDOW) {
    if (rateMap.size >= RATE_MAP_MAX) pruneRateMap(now);
    rateMap.set(ip, { count: 1, start: now });
    return true;
  }

  if (entry.count >= RATE_LIMIT) return false;

  entry.count += 1;
  return true;
}

export async function POST(request) {
  try {
    // ── Rate limit
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown';

    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: 'Too many requests. Please wait a minute before trying again.' },
        { status: 429 }
      );
    }

    // ── Parse + validate body
    const body = await request.json();
    const website = body?.website;

    // Honeypot: bots fill the invisible field — fake success, send nothing
    if (typeof website === 'string' && website.trim()) {
      return NextResponse.json({ success: true }, { status: 200 });
    }

    const validation = validateContact(body);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const { name, email, message } = validation.values;

    // ── Send email via Resend (to you)
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { data, error } = await resend.emails.send({
      from: 'Tanish Portfolio <contact@tanish.website>',
      to: [process.env.CONTACT_EMAIL || 'tanishrajput9@gmail.com'],
      replyTo: email,
      subject: buildNotificationSubject(name),
      html: buildNotificationEmailHtml({ name, email, message }),
    });

    if (error) {
      console.error('[Resend Error]', error);
      return NextResponse.json(
        { error: 'Failed to send email. Please try again.' },
        { status: 500 }
      );
    }

    // ── Also send a confirmation to the sender (from your domain)
    await resend.emails.send({
      from: 'Tanish Rajput <contact@tanish.website>',
      to: [email],
      subject: "Got your message! I'll be in touch.",
      html: buildConfirmationEmailHtml({ name }),
    });

    return NextResponse.json({ success: true, id: data?.id }, { status: 200 });
  } catch (err) {
    console.error('[Contact API Error]', err);
    return NextResponse.json(
      { error: 'Internal server error.' },
      { status: 500 }
    );
  }
}
