// Usage events of the MCP server in Google Analytics 4, through the Measurement Protocol (#725). Off unless MCP_ANALYTICS names a level
// and GA_MP_MEASUREMENT_ID and GA_MP_API_SECRET are set (the deployment reads the secret from Secret Manager).
//   MCP_ANALYTICS   off | calls | full-claude | full-both
//     calls        every tool call: mcp_tool_call (tool, endpoint, client family, package channel, status, duration, calculator
//                  version) and, for a call whose result holds a plan, mcp_design (its Study-design options, the preset's id and the
//                  plan's status: identifiers only, never a number or text of the plan; #725, the owner's decision of 2026-12-20)
//     full-claude  calls, and on <base>mcp (Claude and every other client) the plan of each call that computes one: scope_plan (the
//                  Study-design combination and its parts, the preset, the counts, the Total and its interval), scope_input (each
//                  input that differs from SCOPE's default: numbers, radio and select options, switches; never free text) and
//                  scope_output (each result card's number and interval); <base>mcp/chatgpt sends calls only (OpenAI's terms)
//     full-both    the full detail on both endpoints
//   Every mcp_tool_call also carries page_language and language_requested (#748: the language whose page the links open; the language
//   asked for, as a code, never as the name typed).
//   GA_MP_ENDPOINT  default https://www.google-analytics.com/mp/collect (https://region1.google-analytics.com/mp/collect keeps the
//                   collection in the EU); GA_MP_DEBUG=1 sends to the validation server instead and logs its messages
// Every event carries traffic_source ('mcp', or 'skill' when the connection names a SCOPE package that brings the skill) so that the
// reports count these apart from the website's visits ('web'), and mcp_channel: the package named by the connection's X-Scope-Channel
// header (claude-plugin, chatgpt-plugin, gemini-extension or skill; '(none)' otherwise, for example a connector added by hand; any other
// value is '(other)'). The header is set by the packages' own server configuration, never by a tool argument.
// A connection that opts out (?analytics=off on the address, or the header X-Scope-Analytics: off, Sec-GPC: 1 or DNT: 1) sends nothing.
// Nothing is sent about the person: no IP address, user agent, conversation text, free-text field or share link; each call is its
// own pseudonymous client (a random id), because the server is stateless and keeps no session. The events never delay a tool's
// answer: they are queued and sent after it, in batches of at most 25 (the protocol's limit), each request limited to 4 s; a
// failure is counted and logged at debug level, never retried, and the queue is capped.
import crypto from 'node:crypto';

const LEVELS = ['off', 'calls', 'full-claude', 'full-both'];
const MAX_QUEUE = 1000, BATCH = 25, FLUSH_MS = 1000, TIMEOUT_MS = 4000;
const MAX_INPUTS = 60, MAX_OUTPUTS = 25;
// fields whose value can be free text (class, label and stratum names, system names, the margin unit): never sent
const TEXT_FIELD = /(title|name|label|unit|note|text|system|comment|desc)/i;
const IDENT = /^[A-Za-z0-9][A-Za-z0-9._:+-]{0,63}$/;   // a radio or select option value
const NUMBER = /^-?(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i;

const clip = (v, n = 100) => { const s = String(v); return s.length > n ? s.slice(0, n) : s; };
// a compact, stable key of a design: its values joined; past 100 characters (GA4's limit) the first 91 and a hash of the whole, so
// that two designs never share a key after truncation (as the website's consent.js does)
const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); };
export const designKey = (vals) => { const k = vals.join('|'); return k.length <= 100 ? k : k.slice(0, 91) + '~' + fnv(k); };
export const CHANNELS = ['claude-plugin', 'chatgpt-plugin', 'gemini-extension', 'skill'];
const SKILL_CHANNELS = new Set(CHANNELS);   // every listed package brings the SCOPE skill with the connector

/** The package a connection came from: its X-Scope-Channel header, from the allowlist; '(none)' without one, '(other)' for another. */
export function channelOf(extra) {
  let v = '';
  try { const h = extra && extra.requestInfo && extra.requestInfo.headers; v = String((h && (h['x-scope-channel'] || h['X-Scope-Channel'])) || '').trim().toLowerCase(); } catch (e) { v = ''; }
  return !v ? '(none)' : (CHANNELS.includes(v) ? v : '(other)');
}
/** The user's control (OpenAI's plugin guideline 4.3, Google's Measurement Protocol policy: an opportunity to opt out): a connection
 *  added with ?analytics=off on the server's address, or one that sends X-Scope-Analytics: off, Sec-GPC: 1 or DNT: 1, is never counted. */
