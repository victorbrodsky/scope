// The state of a plan is the page's own share payload (the `input` parameter of a share link): gzip + base64url of a small JSON
// object ({ s: schema, v: version, sd: Study design, d: edited fields, ... }). These helpers parse what a client passes, decode the
// payload for summaries (the page itself validates and applies it), and build the public addresses.
import zlib from 'node:zlib';
import crypto from 'node:crypto';

export const SECTION_IDS = {
  studyDesign: 'section-01', inputs: 'section-02', intervals: 'section-03', results: 'section-04', justification: 'section-05',
  limitedSample: 'section-06', glossary: 'section-07', patients: 'section-08', references: 'section-09', safety: 'section-10',
};

export class StateError extends Error {
  constructor(message) { super(message); this.code = 'invalid_state'; }
}

const PAYLOAD_RE = /^[A-Za-z0-9_\-+/=]+$/;

/** Accepts a share link (any address with ?input=...) or the payload alone; returns the payload or null when state is empty. */
export function parseState(state) {
  if (state == null) return null;
  let s = String(state).trim();
  if (!s) return null;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s) || s.startsWith('?') || s.includes('input=')) {
    let u;
    try { u = new URL(s, 'http://placeholder.invalid/'); } catch { throw new StateError('The state is not a valid share link.'); }
    const p = u.searchParams.get('input');
    if (!p) throw new StateError('The share link has no input parameter (the plan). Pass a link made by the Share button or by a SCOPE tool.');
    s = p;
  }
  if (/%[0-9A-Fa-f]{2}/.test(s)) { try { s = decodeURIComponent(s); } catch { /* keep as is */ } }
  s = s.replace(/\s+/g, '');
  if (!PAYLOAD_RE.test(s) || s.length < 16) throw new StateError('The state is neither a SCOPE share link nor its payload (base64url text).');
  return s;
}

/** Decodes a payload to its JSON (for summaries only); null when it cannot be decoded. */
export function decodePayload(payload) {
  if (!payload) return null;
  try {
    const b64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const buf = Buffer.from(b64 + '='.repeat((4 - (b64.length % 4)) % 4), 'base64');
    const json = JSON.parse(zlib.gunzipSync(buf, { maxOutputLength: 8 * 1024 * 1024 }).toString('utf8'));
    return json && typeof json === 'object' ? json : null;
  } catch { return null; }
}

/** The share link on the public calculator address, and the same link opened at each section. */
export function publicUrls(baseUrl, payload, extra = {}) {
  const mk = (hash, params = {}) => {
    const u = new URL(baseUrl);
    if (payload) u.searchParams.set('input', payload);
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
    if (hash) u.hash = hash;
    return u.toString();
  };
  const shareUrl = mk('', extra);
  const sectionUrls = {};
  for (const [k, id] of Object.entries(SECTION_IDS)) sectionUrls[k] = mk(id, extra);
  return { shareUrl, sectionUrls, mk };
}

/** JSON with sorted keys, so equal arguments give equal keys whatever their order. */
export function stableStringify(v) {
  if (v === undefined) return 'null';
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(stableStringify).join(',') + ']';
  return '{' + Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => JSON.stringify(k) + ':' + stableStringify(v[k])).join(',') + '}';
}

export function callKey(parts) {
  return crypto.createHash('sha256').update(stableStringify(parts)).digest('hex');
}
