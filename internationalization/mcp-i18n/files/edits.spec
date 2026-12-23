# The exact edits of patch-mcp-languages.mjs (#748). One edit:
#   === EDIT <target> count=<n>
#   --- find
#   <the exact text, n times in the target>
#   --- replace
#   <its replacement>
#   === END
# <target> is mcp:<path in the mcp folder>, integrations:<path in the integrations folder>, or skill:<path in the skill folder>
# (applied to the original skill and to its three package copies, which must stay identical). Lines starting with # outside an edit
# are comments. The find and replace texts end before the newline that precedes the next delimiter line.

=== EDIT mcp:src/tools.mjs count=1
--- find
import { versionCheck } from './version.mjs';
--- replace
import { versionCheck } from './version.mjs';
import { siteLanguages } from './languages.mjs';   // #748: the languages the calculator is published in
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
function sharePart(cfg, snap) {
  const sl = snap.share;
  if (!sl) return { state: null, shareUrl: null, sectionUrls: null, linkTooLong: null };
  const { sectionUrls } = publicUrls(cfg.publicBaseUrl, sl.payload);
  return { state: sl.payload, shareUrl: sl.url, sectionUrls, linkLength: sl.length, linkTooLong: !!sl.tooLong };
}
--- replace
// #748: with a language (L, from languages.mjs) the links are on that language's page; the plan (state) is the same
let shareUrlMax = null;   // the page's limit of a share link's length (the catalog's), set by createTools
function sharePart(cfg, snap, L = null) {
  const sl = snap.share;
  if (!sl) return { state: null, shareUrl: null, sectionUrls: null, linkTooLong: null };
  if (L && L.url !== cfg.publicBaseUrl) {
    const u = publicUrls(L.url, sl.payload);
    return { state: sl.payload, shareUrl: u.shareUrl, sectionUrls: u.sectionUrls, linkLength: u.shareUrl.length, linkTooLong: !!sl.tooLong || (shareUrlMax ? u.shareUrl.length > shareUrlMax : false) };
  }
  const { sectionUrls } = publicUrls(cfg.publicBaseUrl, sl.payload);
  return { state: sl.payload, shareUrl: sl.url, sectionUrls, linkLength: sl.length, linkTooLong: !!sl.tooLong };
}
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
function resultData(cfg, snap) {
  const d = designOf(snap.design), cards = cardsOf(snap.results), total = cards.find((c) => c.id === 'nTotalContainer') || null;
  const sh = sharePart(cfg, snap);
--- replace
function resultData(cfg, snap, L = null) {
  const d = designOf(snap.design), cards = cardsOf(snap.results), total = cards.find((c) => c.id === 'nTotalContainer') || null;
  const sh = sharePart(cfg, snap, L);
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
  const tools = [];
  const add = (name, config, handler) => tools.push({ name, config, handler });
--- replace
  // #748: every tool takes `language` (src/languages.mjs): it changes only the addresses of the result, never what the page computes
  const langs = siteLanguages(cfg, log);
  const langOf = (a) => langs.pick(a && a.language, a && (a.state ?? a.shareUrl));
  const baseOf = (L) => (L ? L.url : base);
  shareUrlMax = (catalog.info && catalog.info.shareUrlMax) || null;

  const tools = [];
  const add = (name, config, handler) => tools.push({ name, config: { ...config, inputSchema: { ...config.inputSchema, language: langs.param(name) } },
    handler: async (a, extra) => langs.decorate(name, langOf(a), await handler(a, extra)) });
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
    description: 'What the S.C.O.P.E. sample-size calculator and this server are: version, release, the calculator, manual and release-notes addresses, and the workflow in brief. Call it first if you have not used SCOPE in this conversation.',
--- replace
    description: 'What the S.C.O.P.E. sample-size calculator and this server are: version, release, the calculator, manual and release-notes addresses, the languages the calculator is published in (with `language`, the addresses in that language), and the workflow in brief. Call it first if you have not used SCOPE in this conversation.',
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
  }, async () => {
    const data = {
      name: 'S.C.O.P.E. (Sample, Cadence, and Offset Parameter Estimator)', scopeVersion: catalog.version, release: catalog.release, generatedAtUtc: catalog.info.source.generatedAtUtc,
      calculatorUrl: base, manualUrl, releaseNotesUrl: notesUrl,
--- replace
  }, async (a) => {
    const L = langOf(a), lBase = baseOf(L), lManual = L ? L.manualUrl : manualUrl, lNotes = L ? new URL('#release-notes', L.url).toString() : notesUrl;   // #748
    const data = {
      name: 'S.C.O.P.E. (Sample, Cadence, and Offset Parameter Estimator)', scopeVersion: catalog.version, release: catalog.release, generatedAtUtc: catalog.info.source.generatedAtUtc,
      calculatorUrl: lBase, manualUrl: lManual, releaseNotesUrl: lNotes,
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
    };
    const text = [`${data.name}, version ${data.scopeVersion} (release ${data.release}).`, data.purpose, data.howItWorks, 'Workflow:', ...WORKFLOW, data.stateNote, data.limits,
      `Calculator: ${base}`, `Manual: ${manualUrl}`, `Release notes: ${notesUrl}`, data.versionCheck.text, 'SCOPE is a planning aid; its results do not replace a statistician@U0027@s review or regulatory advice.'].join('\n');
--- replace
    };
    if (langs.published.length) data.languages = langs.list();   // #748: listed only where the calculator is published in other languages
    const text = [`${data.name}, version ${data.scopeVersion} (release ${data.release}).`, data.purpose, data.howItWorks, 'Workflow:', ...WORKFLOW, data.stateNote, data.limits,
      `Calculator: ${lBase}`, `Manual: ${lManual}`, `Release notes: ${lNotes}`,
      ...(data.languages ? ['Languages (pass the code as `language` to any SCOPE tool): ' + data.languages.map((x) => `${x.code} (${x.name}) ${x.url}`).join('; ')] : []),
      data.versionCheck.text, 'SCOPE is a planning aid; its results do not replace a statistician@U0027@s review or regulatory advice.'].join('\n');
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
      groups = snap.design; sh = sharePart(cfg, snap);
    } else {
      groups = catalog.design;
      const u = publicUrls(base, null);
--- replace
      groups = snap.design; sh = sharePart(cfg, snap, langOf(a));
    } else {
      groups = catalog.design;
      const u = publicUrls(baseOf(langOf(a)), null);
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
    const data = { design: d.values, designSummary: d.text, inputs: inp, applied: snap.applied, ...sharePart(cfg, snap) };
--- replace
    const data = { design: d.values, designSummary: d.text, inputs: inp, applied: snap.applied, ...sharePart(cfg, snap, langOf(a)) };
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
    const data = resultData(cfg, snap);
    if (snap.inputs) data.inputs = inputsData(snap.inputs, catalog, false);
--- replace
    const data = resultData(cfg, snap, langOf(a));
    if (snap.inputs) data.inputs = inputsData(snap.inputs, catalog, false);
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
    const res = resultData(cfg, snap), ls = limitedData(snap.limitedSample);
--- replace
    const res = resultData(cfg, snap, langOf(a)), ls = limitedData(snap.limitedSample);
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
glossary: entries, references: cites, total: cardsOf(snap.results).find((c) => c.id === 'nTotalContainer') || null, ...sharePart(cfg, snap) };
--- replace
glossary: entries, references: cites, total: cardsOf(snap.results).find((c) => c.id === 'nTotalContainer') || null, ...sharePart(cfg, snap, langOf(a)) };
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
    const data = { query: a.query, count: hits.length, entries: hits, glossaryUrl: new URL('#section-07', base).toString() };