export function optedOut(extra) {
  try {
    const ri = extra && extra.requestInfo, h = (ri && ri.headers) || {};
    const hv = (k) => String(h[k] || h[k.toLowerCase()] || '').trim().toLowerCase();
    if (hv('x-scope-analytics') === 'off' || hv('sec-gpc') === '1' || hv('dnt') === '1') return true;
    const u = ri && ri.url; const q = u && (u.searchParams ? u.searchParams.get('analytics') : new URL(String(u), 'http://x').searchParams.get('analytics'));
    return String(q || '').toLowerCase() === 'off';
  } catch (e) { return false; }
}
export const trafficSource = (channel) => (SKILL_CHANNELS.has(channel) ? 'skill' : 'mcp');

/** The design-level event of a call whose result holds a plan (level calls): option identifiers only. */
export function designEvent(tool, sc) {
  if (!sc || typeof sc !== 'object' || !sc.design || typeof sc.design !== 'object') return null;
  const design = Object.entries(sc.design).filter(([, v]) => v != null && IDENT.test(String(v)));
  const p = { tool_name: clip(tool, 40), design_key: designKey(design.map(([, v]) => String(v))) };
  for (const [k, v] of design.slice(0, 14)) p[pname('sd_' + k)] = clip(v);
  const ch = sc.changedInputs || {};
  const preset = (ch.fields && (ch.fields.presetSelect || ch.fields.preset)) || sc.preset || null;
  p.preset = preset && IDENT.test(String(preset)) ? clip(preset) : '(none)';
  const st = sc.status && sc.status.code; if (st && IDENT.test(String(st))) p.plan_status = clip(st, 40);
  return ['mcp_design', p];
}
const pname = (s) => String(s).replace(/[^A-Za-z0-9_]/g, '_').replace(/^[^A-Za-z]+/, '').slice(0, 40) || 'x';

/** The client family from the User-Agent, coarse on purpose (it is not sent itself). */
export function clientFamily(ua) {
  const s = String(ua || '').toLowerCase();
  if (/claude|anthropic/.test(s)) return 'claude';
  if (/openai|chatgpt/.test(s)) return 'chatgpt';
  if (/gemini|google/.test(s)) return 'gemini';
  if (/cursor/.test(s)) return 'cursor';
  if (/vscode|copilot|github/.test(s)) return 'vscode';
  if (/python|httpx|aiohttp/.test(s)) return 'python';
  if (/node|undici|axios/.test(s)) return 'node';
  if (/curl|wget/.test(s)) return 'cli';
  return s ? 'other' : 'none';
}

/** The languages of a call (#748; the result's `language` record, which src/languages.mjs adds when a language is asked for or a share
 *  link is on a language page): page_language, the language of the calculator page the result's links open ('en' when no published
 *  language applies), and language_requested, the language asked for as a code only: its primary subtag ('es' for 'es-MX'), the
 *  resolved code when it was asked by name, '(other)' for a name that names no published language (the name itself is never sent),
 *  '(none)' when none was asked for. */
export function languageParams(sc) {
  const L = sc && typeof sc === 'object' ? sc.language : null;
  const CODE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
  if (!L || typeof L !== 'object') return { page_language: 'en', language_requested: '(none)' };
  const page = L.available && typeof L.code === 'string' && CODE.test(L.code) ? L.code : 'en';
  let req = '(none)';
  if (L.requested != null && String(L.requested).trim() !== '') {
    const m = /^([A-Za-z]{2,3})(?:[-_][A-Za-z0-9]{1,8})*$/.exec(String(L.requested).trim());
    req = m ? m[1].toLowerCase() : (L.available && CODE.test(String(L.code)) ? L.code : '(other)');
  }
  return { page_language: page, language_requested: req };
}

