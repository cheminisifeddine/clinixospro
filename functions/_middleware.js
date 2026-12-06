/**
 * Pass-through middleware for Cloudflare Pages.
 *
 * Static marketing pages (/, /index.html, /legal.html, /merci.html) now rely
 * on `_headers` short edge caching (`max-age=300, s-maxage=3600, SWR`) so
 * Cloudflare's edge serves cached HTML (`cf-cache-status: HIT`) for sub-0.2s
 * mobile TTFB in Algeria. API, admin, and trial routes remain strictly no-store.
 */
export async function onRequest(context) {
  return context.next();
}
