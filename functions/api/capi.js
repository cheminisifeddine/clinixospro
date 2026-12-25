/**
 * ClinixOS Pro — Server-Side Meta Conversions API (CAPI) endpoint
 * Route: POST /api/capi
 *
 * Strictly non-blocking in production via `context.waitUntil(...)` with a 3s
 * AbortController timeout so Meta API latency/errors can NEVER slow down or
 * interrupt a doctor's order submission.
 *
 * Required Cloudflare Pages secret:
 *   META_CAPI_TOKEN   (System User / CAPI token for Pixel 3184145215124032)
 * Optional:
 *   META_PIXEL_ID     (defaults to 3184145215124032)
 *
 * Reminder: Migrate off Meta Graph API v21.0 before January 21, 2027.
 */

const DEFAULT_PIXEL_ID = '3184145215124032';
const GRAPH_API_VERSION = 'v21.0';
const ALLOWED_EVENTS = new Set([
  'ViewContent',
  'InitiateCheckout',
  'Purchase',
  'Lead',
  'SubmitApplication',
  'ApplicationStarted',
  'VoiceNoteRecorded',
]);

const NO_STORE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  'CDN-Cache-Control': 'no-store',
};

function jsonRes(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: NO_STORE_HEADERS });
}

async function sha256Hex(str) {
  const clean = String(str || '').trim().toLowerCase();
  if (!clean) return null;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(clean));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function normDzPhone(raw) {
  const ascii = String(raw || '')
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0));
  let d = ascii.replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('00213')) d = d.slice(2);
  else if (d.startsWith('0') && d.length === 10) d = '213' + d.slice(1);
  else if (/^[5-7]\d{8}$/.test(d)) d = '213' + d;
  return /^213[5-7]\d{8}$/.test(d) ? d : '';
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

function splitName(raw) {
  const cleaned = String(raw || '')
    .replace(/^\s*(dr\.?|docteur)\s+/i, '')
    .trim()
    .toLowerCase();
  if (!cleaned) return { fn: '', ln: '' };
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return { fn: parts[0], ln: '' };
  return { fn: parts[0], ln: parts.slice(1).join(' ') };
}