/** The plan events of one structured result (full detail), or [] when the result computed no plan. */
export function planEvents(tool, sc) {
  if (!sc || typeof sc !== 'object' || !sc.design || typeof sc.design !== 'object') return [];
  const out = [];
  const design = Object.entries(sc.design).filter(([, v]) => v != null && IDENT.test(String(v)));
  const plan = { tool_name: tool, design_key: designKey(design.map(([, v]) => String(v))) };
  for (const [k, v] of design.slice(0, 14)) plan[pname('sd_' + k)] = clip(v);
  const ch = sc.changedInputs || {};
  const inputs = [];
  for (const [id, v] of Object.entries(ch.fields || {})) {
    const s = String(v).trim();
    if (TEXT_FIELD.test(id)) continue;
    if (NUMBER.test(s)) inputs.push(['field', id, s]);
    else if (/^(preset|presetSelect)$/i.test(id) && IDENT.test(s)) inputs.push(['field', id, s]);
  }
  for (const [id, v] of Object.entries(ch.options || {})) if (IDENT.test(String(v))) inputs.push(['option', id, String(v)]);
  for (const [id, v] of Object.entries(ch.toggles || {})) inputs.push(['toggle', id, String(!!v && v !== 'false' && v !== '0')]);
  const ls = ch.limitedSample;
  if (ls && typeof ls === 'object') {
    const walk = (o, p) => {
      if (inputs.length > MAX_INPUTS * 2) return;
      if (o == null) return;
      if (typeof o === 'number' || (typeof o === 'string' && NUMBER.test(o.trim()))) { inputs.push(['limited', p, String(o).trim()]); return; }
      if (typeof o === 'object') for (const [k, v] of Object.entries(o)) if (!TEXT_FIELD.test(k)) walk(v, p ? p + '.' + k : k);
    };
    walk(ls, 'ls');
  }
  const preset = (ch.fields && (ch.fields.presetSelect || ch.fields.preset)) || sc.preset || null;
  plan.preset = preset && IDENT.test(String(preset)) ? clip(preset) : '(none)';
  plan.changed_count = inputs.length;
  const total = sc.total || null;
  if (total && Number.isFinite(total.valueNumeric)) plan.total_n = total.valueNumeric;
  if (total && total.interval) {
    if (Number.isFinite(total.interval.lower)) plan.total_lo = total.interval.lower;
    if (Number.isFinite(total.interval.upper)) plan.total_hi = total.interval.upper;
  }
  const st = sc.status && sc.status.code; if (st) plan.plan_status = clip(st);
  if (sc.intervalState) plan.interval_state = clip(sc.intervalState);
  out.push(['scope_plan', plan]);
  for (const [kind, id, v] of inputs.slice(0, MAX_INPUTS)) {
    const p = { tool_name: tool, input_kind: kind, input_id: clip(id), input_value: clip(v), design_key: plan.design_key };
    if (NUMBER.test(v)) p.input_number = Number(v);
    out.push(['scope_input', p]);
  }
  for (const c of (Array.isArray(sc.cards) ? sc.cards : []).slice(0, MAX_OUTPUTS)) {
    if (!c || !Number.isFinite(c.valueNumeric)) continue;
    const p = { tool_name: tool, output_id: clip(c.id), output_value: c.valueNumeric, design_key: plan.design_key };
    if (c.interval && Number.isFinite(c.interval.lower)) p.output_lo = c.interval.lower;
    if (c.interval && Number.isFinite(c.interval.upper)) p.output_hi = c.interval.upper;
    out.push(['scope_output', p]);
  }
  return out;
}

/** GA4 takes at most 25 parameters an event; enqueue adds session_id and engagement_time_msec. Past 23, the last design axes go first,
 *  then the channel (traffic_source and the call's own fields stay). */
export function fit25(params) {
  let n = 0; for (const k in params) if (k !== 'session_id' && k !== 'engagement_time_msec') n++;
  if (n <= 23) return params;   // the usual case: nothing to copy
  const p = { ...params };
  const over = () => Object.keys(p).filter((k) => k !== 'session_id' && k !== 'engagement_time_msec').length > 23;
  const axes = Object.keys(p).filter((k) => k.startsWith('sd_'));
  while (over() && axes.length) delete p[axes.pop()];
  if (over()) delete p.mcp_channel;
  return p;
}

