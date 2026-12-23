#!/usr/bin/env node
// Build one language version of the site's privacy policy or terms of use (#725 with #748, document type "privacy") from the English
// page and that language's privacy TM.
//
//   node build-privacy.mjs --source <privacy-policy.html | terms-of-use.html> --lang es --tm <es.privacy.tm.json> --out <file>
//                          [--noindex] [--draft]
//
// The English pages are the ones integrations/listing/build_html.py builds from the policy that #725's render_texts.py rendered for the
// site's analytics choices (the same pages the site serves at <base>privacy.html and <base>terms.html). The output is served at
// <base><lang>/privacy.html (terms.html), beside the language's calculator.
// What it changes, and nothing else:
//   - every unit the TM holds a valid translation for (the same extraction, keys and checks as the calculator and the manual);
//   - <html lang/dir>;
//   - the line that says the translation yields to the English version, which the English page carries hidden: shown here;
//   - --noindex: a preview (robots noindex, nofollow).
// The back-links ("./", the calculator beside the page) already lead to the language's own calculator from <lang>/; the site's address
// in the footer is translate="no" and {{PUBLIC_BASE_URL}}, filled in by the deployment; the analytics marker comment stays, so the
// deployment can check that the translation describes the same analytics choices as the English page.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { parse as parseHTML } from 'parse5';
import * as acorn from 'acorn';
import { extractUnits, renderSource, norm, ctxKeyOf } from './lib/units.mjs';
import { validateUnit } from './lib/validate.mjs';
import { typography } from './lib/typography.mjs';
import { LANGS } from './lib/langs.mjs';
import { pseudoRtl } from './lib/pseudo-rtl.mjs';   // scope-fix:rtl: --pseudo-rtl (a layout review without a TM)

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => { if (x.startsWith('--')) a.push([x.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]); return a; }, []));
const lang = args.lang, srcPath = args.source, outPath = args.out;
if (!lang || !srcPath || !outPath || !args.tm) { console.error('usage: node build-privacy.mjs --source <page.html> --lang <code> --tm <tm.json> --out <file> [--noindex] [--draft]'); process.exit(2); }
const L = LANGS[lang]; if (!L || lang === 'en') { console.error('a language other than English, from lib/langs.mjs: ' + lang); process.exit(2); }
const src = fs.readFileSync(srcPath, 'utf8');
function scriptCount(html) {
  let n = 0;
  (function visit(el) {
    if (el.nodeName === 'script') {
      const code = (el.childNodes || []).map((x) => x.value || '').join('');
      if (code.trim()) { acorn.parse(code, { ecmaVersion: 'latest' }); n++; }
    }
    for (const c of el.childNodes || []) visit(c);
  })(parseHTML(html));
  return n;
}
const scripts0 = scriptCount(src);
const { units } = extractUnits(src);
const tm = fs.existsSync(args.tm) ? JSON.parse(fs.readFileSync(args.tm, 'utf8')).units || {} : {};
const stats = { units: units.length, translated: 0, missing: 0, stale: 0, invalid: 0 };
const missing = [], invalid = [];
const get = (u) => {
  if (args['pseudo-rtl']) { stats.translated++; return pseudoRtl(u.text, args['pseudo-script'] || 'hebr'); }   // scope-fix:rtl
  const e = tm[ctxKeyOf(u)] || tm[u.key];
  if (!e) { stats.missing++; missing.push(u.key); return null; }
  if (norm(e.en) !== norm(u.text)) { stats.stale++; missing.push(u.key); return null; }
  const errs = validateUnit(u, e.tr, { lang });
  if (errs.length) { stats.invalid++; invalid.push({ key: u.key, errs }); return null; }
  stats.translated++;
  if (!e.reviewed_at) stats.unreviewed = (stats.unreviewed || 0) + 1;
  return typography(lang, e.tr, u.text);
};
let out = renderSource(src, units, get);
if (!args.draft && (stats.missing || stats.stale || stats.invalid)) throw new Error('Incomplete translation: ' + JSON.stringify(stats) + ' (first missing: ' + missing.slice(0, 5).join(', ') + ')');
const changes = [];
function rep(re, to, label) {
  let n = 0;
  out = out.replace(re, (...m) => { n++; return typeof to === 'function' ? to(...m) : to; });
  changes.push({ label, count: n });
  if (!n) throw new Error('build-privacy: expected to change ' + label + ' but found nothing');
}
rep(/<html lang="en">/, `<html lang="${L.htmlLang}"${L.dir === 'rtl' ? ' dir="rtl"' : ''}>`, 'html lang');
rep(/<p class="translation-note" hidden>/, '<p class="translation-note">', 'the line that the English version applies (shown)');
// right to left, "back" points right: U+2190 is not mirrored by the bidirectional algorithm
// typography (lib/typography.mjs, rtl) already swaps the prose arrows, so the back-link may already point right (he N12)
if (L.dir === 'rtl' && /(<a class="back-link"[^>]*>)\u2190/.test(out)) rep(/(<a class="back-link"[^>]*>)\u2190/g, (m, open) => open + '\u2192', 'the back-links\' arrow (right to left)');
if (args.noindex) rep(/<meta name="viewport"[^>]*>/, (m) => m + '\n<meta name="robots" content="noindex, nofollow">', 'noindex (preview)');
if (scriptCount(out) !== scripts0) throw new Error('Script count changed');
if (!/class="back-link" href="\.\/"/.test(out)) throw new Error('build-privacy: the back-link to the calculator is missing');
const report = { lang, source: path.basename(srcPath), source_sha256: crypto.createHash('sha256').update(src).digest('hex'), stats, changes,
  missing_sample: missing.slice(0, 40), invalid: invalid.slice(0, 40), bytes: Buffer.byteLength(out),
  qualification: 'mechanical-checks-only; legal and human translation review still required' };
fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
const tmp = outPath + '.tmp-' + process.pid;
fs.writeFileSync(tmp, out);
fs.renameSync(tmp, outPath);
fs.writeFileSync(outPath.replace(/\.html$/, '') + '.build-report.json', JSON.stringify(report, null, 1));
console.log(JSON.stringify({ lang, page: path.basename(outPath), stats }));