function normWilaya(raw) {
  return String(raw || '')
    .replace(/^\s*\d+\s*[-–—]\s*/, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function normCity(raw) {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function normExternalId(raw) {
  return String(raw || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

async function sendToMeta(pixelId, token, payload) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3000);
  try {
    const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${pixelId}/events?access_token=${encodeURIComponent(token)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    });
    const text = await res.text();
    let body = {};
    try { body = JSON.parse(text); } catch { body = { raw: text.slice(0, 200) }; }
    return { ok: res.ok, status: res.status, events_received: body.events_received || 0 };
  } catch (err) {
    console.error('[CAPI] non-blocking error:', err && err.message ? err.message : String(err));
    return { ok: false, error: 'upstream_timeout_or_error' };
  } finally {
    clearTimeout(timer);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;

  // Lightweight origin guard
  const origin = request.headers.get('Origin') || '';
  if (origin && !/^https:\/\/(www\.)?clinixospro\.com$|^https:\/\/[a-z0-9-]+\.clinixospro\.pages\.dev$|^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(origin)) {
    return jsonRes({ ok: false, error: 'forbidden_origin' }, 403);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonRes({ ok: false, error: 'invalid_json' }, 400);
  }

  const eventName = String(body.event_name || '');
  if (!ALLOWED_EVENTS.has(eventName)) {
    return jsonRes({ ok: false, error: 'unsupported_event' }, 400);
  }

  const eventId = String(body.event_id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (!eventId) {
    return jsonRes({ ok: false, error: 'missing_event_id' }, 400);
  }

  const site = String(body.site || 'pro').toLowerCase();
  const isDental = site === 'dental';
  const isDerma = site === 'derma';
  const isOptique = site === 'optique';
  const isGyneco = site === 'gyneco';
  const isRecrutement = site === 'recrutement';

  const token = isDental
    ? ((env && (env.META_DENTAL_CAPI_TOKEN || env.META_CAPI_TOKEN)) || '')
    : isDerma
      ? ((env && (env.META_DERMA_CAPI_TOKEN || env.META_CAPI_TOKEN)) || '')
      : isOptique
        ? ((env && (env.META_OPTIQUE_CAPI_TOKEN || env.META_CAPI_TOKEN)) || '')
        : isGyneco
          ? ((env && (env.META_GYNECO_CAPI_TOKEN || env.META_CAPI_TOKEN)) || '')
          : isRecrutement
            ? ((env && (env.META_RECRUTEMENT_CAPI_TOKEN || env.META_CAPI_TOKEN)) || '')
            : (env && env.META_CAPI_TOKEN);
  if (!token) {
    console.warn('[CAPI] token not configured; skipping', eventName, eventId);
    return jsonRes({ ok: true, skipped: 'missing_token', event_id: eventId }, 200);
  }

  const pixelId = isDental
    ? ((env && env.META_DENTAL_PIXEL_ID) || '1676469174046374')
    : isDerma
      ? ((env && (env.META_DERMA_PIXEL_ID || env.META_PIXEL_ID)) || DEFAULT_PIXEL_ID)
      : isOptique
        ? ((env && (env.META_OPTIQUE_PIXEL_ID || env.META_PIXEL_ID)) || DEFAULT_PIXEL_ID)
        : isGyneco
          ? ((env && (env.META_GYNECO_PIXEL_ID || env.META_PIXEL_ID)) || DEFAULT_PIXEL_ID)
          : isRecrutement
            ? ((env && (env.META_RECRUTEMENT_PIXEL_ID || env.META_PIXEL_ID)) || DEFAULT_PIXEL_ID)
            : ((env && env.META_PIXEL_ID) || DEFAULT_PIXEL_ID);
  const cookies = parseCookies(request.headers.get('Cookie') || '');
  const clientIp = request.headers.get('CF-Connecting-IP') || '';
  const clientUa = request.headers.get('User-Agent') || '';

  const userData = {};
  if (clientIp) userData.client_ip_address = clientIp;
  if (clientUa) userData.client_user_agent = clientUa;

  const fbp = String(body.fbp || cookies._fbp || '').trim();
  const fbc = String(body.fbc || cookies._fbc || '').trim();
  if (fbp) userData.fbp = fbp.slice(0, 128);
  if (fbc) userData.fbc = fbc.slice(0, 256);

  const phNorm = normDzPhone(body.phone);
  const { fn, ln } = splitName(body.name);
  const stNorm = normWilaya(body.wilaya);
  const ctNorm = normCity(body.city);
  const extNorm = normExternalId(body.external_id);

  const [phHash, fnHash, lnHash, stHash, ctHash, extHash, countryHash] = await Promise.all([
    phNorm ? sha256Hex(phNorm) : Promise.resolve(null),
    fn ? sha256Hex(fn) : Promise.resolve(null),
    ln ? sha256Hex(ln) : Promise.resolve(null),
    stNorm ? sha256Hex(stNorm) : Promise.resolve(null),
    ctNorm ? sha256Hex(ctNorm) : Promise.resolve(null),
    extNorm ? sha256Hex(extNorm) : Promise.resolve(null),
    sha256Hex('dz'),
  ]);

  if (phHash) userData.ph = [phHash];
  if (fnHash) userData.fn = [fnHash];
  if (lnHash) userData.ln = [lnHash];
  if (stHash) userData.st = [stHash];
  if (ctHash) userData.ct = [ctHash];
  if (extHash) userData.external_id = [extHash];
  if (countryHash) userData.country = [countryHash];

  const rawVal = Number(body.value);
  const defaultValue = isDerma ? 29900 : isGyneco ? 24900 : (isDental || isOptique) ? 14900 : 9900;
  const value = Number.isFinite(rawVal) && rawVal > 0 && rawVal <= 1000000 ? Math.round(rawVal) : defaultValue;
  const eventSourceUrl = String(body.event_source_url || 'https://clinixospro.com/').slice(0, 512);

  const brandName = isDental
    ? 'ClinixOS Dental'
    : isDerma
      ? 'ClinixOS Derma & Laser'
      : isOptique
        ? 'ClinixOS Optique'
        : isGyneco
          ? 'ClinixOS Gynéco'
          : 'ClinixOS Pro';
  const contentId = isDental
    ? 'clinixos-dental-usb'
    : isDerma
      ? 'clinixos-derma-v360'
      : isOptique
        ? 'clinixos-optique-3pc'
        : isGyneco
          ? 'clinixos-gyneco-2pc'
          : 'clinixos-pro-usb';
  const contentCategory = isDental
    ? 'Dental Practice Software'
    : isDerma
      ? 'Dermatology & Laser Clinic Software'
      : isOptique
        ? 'Optical Store Management Software'
        : isGyneco
          ? 'Gynecology & Obstetrics Clinic Software'
          : 'Medical Practice Software';
  const customContentName = typeof body.content_name === 'string' && body.content_name.trim()
    ? body.content_name.trim().slice(0, 128)
    : (eventName === 'ViewContent' ? brandName : `${brandName} - Cle USB`);
  const customContentIds = Array.isArray(body.content_ids) && body.content_ids.length > 0
    ? body.content_ids.map((x) => String(x || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)).filter(Boolean)
    : [contentId];
  const customData = isRecrutement
    ? {
        content_name:
          typeof body.content_name === 'string' && body.content_name.trim()
            ? body.content_name.trim().slice(0, 128)
            : 'ClinixOS_Recrutement_Sales_Support',
        content_ids: customContentIds.length ? customContentIds : ['clinixos-recrutement-sales-support'],
        content_type: 'job_application',
        content_category: 'Employment',
      }
    : {
        currency: 'DZD',
        value,
        content_name: customContentName,
        content_ids: customContentIds.length ? customContentIds : [contentId],
        content_type: 'product',
        content_category: contentCategory,
        num_items: 1,
      };

  const capiPayload = {
    data: [
      {
        event_name: eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_id: eventId,
        action_source: 'website',
        event_source_url: eventSourceUrl,
        user_data: userData,
        custom_data: customData,
      },
    ],
  };

  const testCode = String(body.test_event_code || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  if (testCode) {
    capiPayload.test_event_code = testCode;
    const result = await sendToMeta(pixelId, token, capiPayload);
    return jsonRes({ ok: result.ok, test_mode: true, event_id: eventId, events_received: result.events_received || 0 }, 200);
  }

  // Strictly non-blocking in production
  if (typeof context.waitUntil === 'function') {
    context.waitUntil(sendToMeta(pixelId, token, capiPayload));
  } else {
    sendToMeta(pixelId, token, capiPayload).catch(() => {});
  }

  return jsonRes({ ok: true, queued: true, event_id: eventId }, 200);
}

export async function onRequestGet() {
  return jsonRes({ ok: false, error: 'method_not_allowed' }, 405);
}