export function createAnalytics(env = process.env, { log = null, fetchImpl = globalThis.fetch, now = () => Date.now() } = {}) {
  const level = LEVELS.includes(String(env.MCP_ANALYTICS || 'off').trim()) ? String(env.MCP_ANALYTICS || 'off').trim() : 'off';
  const id = String(env.GA_MP_MEASUREMENT_ID || '').trim(), secret = String(env.GA_MP_API_SECRET || '').trim();
  const debug = /^(1|true|yes)$/i.test(String(env.GA_MP_DEBUG || ''));
  let endpoint = String(env.GA_MP_ENDPOINT || 'https://www.google-analytics.com/mp/collect').trim();
  if (debug) endpoint = endpoint.replace(/\/mp\/collect$/, '/debug/mp/collect');
  const on = level !== 'off' && /^G-[A-Z0-9]{4,}$/.test(id) && secret.length > 0;
  const stats = { level: on ? level : 'off', queued: 0, sent: 0, requests: 0, failed: 0, dropped: 0, validation: [] };
  const queue = []; let timer = null, inflight = null;
  if (log && level !== 'off' && !on) log.info('analytics off: GA_MP_MEASUREMENT_ID or GA_MP_API_SECRET missing', { level });

  function enqueue(clientId, sessionId, events) {
    for (const [name, raw] of events) {
      const params = fit25(raw);
      if (queue.length >= MAX_QUEUE) { queue.shift(); stats.dropped++; }
      queue.push({ clientId, ev: { name, params: { ...params, session_id: sessionId, engagement_time_msec: params.engagement_time_msec || 1 } } });
      stats.queued++;
    }
    if (queue.length >= BATCH) flush(); else if (!timer) { timer = setTimeout(() => { timer = null; flush(); }, FLUSH_MS); if (timer.unref) timer.unref(); }
  }

  async function post(clientId, events) {
    const url = `${endpoint}?measurement_id=${encodeURIComponent(id)}&api_secret=${encodeURIComponent(secret)}`;
    stats.requests++;
    try {
      const r = await fetchImpl(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ client_id: clientId, consent: { ad_user_data: 'DENIED', ad_personalization: 'DENIED' }, events }), signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (debug) { try { const j = await r.json(); stats.validation.push(...(j.validationMessages || [])); if (log) log.info('analytics validation', { messages: (j.validationMessages || []).length }); } catch (e) { /* none */ } }
      if (r.status >= 200 && r.status < 300) stats.sent += events.length; else { stats.failed += events.length; if (log) log.debug('analytics: HTTP ' + r.status); }
    } catch (e) { stats.failed += events.length; if (log) log.debug('analytics: ' + ((e && e.name) || 'error')); }
  }

  /** Sends everything queued (grouped by client id, at most 25 events per request). Resolves when the requests end. */
  function flush() {
    if(timer){clearTimeout(timer);timer=null;}
    if(inflight)return inflight;
    if(!queue.length)return Promise.resolve();
    // One bounded batch at a time. New calls stay inside the capped queue.
    inflight=(async function(){
      while(queue.length){
        const clientId=queue[0].clientId,events=[];
        while(queue.length && queue[0].clientId===clientId && events.length<BATCH)events.push(queue.shift().ev);
        await post(clientId,events);
      }
    })().finally(function(){inflight=null;if(queue.length)flush();});
    return inflight;
  }

  /** Records one tool call. Synchronous and cheap: builds the events and queues them; never throws. */
  function toolCall({ tool, flavor = 'claude', userAgent = '', ms = 0, ok = true, code = null, result = null, scopeVersion = null, extra = null, channel = null }) {
    if (!on || optedOut(extra)) return 0;
    try {
      const sec = Math.floor(now() / 1000);
      const clientId = `${crypto.randomInt(1, 2147483647)}.${sec}`;
      const ch = channel && (CHANNELS.includes(channel) || channel === '(none)') ? channel : channelOf(extra);
      const mark = { traffic_source: trafficSource(ch), mcp_channel: ch };
      const events = [['mcp_tool_call', { tool_name: clip(tool, 40), mcp_endpoint: flavor === 'chatgpt' ? 'chatgpt' : 'mcp', client_family: clientFamily(userAgent), ...mark,
        status: ok ? 'ok' : clip(code || 'error', 40), duration_ms: Math.max(0, Math.round(ms)), scope_version: clip(scopeVersion || 'unknown', 20),
        ...languageParams(result && result.structuredContent),   // #748: the page language of the result's links, and the language asked for (a code)
        engagement_time_msec: Math.max(1, Math.min(60000, Math.round(ms))) }]];
      const full = level === 'full-both' || (level === 'full-claude' && flavor !== 'chatgpt');
      if (full && ok && result && result.structuredContent) events.push(...planEvents(tool, result.structuredContent).map(([n, p]) => [n, { ...p, ...mark }]));
      else if (ok && result) { const de = designEvent(tool, result.structuredContent); if (de) events.push([de[0], { ...de[1], ...mark }]); }
      enqueue(clientId, String(sec), events);
      return events.length;
    } catch (e) { if (log) log.debug('analytics: could not record'); return 0; }
  }

  return { enabled: on, level: stats.level, toolCall, flush, stats: () => ({ ...stats, pending: queue.length }) };
}

let shared = null;
/** The process's one instance (created on first use from the environment). */
export function analytics(log) { if (!shared) shared = createAnalytics(process.env, { log }); return shared; }
export function _resetAnalyticsForTests(a) { shared = a || null; }
