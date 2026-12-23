#!/usr/bin/env node
// #756: which missing addresses of the site are asked for, and by whom: a report from the hosting request logs (server side). Google
// Analytics cannot see robots, other agents or scripted probing (they rarely run the page's scripts and never consent, and GA drops
// known bots), so this reads the requests themselves. It needs Firebase Hosting's Cloud Logging integration (turned on once in the
// Firebase console: Project settings > Integrations > Cloud Logging > Link), and gcloud signed in with read access to the logs
// (roles/logging.viewer). It changes nothing on the project.
//
//   node report-404.mjs --project <id> [--since 7d | --from <ISO time> [--to <ISO time>]] [--format md|csv] [--out <file>]
//                       [--include-ips] [--top 40] [--limit 50000] [--burst 20] [--burst-window 60] [--site samplesize.org]
//   node report-404.mjs --from-file <gcloud logging read --format=json output, or one entry per line> [the same options]
//
// What it reads: gcloud logging read 'resource.type="firebase_domain" AND logName:"webrequests" AND httpRequest.status=404 AND
// timestamp>="<from>"[ AND timestamp<"<to>"]' --project=<id> --format=json --order=asc --limit=<limit>.
// What it reports, grouped by path (the path only: a query string is never shown):
//   people     a browser's user agent and a referrer: "broken links on this site" (the referrer is one of our pages, shown by its
//              path) and "from other sites" (the referrer's origin only); a browser without a referrer is listed apart (typed,
//              a bookmark, or a script that poses as a browser)
//   crawlers   known search engines, AI crawlers, link previews and monitors, by name
//   probes     scripted probing: common attack paths (/wp-admin, /.env, /.git, /phpmyadmin, ...), suspicious patterns (path
//              traversal, encoded nulls, script files the site does not have), command-line clients, and bursts (at least --burst
//              requests for missing addresses from one address within --burst-window seconds)
//   other      the rest, with a shortened user agent
// IP addresses are shown truncated (IPv4 /24, IPv6 /48) unless --include-ips (for security work: keep that report private).
// Exit status: 0, or 1 on a problem (gcloud missing or failing, a bad argument, an unreadable file).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// ---- classification ---------------------------------------------------------------------------------------------------------------
export const PROBE_PATHS = [
  [/(^|\/)wp-(admin|login|content|includes|json|config)|(^|\/)xmlrpc\.php|wlwmanifest\.xml/i, 'WordPress'],
  [/(^|\/)\.(env|git|svn|hg|aws|ssh|docker|npmrc|htpasswd|htaccess|DS_Store|vscode|idea)(\/|$|[._-])/i, 'hidden files'],
  [/phpmyadmin|(^|\/)pma(\/|$)|(^|\/)(myadmin|mysql|sqladmin|dbadmin|adminer)(\.php)?(\/|$)/i, 'database admin'],
  [/(^|\/)(admin|administrator|manager|console|cpanel|webadmin|user\/login|login\.action|setup\.cgi|boaform|HNAP1|cgi-bin)(\/|$|\.)/i, 'admin and router panels'],
  [/(^|\/)(actuator|jolokia|solr|telescope|_ignition|debug|server-status|server-info|metrics|api\/v\d+\/pods|owa|ecp|autodiscover|remote\/login|vpn|global-protect|sslvpn)(\/|$|\.)/i, 'application and VPN consoles'],
  [/vendor\/phpunit|eval-stdin\.php|think\\?app|invokefunction|shell|cmd=|(^|\/)(config|configuration|settings|credentials|secrets?)\.(json|ya?ml|php|ini|bak|old)$/i, 'exploit and configuration files'],
  [/\.(php\d?|asp|aspx|jsp|cgi|pl|sql|bak|old|orig|swp|tar|tgz|gz|zip|rar|7z|db|sqlite|log|ini|conf)$/i, 'script, backup and archive files'],
  [/\.\.\/|\.\.%2f|%2e%2e|%00|%0a|%0d|\/etc\/passwd|win\.ini|<script|%3cscript/i, 'traversal or injection'],
];
const SCRIPTED_UA = /^$|^-$|curl|wget|python|aiohttp|httpx|go-http-client|okhttp|java\/|libwww|lwp::|perl|ruby|php\/|node-fetch|axios|undici|scrapy|zgrab|masscan|nmap|nikto|sqlmap|nuclei|httpie|postman|insomnia|wpscan|dirbuster|gobuster|ffuf|feroxbuster|censys|shodan|expanse|internet-measurement|l9explore|l9tcpid|fuzz|scan/i;
export const CRAWLERS = [
  ['Googlebot', /googlebot|google-inspectiontool|googleother|storebot-google|adsbot-google|mediapartners-google|apis-google/i],
  ['Bingbot', /bingbot|bingpreview|msnbot|adidxbot/i], ['Yandex', /yandex/i], ['Baidu', /baiduspider/i], ['DuckDuckBot', /duckduckbot|duckassistbot/i],
  ['Applebot', /applebot/i], ['Seznam', /seznambot/i], ['Naver', /yeti\//i], ['Sogou', /sogou/i], ['Qwant', /qwantify|qwantbot/i],
  ['GPTBot / OpenAI', /gptbot|oai-searchbot|chatgpt-user/i], ['ClaudeBot / Anthropic', /claudebot|claude-user|claude-searchbot|anthropic-ai/i],
  ['PerplexityBot', /perplexity/i], ['Common Crawl', /ccbot/i], ['Bytespider', /bytespider/i], ['Amazonbot', /amazonbot/i], ['Meta', /meta-externalagent|facebookexternalhit|facebookbot|facebot/i],
  ['Ahrefs', /ahrefs/i], ['Semrush', /semrush/i], ['Majestic', /mj12bot/i], ['DotBot', /dotbot/i], ['PetalBot', /petalbot/i], ['DataForSEO', /dataforseo/i],
  ['Link previews', /twitterbot|linkedinbot|slackbot|discordbot|telegrambot|whatsapp|skypeuripreview|embedly|pinterest|redditbot|mastodon/i],
  ['Monitors and validators', /uptimerobot|pingdom|statuscake|site24x7|checkly|better ?uptime|lighthouse|pagespeed|w3c_validator|validator\.nu|archive\.org_bot|ia_archiver/i],
  ['Other crawlers', /bot\b|bot\/|crawler|spider|slurp|crawl/i],
];
const BROWSER_UA = /^Mozilla\/5\.0 .*(Chrome|Chromium|CriOS|Firefox|FxiOS|Safari|Edg|OPR|SamsungBrowser)\//;

export function probeReason(p) { for (const [rx, why] of PROBE_PATHS) if (rx.test(p)) return why; return null; }
export function crawlerName(ua) { for (const [n, rx] of CRAWLERS) if (rx.test(ua || '')) return n; return null; }

/** IPv4 to its /24, IPv6 to its /48; anything else shortened. */
export function truncateIp(ip) {
  const s = String(ip || '');
  let m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.\d{1,3}$/.exec(s);
  if (m) return `${m[1]}.${m[2]}.${m[3]}.0/24`;
  if (s.includes(':')) {
    const full = s.includes('::') ? (() => { const [a, b] = s.split('::'); const A = a ? a.split(':') : [], B2 = b ? b.split(':') : []; return [...A, ...Array(8 - A.length - B2.length).fill('0'), ...B2]; })() : s.split(':');
    return full.slice(0, 3).map((x) => x.replace(/^0+(?=.)/, '').toLowerCase()).join(':') + '::/48';
  }
  return s ? s.slice(0, 4) + '…' : '';
}

/** A log entry (Firebase Hosting's webrequests in Cloud Logging) as a request: path (no query), method, user agent, address, referrer. */
export function toRequest(e) {
  const h = e.httpRequest || {}, j = e.jsonPayload || {};
  let u = null; try { u = new URL(h.requestUrl, 'https://' + (j.hostname || 'invalid')); } catch (x) { /* kept null */ }
  let ref = null; try { ref = h.referer ? new URL(h.referer) : null; } catch (x) { ref = null; }
  return { time: e.timestamp || e.receiveTimestamp || '', status: +h.status || 0, method: String(h.requestMethod || 'GET').toUpperCase(),
    host: u ? u.hostname : (j.hostname || ''), path: u ? u.pathname : String(h.requestUrl || '').split(/[?#]/)[0], ua: String(h.userAgent || ''),
    ip: String(h.remoteIp || ''), country: j.remoteIpCountry || '', referer: ref };
}

/** Each request's category and detail; bursts are found per address over the whole window. */
export function classify(reqs, { site = 'samplesize.org', burst = 20, burstWindow = 60 } = {}) {
  const byIp = new Map();
  for (const r of reqs) { if (!byIp.has(r.ip)) byIp.set(r.ip, []); byIp.get(r.ip).push(Date.parse(r.time) || 0); }
  const bursty = new Set();
  for (const [ip, ts] of byIp) {
    if (!ip || ts.length < burst) continue;
    ts.sort((a, b) => a - b);
    for (let i = 0, j = 0; j < ts.length; j++) { while (ts[j] - ts[i] > burstWindow * 1000) i++; if (j - i + 1 >= burst) { bursty.add(ip); break; } }
  }
  const own = (h) => h === site || h === 'www.' + site;
  return reqs.map((r) => {
    const why = probeReason(r.path), crawler = crawlerName(r.ua), browser = BROWSER_UA.test(r.ua) && !crawler;
    let cat, detail;
    if (why) { cat = 'probe'; detail = why; }
    else if (bursty.has(r.ip)) { cat = 'probe'; detail = `burst (${burst}+ in ${burstWindow} s from one address)`; }
    else if (crawler) { cat = 'crawler'; detail = crawler; }
    else if (SCRIPTED_UA.test(r.ua)) { cat = 'probe'; detail = 'command-line or scanning client'; }
    else if (!/^(GET|HEAD)$/.test(r.method)) { cat = 'probe'; detail = `${r.method} to a missing address`; }
    else if (browser && r.referer && own(r.referer.hostname)) { cat = 'people-internal'; detail = r.referer.pathname; }
    else if (browser && r.referer) { cat = 'people-external'; detail = r.referer.origin; }
    else if (browser) { cat = 'browser-no-referrer'; detail = ''; }
    else { cat = 'other'; detail = r.ua.slice(0, 80); }
    return { ...r, cat, detail, burst: bursty.has(r.ip) };
  });
}

// ---- the report -------------------------------------------------------------------------------------------------------------------
const SECTIONS = [
  ['people-internal', 'Broken links on this site', 'a browser that came from one of our own pages: fix the link on the page named'],
  ['people-external', 'People from other sites', 'a browser that came from another site (its origin only): an old or mistyped link there'],
  ['browser-no-referrer', 'Browsers without a referrer', 'typed, a bookmark, an app, or a script that poses as a browser'],
  ['crawler', 'Known crawlers', 'search engines, AI crawlers, link previews and monitors'],
  ['probe', 'Scripted probes', 'attack paths, suspicious patterns, command-line clients and bursts: nothing to fix on the site unless a path exists'],
  ['other', 'Other', 'anything else (shortened user agent)'],
];
const code = (s, max = 120) => '`' + String(s).replace(/`/g, "'").replace(/[\r\n\t]/g, ' ').slice(0, max) + (String(s).length > max ? '…' : '') + '`';
const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/[\r\n]/g, ' ');

export function summarize(rows, { includeIps = false, top = 40 } = {}) {
  const ipOf = (ip) => (includeIps ? ip : truncateIp(ip));
  const groups = new Map();
  for (const r of rows) {
    const k = r.cat + '\u0000' + r.path + '\u0000' + (r.cat === 'other' || r.cat === 'browser-no-referrer' ? '' : r.detail);
    if (!groups.has(k)) groups.set(k, { cat: r.cat, path: r.path, detail: r.detail, count: 0, sources: new Set(), first: r.time, last: r.time, countries: new Map(), uas: new Map() });
    const g = groups.get(k);
    g.count++; g.sources.add(ipOf(r.ip)); if (r.time < g.first) g.first = r.time; if (r.time > g.last) g.last = r.time;
    if (r.country) g.countries.set(r.country, (g.countries.get(r.country) || 0) + 1);
    if (r.cat === 'other') g.uas.set(r.detail, (g.uas.get(r.detail) || 0) + 1);
  }
  const sources = new Map();
  for (const r of rows.filter((x) => x.cat === 'probe')) {
    const s = ipOf(r.ip);
    if (!sources.has(s)) sources.set(s, { source: s, count: 0, paths: new Set(), first: r.time, last: r.time, burst: false, country: r.country });
    const x = sources.get(s); x.count++; x.paths.add(r.path); if (r.time < x.first) x.first = r.time; if (r.time > x.last) x.last = r.time; x.burst = x.burst || r.burst;
  }
  const counts = Object.fromEntries(SECTIONS.map(([c]) => [c, rows.filter((r) => r.cat === c).length]));
  return { total: rows.length, counts, groups: [...groups.values()].sort((a, b) => b.count - a.count || (a.path < b.path ? -1 : 1)), sources: [...sources.values()].sort((a, b) => b.count - a.count), top, includeIps };
}

export function markdown(S, { title = 'Requests for missing addresses (404)', window = '' } = {}) {
  const L = [`# ${title}`, ''];
  if (window) L.push(window, '');
  L.push(`${S.total} requests answered 404.${S.includeIps ? ' **Full IP addresses are shown: keep this report private.**' : ' Addresses are shortened (IPv4 /24, IPv6 /48).'} Paths are shown without their query string.`, '');
  L.push('| Group | Requests |', '|:--|--:|');
  for (const [c, t] of SECTIONS) L.push(`| ${t} | ${S.counts[c]} |`);
  L.push('');
  for (const [c, t, about] of SECTIONS) {
    const gs = S.groups.filter((g) => g.cat === c);
    if (!gs.length) continue;
    L.push(`## ${t}`, '', about[0].toUpperCase() + about.slice(1) + '.', '');
    if (c === 'people-internal') { L.push('| Missing path | Requests | Linked from | Last seen |', '|:--|--:|:--|:--|'); for (const g of gs.slice(0, S.top)) L.push(`| ${code(g.path)} | ${g.count} | ${code(g.detail)} | ${cell(g.last)} |`); }
    else if (c === 'people-external') { L.push('| Missing path | Requests | From | Last seen |', '|:--|--:|:--|:--|'); for (const g of gs.slice(0, S.top)) L.push(`| ${code(g.path)} | ${g.count} | ${cell(g.detail)} | ${cell(g.last)} |`); }
    else if (c === 'crawler') { L.push('| Crawler | Missing path | Requests | Last seen |', '|:--|:--|--:|:--|'); for (const g of gs.slice(0, S.top)) L.push(`| ${cell(g.detail)} | ${code(g.path)} | ${g.count} | ${cell(g.last)} |`); }
    else if (c === 'probe') {
      L.push('| Missing path | Requests | Sources | Why |', '|:--|--:|--:|:--|');
      for (const g of gs.slice(0, S.top)) L.push(`| ${code(g.path)} | ${g.count} | ${g.sources.size} | ${cell(g.detail)} |`);
      L.push('', '### Busiest sources of probes', '', '| Source | Requests | Distinct paths | Burst | Country | First | Last |', '|:--|--:|--:|:--|:--|:--|:--|');
      for (const s of S.sources.slice(0, Math.min(S.top, 20))) L.push(`| ${cell(s.source)} | ${s.count} | ${s.paths.size} | ${s.burst ? 'yes' : ''} | ${cell(s.country || '')} | ${cell(s.first)} | ${cell(s.last)} |`);
    } else if (c === 'other') { L.push('| Missing path | Requests | User agent (most frequent) |', '|:--|--:|:--|'); for (const g of gs.slice(0, S.top)) L.push(`| ${code(g.path)} | ${g.count} | ${code([...g.uas.entries()].sort((a, b) => b[1] - a[1])[0][0] || '(none)', 80)} |`); }
    else { L.push('| Missing path | Requests | Last seen |', '|:--|--:|:--|'); for (const g of gs.slice(0, S.top)) L.push(`| ${code(g.path)} | ${g.count} | ${cell(g.last)} |`); }
    if (gs.length > S.top) L.push('', `(${gs.length - S.top} more paths not shown; --top raises the limit.)`);
    L.push('');
  }
  return L.join('\n');
}

export function csv(S) {
  const q = (s) => { s = String(s ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };   // no spreadsheet formulas
  const out = ['category,path,requests,distinct_sources,detail,first_seen,last_seen'];
  for (const g of S.groups) out.push([g.cat, g.path, g.count, g.sources.size, g.detail, g.first, g.last].map(q).join(','));
  return out.join('\n') + '\n';
}

// ---- reading the logs --------------------------------------------------------------------------------------------------------------
export function parseEntries(text) {
  const t = text.trim();
  if (!t) return [];
  if (t.startsWith('[')) return JSON.parse(t);
  return t.split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
}
const DURATION = /^(\d+)([mhd])$/;
export function windowOf({ since = '7d', from = null, to = null, now = Date.now() } = {}) {
  if (from) {
    const a = Date.parse(from), b = to ? Date.parse(to) : null;
    if (!Number.isFinite(a) || (to && !Number.isFinite(b))) throw new Error('--from and --to take ISO times, such as 2026-12-01T00:00:00Z');
    return { from: new Date(a).toISOString(), to: b ? new Date(b).toISOString() : null };
  }
  const m = DURATION.exec(since || '');
  if (!m) throw new Error('--since takes a duration such as 30m, 12h or 7d');
  const ms = +m[1] * { m: 6e4, h: 36e5, d: 864e5 }[m[2]];
  return { from: new Date(now - ms).toISOString(), to: null };
}
export function gcloudArgs({ project, win, limit = 50000 }) {
  if (!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project || '')) throw new Error('--project takes a Google Cloud project id');
  const filter = `resource.type="firebase_domain" AND logName:"webrequests" AND httpRequest.status=404 AND timestamp>="${win.from}"` + (win.to ? ` AND timestamp<"${win.to}"` : '');
  return ['logging', 'read', filter, `--project=${project}`, '--format=json', '--order=asc', `--limit=${limit}`];
}

// ---- the command line --------------------------------------------------------------------------------------------------------------
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const arg = (n, d = null) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
  const has = (n) => argv.includes(n);
  try {
    const fmt = arg('--format', 'md');
    if (!['md', 'csv'].includes(fmt)) throw new Error('--format takes md or csv');
    const top = +arg('--top', 40), burst = +arg('--burst', 20), burstWindow = +arg('--burst-window', 60), limit = +arg('--limit', 50000);
    if (![top, burst, burstWindow, limit].every((x) => Number.isInteger(x) && x > 0)) throw new Error('--top, --burst, --burst-window and --limit take whole numbers above 0');
    let entries, win = null, source;
    if (arg('--from-file')) { entries = parseEntries(fs.readFileSync(arg('--from-file'), 'utf8')); source = `the file ${path.basename(arg('--from-file'))}`; }
    else {
      win = windowOf({ since: arg('--since', '7d'), from: arg('--from'), to: arg('--to') });
      const args = gcloudArgs({ project: arg('--project'), win, limit });
      const r = spawnSync(arg('--gcloud', 'gcloud'), args, { encoding: 'utf8', maxBuffer: 1 << 30 });
      if (r.error) throw new Error(`gcloud could not run (${r.error.code || r.error.message}): install the Google Cloud CLI and sign in (gcloud auth login)`);
      if (r.status !== 0) throw new Error(`gcloud logging read failed:\n${(r.stderr || '').trim()}`);
      entries = parseEntries(r.stdout);
      source = `project ${arg('--project')}, Firebase Hosting request logs`;
    }
    const reqs = entries.map(toRequest).filter((x) => x.status === 404);
    const rows = classify(reqs, { site: arg('--site', 'samplesize.org'), burst, burstWindow });
    const S = summarize(rows, { includeIps: has('--include-ips'), top });
    const span = rows.length ? `${rows.reduce((a, r) => (r.time < a ? r.time : a), rows[0].time)} to ${rows.reduce((a, r) => (r.time > a ? r.time : a), rows[0].time)}` : 'no request';
    const body = fmt === 'csv' ? csv(S) : markdown(S, { window: `Source: ${source}; ${win ? `from ${win.from}${win.to ? ' to ' + win.to : ''}` : 'the whole file'} (${span}). ${entries.length >= limit && !arg('--from-file') ? `**The --limit of ${limit} entries was reached: the window holds more.**` : ''}`.trim() });
    if (arg('--out')) { fs.writeFileSync(arg('--out'), body); process.stderr.write(`report-404: ${rows.length} requests; written to ${arg('--out')}\n`); }
    else process.stdout.write(body);
  } catch (e) { process.stderr.write('report-404: ' + e.message + '\n'); process.exit(1); }
}
