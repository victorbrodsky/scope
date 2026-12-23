#!/usr/bin/env node
// Make the two test updates of the English working copy that update.mjs is tested with (task c of the i18n ticket).
//   node make-test-updates.mjs <english.html> <out-dir>
// Writes:
//   <out>/en-code-only.html   HTML, CSS and JavaScript change; no reader-facing text changes (expect: 0 units to translate, 0 tokens)
//   <out>/en-text-and-code.html   the same code changes plus five text changes: an edited sentence in the HTML, an edited attribute,
//                             an edited JavaScript string (used twice), a sentence added to a long glossary entry, and a new paragraph
import fs from 'node:fs';
import path from 'node:path';
const [inp, out] = process.argv.slice(2);
if (!inp || !out) { console.error('usage: node make-test-updates.mjs <english.html> <out-dir>'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });
const src = fs.readFileSync(inp, 'utf8');
function edit(s, find, to, { all = false } = {}) {
  const n = s.split(find).length - 1;
  if (n < 1 || (!all && n !== 1)) throw new Error(`expected ${all ? 'at least one' : 'one'} "${find.slice(0, 60)}", found ${n}`);
  return all ? s.split(find).join(to) : s.replace(find, to);
}
const CODE = [
  // CSS: the eyebrow's top margin, and a new rule
  ['.eyebrow { font-family: var(--mono); font-size: 11px; letter-spacing: 0.18em;', '.eyebrow { font-family: var(--mono); font-size: 11px; letter-spacing: 0.17em;'],
  ['.toc-i18n-section.lang-on { display: block; }', '.toc-i18n-section.lang-on { display: block; }\n.i18n-update-test-rule { outline-offset: 3px; }'],
  // HTML: a class added to the onboarding list (no text)
  ['<ol class="onboarding-callout-steps">', '<ol class="onboarding-callout-steps i18n-update-test">'],
  // JavaScript: a new helper and a changed delay in an existing function (no strings)
  ['  window._v9338_titleSoon = function () {', '  window._i18nUpdateTestNoop = function (a, b) { return (Number(a) || 0) + (Number(b) || 0); };\n  window._v9338_titleSoon = function () {'],
];
const TEXT = [
  // an edited sentence in the HTML lede
  ['<strong>SCOPE helps determine how many samples your AI study needs</strong>', '<strong>SCOPE helps you determine how many samples your AI study needs</strong>'],
  // an edited attribute
  ['aria-label="Open table of contents"', 'aria-label="Open the table of contents"'],
  // a sentence added to a long glossary entry (the Available sample budget)
  ['Leave it empty to stay precision-driven', 'It is optional. Leave it empty to stay precision-driven'],
  // a new paragraph in the "Where do I start?" callout
  ['<ol class="onboarding-callout-steps i18n-update-test">', '<p class="onboarding-callout-note">The calculator now opens in your language when a translation is available; the English page remains the reference version.</p>\n    <ol class="onboarding-callout-steps i18n-update-test">'],
];
let a = src; for (const [f, t] of CODE) a = edit(a, f, t);
fs.writeFileSync(path.join(out, 'en-code-only.html'), a);
let b = a; for (const [f, t] of TEXT) b = edit(b, f, t);
b = edit(b, "'Shared link not applied; the page is unchanged.'", "'The shared link was not applied; the page is unchanged.'", { all: true });   // a JavaScript string, twice
fs.writeFileSync(path.join(out, 'en-text-and-code.html'), b);
console.log(JSON.stringify({ code_edits: CODE.length, text_edits: TEXT.length + 1, out }));
