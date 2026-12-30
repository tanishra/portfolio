import { NextResponse } from 'next/server';
import {
  VISITOR_BADGE_URL,
  VISITOR_CACHE_TTL,
  VISITOR_FETCH_TIMEOUT,
  parseVisitorCount,
} from '../../../lib/visitorCount.js';

export const dynamic = 'force-dynamic';

let cached = null; // { count, timestamp }

async function fetchVisitorCount() {
  const res = await fetch(VISITOR_BADGE_URL, {
    method: 'GET',
    headers: {
      Accept: 'image/svg+xml,text/plain,*/*',
      'User-Agent': 'tanish-portfolio-visitor-counter',
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(VISITOR_FETCH_TIMEOUT),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Badge counter request failed: ${res.status} ${body}`);
  }

  const svg = await res.text();
  const count = parseVisitorCount(svg);

  if (count === null) {
    throw new Error('Badge counter response did not include a numeric count');
  }

  return count;
}

async function getVisitorCount() {
  if (cached && Date.now() - cached.timestamp < VISITOR_CACHE_TTL) {
    return cached.count;
  }

  try {
    const count = await fetchVisitorCount();
    cached = { count, timestamp: Date.now() };
    return count;
  } catch (err) {
    // Badge service is down/slow: fall back to the last known count if we have one.
    if (cached) return cached.count;
    throw err;
  }
}

export async function POST() {
  try {
    const count = await getVisitorCount();
    return NextResponse.json({ count });
  } catch (err) {
    console.error('[Visitor Counter Error]:', err.message);
    return NextResponse.json(
      { error: 'Visitor counter unavailable' },
      { status: 503 }
    );
  }
}

export async function GET() {
  return POST();
}
