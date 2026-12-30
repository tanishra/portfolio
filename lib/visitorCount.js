export const VISITOR_BADGE_URL = 'https://visitor-badge.laobi.icu/badge?page_id=tanishra.portfolio';
export const VISITOR_CACHE_TTL = 5 * 60 * 1000; // serve cached count for 5 minutes
export const VISITOR_FETCH_TIMEOUT = 4000;      // fail fast on slow badge service

/**
 * Extract the visitor count from the badge SVG.
 * The count is the last purely-numeric <text> node in the badge markup.
 * Returns a finite number, or null if no count could be parsed.
 */
export function parseVisitorCount(svg) {
  if (typeof svg !== 'string') return null;
  const matches = [...svg.matchAll(/<text\b[^>]*>([^<]+)<\/text>/g)];
  for (let i = matches.length - 1; i >= 0; i -= 1) {
    const raw = matches[i][1].trim();
    if (!/^[\d,]+$/.test(raw)) continue;
    const count = Number(raw.replace(/,/g, ''));
    if (Number.isFinite(count)) return count;
  }
  return null;
}