--- replace
    const data = { query: a.query, count: hits.length, entries: hits, glossaryUrl: new URL('#section-07', baseOf(langOf(a))).toString() };
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
references: hits, referencesUrl: new URL('#section-09', base).toString() };
--- replace
references: hits, referencesUrl: new URL('#section-09', baseOf(langOf(a))).toString() };
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
    const { shareUrl, sectionUrls } = publicUrls(base, payload);
    if (length == null) { length = shareUrl.length; tooLong = catalog.info.shareUrlMax ? length > catalog.info.shareUrlMax : null; }
--- replace
    const L = langOf(a), { shareUrl, sectionUrls } = publicUrls(baseOf(L), payload);   // #748
    if (length == null) { length = shareUrl.length; tooLong = catalog.info.shareUrlMax ? length > catalog.info.shareUrlMax : null; }
    else if (L && L.url !== base) { length = shareUrl.length; tooLong = !!tooLong || (catalog.info.shareUrlMax ? length > catalog.info.shareUrlMax : false); }
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
    const res = resultData(cfg, snap);
    if (!snap.download) {
--- replace
    const res = resultData(cfg, snap, langOf(a));
    if (!snap.download) {
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
    const res = resultData(cfg, snap), inputs = inputsData(snap.inputs, catalog, false);
--- replace
    const res = resultData(cfg, snap, langOf(a)), inputs = inputsData(snap.inputs, catalog, false);
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
    const data = { count: list.length, releases: list, releaseNotesUrl: notesUrl };
--- replace
    const data = { count: list.length, releases: list, releaseNotesUrl: langOf(a) ? new URL('#release-notes', langOf(a).url).toString() : notesUrl };
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
    const link = (m) => (m.anchor ? new URL('#' + m.anchor, manualUrl).toString() : manualUrl);
    const sections = hits.map((m) => ({ title: m.title, anchor: m.anchor, url: link(m), text: m.text }));
    const data = { query: a.query || null, section: a.section || null, count: sections.length, sections, manualUrl };
--- replace
    const L = langOf(a), mUrl = L ? L.manualUrl : manualUrl;   // #748: that language's manual where it is published, else the English one
    const link = (m) => (m.anchor ? new URL('#' + m.anchor, mUrl).toString() : mUrl);
    const sections = hits.map((m) => ({ title: m.title, anchor: m.anchor, url: link(m), text: m.text }));
    const data = { query: a.query || null, section: a.section || null, count: sections.length, sections, manualUrl: mUrl };
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
Elsewhere, returns the link to open it. Use it after calculating, so the person sees the page the numbers come from.',
--- replace
Elsewhere, returns the link to open it. Use it after calculating, so the person sees the page the numbers come from. With `language` (a code that scope_about lists), the page and the view around it are in that language, with the same plan and numbers.',
=== END

=== EDIT mcp:src/tools.mjs count=1
--- find
    const { mk, shareUrl } = publicUrls(base, payload);
--- replace
    const { mk, shareUrl } = publicUrls(baseOf(langOf(a)), payload);   // #748: that language's page
=== END

=== EDIT mcp:src/server.mjs count=1
--- find
import { loadSkills, attachSkills, skillsInstructions } from './skills.mjs';
--- replace
import { loadSkills, attachSkills, skillsInstructions } from './skills.mjs';
import { siteLanguages } from './languages.mjs';   // #748
=== END

=== EDIT mcp:src/server.mjs count=1
--- find
    { instructions: [SERVER_INSTRUCTIONS, skillsInstructions(skills)].filter(Boolean).join('\n') },
--- replace
    { instructions: [SERVER_INSTRUCTIONS, siteLanguages(cfg, log).instructions(), skillsInstructions(skills)].filter(Boolean).join('\n') },
=== END

=== EDIT mcp:src/view.html count=1
--- find
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
--- replace
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // #748: the view's own words. English, unless the tool result names a published language with its reviewed strings
  // (structuredContent.language.viewText, from the site's languages.json); the embedded page is then that language's page.
  var EN = { title: 'S.C.O.P.E. calculator', fullScreen: 'Full screen', exitFullScreen: 'Exit full screen', openTab: 'Open in a new tab',
    loading: 'Loading the calculator… If it does not appear, {link}.', loadingLink: 'open it in a new tab',
    fallback: 'The calculator cannot be shown inside this chat. Open it in your browser: the link carries the whole plan, so the page opens with the same design, inputs and results.',
    openCalculator: 'Open the calculator', linkLabel: 'Plan link (select and copy it)', frameTitle: 'S.C.O.P.E. sample-size calculator', total: 'Total {total}' };
  var T = EN, viewLang = null, numFmt = 'en', numLocale = 'en';
  // #753: the Total and its interval in the language page's number format (languages.json numberFormat, the page's SCOPE_NUM_FORMAT):
  // point-space groups an English-grouped number with U+202F (1,674 -> 1 674); native uses the language's own format; a number the
  // page already printed in its format is left as it is
  function fmtNums(s) {
    s = String(s == null ? '' : s);
    if (numFmt === 'point-space') return s.replace(/(^|[^\d.,])(\d{1,3}(?:,\d{3})+)(?![\d,])/g, function (m, a, n) { return a + n.replace(/,/g, '\u202F'); });
    if (numFmt === 'native' && viewLang && typeof Intl === 'object') {
      return s.replace(/(^|[^\d.,])(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?(?![\d,]|\.\d)/g, function (m, a, i, f) {
        try { var x = Number(i.replace(/,/g, '') + (f ? '.' + f : '')); return a + new Intl.NumberFormat(numLocale, { minimumFractionDigits: f ? f.length : 0, maximumFractionDigits: f ? f.length : 0 }).format(x); } catch (e) { return m; }
      });
    }
    return s;
  }
  function applyLanguage(lg) {
    var vt = lg && lg.available && lg.viewText && typeof lg.viewText === 'object' ? lg.viewText : null, t = {};
    for (var k in EN) if (Object.prototype.hasOwnProperty.call(EN, k)) {
      var v = vt ? vt[k] : null;
      var good = typeof v === 'string' && v.length > 0 && v.length <= 600 && (k !== 'loading' || v.split('{link}').length === 2) && (k !== 'total' || v.split('{total}').length === 2);
      t[k] = good ? v : EN[k];
    }
    T = t;
    viewLang = lg && lg.available && lg.code && lg.code !== 'en' ? { code: String(lg.code), name: String(lg.name || lg.code) } : null;
    numFmt = viewLang && (lg.numberFormat === 'point-space' || lg.numberFormat === 'native') ? lg.numberFormat : 'en';
    numLocale = viewLang && typeof lg.htmlLang === 'string' && /^[A-Za-z]{2,3}(-[A-Za-z0-9]{1,8})*$/.test(lg.htmlLang) ? lg.htmlLang : 'en';
    var tag = vt && typeof lg.htmlLang === 'string' && /^[A-Za-z]{2,3}(-[A-Za-z0-9]{1,8})*$/.test(lg.htmlLang) ? lg.htmlLang : 'en';
    document.documentElement.setAttribute('lang', tag);
    if (vt && lg.dir === 'rtl') document.documentElement.setAttribute('dir', 'rtl'); else document.documentElement.removeAttribute('dir');
    document.title = T.title; document.querySelector('.bar .name').textContent = T.title;
    openLink.textContent = T.openTab; openBtn.textContent = T.openCalculator; frame.title = T.frameTitle;
    fallbackEl.querySelector('p').textContent = T.fallback; fallbackEl.querySelector('label').textContent = T.linkLabel;
    fullBtn.textContent = displayMode === 'fullscreen' ? T.exitFullScreen : T.fullScreen;
  }
=== END

=== EDIT mcp:src/view.html count=1
--- find
    if (ctx.displayMode) { displayMode = ctx.displayMode; fullBtn.textContent = displayMode === 'fullscreen' ? 'Exit full screen' : 'Full screen'; }
--- replace
    if (ctx.displayMode) { displayMode = ctx.displayMode; fullBtn.textContent = displayMode === 'fullscreen' ? T.exitFullScreen : T.fullScreen; }
=== END

=== EDIT mcp:src/view.html count=1
--- find
    openLink.href = openUrl; linkText.value = openUrl;
    gotState = false; calcReady = false; helloTries = 0; frameLoaded = false;
    hideFallback();
    setStatus('Loading the calculator&#8230; If it does not appear, <a href="' + esc(openUrl) + '" target="_blank" rel="noopener noreferrer">open it in a new tab</a>.');
--- replace
    openLink.href = openUrl; linkText.value = openUrl;
    if (sc.language || T !== EN) applyLanguage(sc.language || null);   // #748
    gotState = false; calcReady = false; helloTries = 0; frameLoaded = false;
    hideFallback();
    var lp = T.loading.split('{link}');
    setStatus(esc(lp[0]) + '<a href="' + esc(openUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(T.loadingLink) + '</a>' + esc(lp.slice(1).join('{link}')));
=== END

=== EDIT mcp:src/view.html count=1
--- find
    else t += ' To use these numbers, call scope_calculate with this design and these inputs; they may not hold everything a preset set, so compare the Total with the page@U0027@s (the page is the source of every number).';
    return t;
--- replace
    else t += ' To use these numbers, call scope_calculate with this design and these inputs; they may not hold everything a preset set, so compare the Total with the page@U0027@s (the page is the source of every number).';
    if (viewLang) t += ' The calculator is shown in ' + viewLang.name + ' (' + viewLang.code + '): pass language="' + viewLang.code + '" to the SCOPE tools so that their links open it in that language too.';   // #748
    return t;
=== END

=== EDIT mcp:src/view.html count=1
--- find
    headEl.textContent = h.total ? 'Total ' + h.total + (h.interval ? ' (' + h.interval + ')' : '') + (h.status && h.status !== 'ok' ? ', ' + h.status : '') : '';
--- replace
    headEl.textContent = h.total ? T.total.split('{total}').join(fmtNums(h.total)) + (h.interval ? ' (' + fmtNums(h.interval) + ')' : '') + (h.status && h.status !== 'ok' ? ', ' + h.status : '') : '';
=== END

=== EDIT mcp:src/view.html count=1
--- find
    if (caps.structuredContent) params.structuredContent = { scope: { design: s.design, preset: s.preset || null, edited: s.edited, budget: s.budget, available: s.available, headline: s.headline, scopeVersion: s.scopeVersion, state: s.state || null, shareUrl: s.shareUrl || null } };
--- replace
    if (caps.structuredContent) params.structuredContent = { scope: { design: s.design, preset: s.preset || null, edited: s.edited, budget: s.budget, available: s.available, headline: s.headline, scopeVersion: s.scopeVersion, state: s.state || null, shareUrl: s.shareUrl || null } };
    if (caps.structuredContent && viewLang) params.structuredContent.scope.language = viewLang.code;   // #748
=== END

=== EDIT mcp:scripts/prepare_static.mjs count=1
--- find
// site does not serve breaks link previews without any other sign. A new file that a page names goes on the lists above.
--- replace
// site does not serve breaks link previews without any other sign. A new file that a page names goes on the lists above.
// #748: with --languages <folder> (or SCOPE_LANGUAGES_DIR, or when --repo itself holds a languages.json) it also stages the language
// versions that the folder's languages.json lists (each page at <code>/, its manual, its tour files), checks each one
// (scripts/stage_languages.mjs), and writes languages.json, which the MCP server reads; the hreflang links are checked with the rest.
=== END

=== EDIT mcp:scripts/prepare_static.mjs count=1
--- find
import { checkStaged } from './site_refs.mjs';
--- replace
import { checkStaged } from './site_refs.mjs';
import { stageLanguages } from './stage_languages.mjs';   // #748
=== END

=== EDIT mcp:scripts/prepare_static.mjs count=1
--- find
export function prepareStatic({ repo, out, assets = null, patcher = null, log = (m) => process.stderr.write(m + '\n') }) {
--- replace
export function prepareStatic({ repo, out, assets = null, patcher = null, languages = null, log = (m) => process.stderr.write(m + '\n') }) {
=== END

=== EDIT mcp:scripts/prepare_static.mjs count=1
--- find
  // every address a staged page names on its own site must be a staged file (the share image of 93.36 was named and not staged)
  const refs = checkStaged({ dir: out, log });
--- replace
  // #748: the language versions that languages.json lists (in --languages, or in --repo), each checked; without the file, nothing
  const langs = stageLanguages({ src: languages || repo, out, required: !!languages, log });
  // every address a staged page names on its own site must be a staged file (the share image of 93.36 was named and not staged)
  const refs = checkStaged({ dir: out, log });
=== END

=== EDIT mcp:scripts/prepare_static.mjs count=1
--- find
  return { out, missing, refs, differs, version, cards };
--- replace
  return { out, missing, refs, differs, version, cards, languages: langs.staged };
=== END

=== EDIT mcp:scripts/prepare_static.mjs count=1
--- find
assets: arg('--assets', null), patcher: arg('--patcher', null) });
--- replace
assets: arg('--assets', null), patcher: arg('--patcher', null),
      languages: arg('--languages', process.env.SCOPE_LANGUAGES_DIR || null) });   // #748
=== END

=== EDIT mcp:scripts/site_refs.mjs count=1
--- find
// Exit status 1 when a check fails. Import: { collectRefs, checkStaged, checkLive }.
--- replace
// #748: the hreflang links of the language versions (<link rel="alternate" hreflang>) are addresses of the site too: each must be
// staged (live: answer 200 with a page, asked with HEAD), and the versions must name each other (each page names itself, and every
// page it names names it back).
// Exit status 1 when a check fails. Import: { collectRefs, checkStaged, checkLive }.
=== END

=== EDIT mcp:scripts/site_refs.mjs count=1
--- find
    if (rel === 'canonical') add('page', 'canonical', a.href);
--- replace
    if (rel === 'canonical') add('page', 'canonical', a.href);
    else if (rel === 'alternate' && a.hreflang) add('page', 'alternate ' + a.hreflang, a.href, { hreflang: a.hreflang });   // #748: a language version
=== END

=== EDIT mcp:scripts/site_refs.mjs count=1
--- find
  for (const page of htmlFiles(dir)) {
    const rel = path.relative(dir, page).split(path.sep).join('/');
    const pageUrl = new URL(rel.endsWith('index.html') ? rel.slice(0, -'index.html'.length) : rel, base).href;
    for (const ref of collectRefs(readHead(page), pageUrl)) check(ref, page);
  }
--- replace
  const alternates = new Map();   // #748: page file -> { self, urls } of its hreflang links (x-default aside)
  for (const page of htmlFiles(dir)) {
    const rel = path.relative(dir, page).split(path.sep).join('/');
    const pageUrl = new URL(rel.endsWith('index.html') ? rel.slice(0, -'index.html'.length) : rel, base).href;
    const refs = collectRefs(readHead(page), pageUrl);
    for (const ref of refs) check(ref, page);
    const alt = refs.filter((r) => r.key.startsWith('alternate ') && r.key !== 'alternate x-default');
    if (alt.length) alternates.set(page, { self: (refs.find((r) => r.key === 'canonical') || {}).url || pageUrl, urls: new Set(alt.map((r) => r.url)) });
  }
  // #748: the language versions name each other (a search engine ignores hreflang links that are not returned): each page names
  // itself, and each staged page that it names names it back
  for (const [page, { self, urls }] of alternates) {
    const where = path.relative(dir, page) || page;
    if (!urls.has(self)) problems.push(`${where}: its hreflang links do not name the page itself (${self})`);
    for (const u of urls) {
      if (u === self) continue;
      const loc = fileFor(u);
      if (loc.outside || !fs.existsSync(loc.file)) continue;   // a page of this site that is not staged is reported above
      const other = alternates.get(loc.file);
      if (!other || !other.urls.has(self)) problems.push(`${where}: its hreflang link ${u} does not name ${self} back`);
    }
  }
=== END

=== EDIT mcp:scripts/site_refs.mjs count=1
--- find
async function get(url, ua, redirect = 'follow') {
  const r = await fetch(url, { headers: { 'User-Agent': ua, Accept: '*/*' }, redirect });
--- replace
async function get(url, ua, redirect = 'follow', method = 'GET') {
  const r = await fetch(url, { method, headers: { 'User-Agent': ua, Accept: '*/*' }, redirect });
=== END

=== EDIT mcp:scripts/site_refs.mjs count=1
--- find
      const r = await get(ref.url, ua);
--- replace
      const r = await get(ref.url, ua, 'follow', ref.key.startsWith('alternate ') ? 'HEAD' : 'GET');   // #748: a language page: its status and type
=== END

=== EDIT mcp:README.md count=1
--- find
- **Two endpoints**, the same server, under the calculator's base path:
--- replace
- **Languages (#748).** Where the site publishes the calculator in other languages (`languages.json` beside `index.html`, written by
  `scripts/prepare_static.mjs --languages`), every tool takes `language` (a code such as `es`; `scope_about` lists them): the share and
  section links, the manual links and the view then open that language's page (`/scope/es/`), with the same plan and the same numbers.
  The tools still compute and read on the English page, so their numbers and texts are the English reference version; a language that
  is not published answers with the English page and a note (`language.available: false`). Without a `language` argument every result
  is unchanged.
- **Two endpoints**, the same server, under the calculator's base path:
=== END

=== EDIT mcp:README.md count=1
--- find
| `scripts/prepare_static.mjs` | copies the calculator files from the repository root into a folder and inserts the page interface when the build lacks it |
--- replace
| `scripts/prepare_static.mjs` | copies the calculator files from the repository root into a folder and inserts the page interface when the build lacks it |
| `src/languages.mjs`, `scripts/stage_languages.mjs` | the languages (#748): the manifest `languages.json` that the staging writes after checking each language build (its `<html lang>`, the English page's calculator version, its canonical address, its links, its manual's anchors, its tour files), and the server's reading of it: the `language` argument, its resolution (code, language tag, name), the links on the language's page, the note for a language that is not published |
=== END

=== EDIT mcp:README.md count=1
--- find
The catalog is built at start when it is missing or was built from another calculator build (one log line says why); `npm run
build:catalog` builds it ahead (`STATIC_DIR` selects the build).
--- replace
The catalog is built at start when it is missing or was built from another calculator build (one log line says why); `npm run
build:catalog` builds it ahead (`STATIC_DIR` selects the build).

Language builds (#748) are staged with the English one: `node scripts/prepare_static.mjs --repo .. --out static --languages <folder>`,
where the folder holds `languages.json` (`{ "schema": 1, "languages": [{ "code": "es", "name": "Español", "englishName": "Spanish",
"htmlLang": "es", "hreflang": "es", "dir": "ltr", "manual": true, "tour": true, "view": { ... } }] }`), each `<code>/index.html` (and its
readable copy), `<code>/manual/` and `tour/scope-tour.<code>.json`, `.js` and `tour/<code>/`. A deployment passes the folder with
`SCOPE_LANGUAGES_DIR=<folder>`. The server offers a language only when the staged `languages.json` lists it and its page is staged with
the declared `<html lang>` and the English page's calculator version.
=== END

=== EDIT mcp:docs/CONTRACT.md count=1
--- find
| Tool | Parameters | Returns |
--- replace
**Languages (#748).** Every tool also takes `language`, the language of the SCOPE page that the result's addresses open: a site code
(`es`), a language tag (`es-MX`, `zh-Hans`) or a language name (`Spanish`, `Español`). The languages are those that the staged
`languages.json` lists and whose pages are staged (`<base><code>/`, with the declared `<html lang>` and the English page's calculator
version); `scope_about` lists them (`languages`, only when there are languages other than English). With a published language the
result's `shareUrl`, `sectionUrls`, `url`, the view's `embedUrl` and `openUrl`, the manual, glossary, references and release-notes
addresses are on that language's page (`<base><code>/`, its manual at `<base><code>/manual/` where published, else the English manual),
and the result carries `language` (`requested`, `code`, `name`, `htmlLang`, `dir`, `available`, `matchedBy`, `url`, `manualUrl`,
`manualLanguage`, `textLanguage: 'en'`, `note`; `scope_show_calculator` adds `viewText`, the view's reviewed strings) with the note
appended to the text. Without `language`, a share link given as `state` (or `shareUrl`) on a language page keeps that language. A
language that is not published answers with the English addresses and `available: false`. The language never changes what the tools
compute or read: every tool works on the English page, so numbers, cards, formulas, the methods paragraph and the catalog texts are
the English reference version, and the same plan opened on the language page shows the same numbers. Without a language every
result is exactly as before.

| Tool | Parameters | Returns |
=== END

=== EDIT mcp:docs/CONTRACT.md count=1
--- find
`structuredContent.openUrl` through `ui/open-link`, and the share link as text.
--- replace
`structuredContent.openUrl` through `ui/open-link`, and the share link as text. With `structuredContent.language` (#748) the view
writes its own words from `language.viewText` (each key checked; English for a missing one), declares `language.htmlLang`, and tells
the model in which language the page is shown (`scope.language` in the structured context).
=== END

=== EDIT mcp:docs/CONTRACT.md count=1
--- find
`CLAUDE_MCP_URL`, `OPENAI_WIDGET_DOMAIN`, `OPENAI_APPS_CHALLENGE`, `LOG_LEVEL`. Tool arguments are never logged. The catalog
--- replace
`CLAUDE_MCP_URL`, `OPENAI_WIDGET_DOMAIN`, `OPENAI_APPS_CHALLENGE`, `LOG_LEVEL`. The languages come from `STATIC_DIR/languages.json`
(#748; written by `scripts/prepare_static.mjs`). Tool arguments are never logged. The catalog
=== END

=== EDIT skill:SKILL.md count=1
--- find
## Step 1. Understand the study and choose the Study design
--- replace
## The person's language

The calculator is published in English and, on sites that have them, in other languages: `scope_about` lists them under
`languages`, each with its code (for example `es`). Talk to the person in their language, and:

- When their language (the one they write in, or the one they ask for) is published, pass its code as `language` to every SCOPE
  tool. The share link, the section links, the manual links and the calculator view then open the page in that language, with the
  same plan and the same numbers.
- When it is not published, the tools answer with the English page and say so in `language.note`. Tell the person once, then go on
  in their language with the English page.
- A share link on a language page (for example `https://samplesize.org/scope/es/?input=...`) keeps its language when you pass it as
  `state` or `shareUrl`.
- The tools' texts (card titles, call-outs, the methods paragraph, the glossary and the manual) are SCOPE's English reference text,
  whatever the language. Report the numbers exactly as returned. Quote the methods paragraph as returned and give the link to the
  same section of the page in the person's language (`sectionUrls.justification`), where SCOPE shows its own translation. If you
  also translate a SCOPE text in the chat, say that the translation is yours.

## Step 1. Understand the study and choose the Study design
=== END

=== EDIT skill:references/tools.md count=1
--- find
| `section` | One of `studyDesign`, `inputs`, `results`, `justification`, `limitedSample`, `glossary`, `references`. |
--- replace
| `section` | One of `studyDesign`, `inputs`, `results`, `justification`, `limitedSample`, `glossary`, `references`. |
| `language` | Every tool takes it: the language of the SCOPE page that the result's links and the calculator view open, as a code that `scope_about` lists under `languages` (for example `es`). Default English. A language that SCOPE does not publish opens the English page, and the result's `language` says so (`available: false`, with a `note`). It never changes a number, and the tools' texts stay in English. |
=== END

=== EDIT skill:references/tools.md count=1
--- find
### `scope_about`
No parameters. Returns the SCOPE version and release, what the server can do, the addresses of the calculator, the manual and the
release notes, and the workflow in brief.
--- replace
### `scope_about`
Parameters: `language?`. Returns the SCOPE version and release, what the server can do, the addresses of the calculator, the manual
and the release notes (in that language when it is published), the workflow in brief, and, when the calculator is published in other
languages, `languages` (each with its `code`, `name`, `url` and `manualUrl`).
=== END

=== EDIT skill:references/tools.md count=1
--- find
Parameters: `state?`, `section?`. Shows the live calculator, opened on the plan at that section, in the chat where the host shows
interactive views (MCP Apps). Elsewhere it returns the link as text. In the view the person can change the page themselves. Where
--- replace
Parameters: `state?`, `section?`, `language?`. Shows the live calculator, opened on the plan at that section, in the chat where the
host shows interactive views (MCP Apps), on the page in that language when it is published. Elsewhere it returns the link as text.
In the view the person can change the page themselves. Where
=== END

=== EDIT integrations:gemini-extension/GEMINI.md count=1
--- find
- SCOPE is not medical or regulatory advice.
--- replace
- SCOPE is not medical or regulatory advice.
- The person's language: when `scope_about` lists it under `languages`, pass its code as `language` to every tool, so that the links
  and the calculator open in that language (same plan, same numbers). The tools' texts stay in English: quote them as returned, and
  say that any translation you add is yours.
=== END

=== EDIT integrations:README.md count=1
--- find
Without a view, `scope_show_calculator` returns the link to the calculator opened on the plan at the chosen section, and every
result carries a share link.
--- replace
Without a view, `scope_show_calculator` returns the link to the calculator opened on the plan at the chosen section, and every
result carries a share link. Where the calculator is published in the person's language, the assistant passes its code (`language`)
to the tools, and the view and every link open that language's page, with the same plan and the same numbers.
=== END
