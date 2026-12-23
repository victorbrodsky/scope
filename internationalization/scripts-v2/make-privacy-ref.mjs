#!/usr/bin/env node
// #725 with #748: the reference labels of a language's privacy translation (translate.mjs --ref-tm): the calculator's control names
// (the page TM, where the language has one), the consent banner's buttons (mcp/deploy/site-analytics/i18n/<lang>.json) and the language
// suggester's decline button (lib/lang-offers.json), so that a label the policy quotes reads as the page and the banner show it.
//   node make-privacy-ref.mjs --lang es --i18n <site-analytics/i18n> --offers <lib/lang-offers.json> [--page-tm <es.tm.json>] --out <file>
import fs from 'node:fs';
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => { if (x.startsWith('--')) a.push([x.slice(2), all[i + 1]]); return a; }, []));
const units = {};
if (args['page-tm'] && fs.existsSync(args['page-tm'])) Object.assign(units, JSON.parse(fs.readFileSync(args['page-tm'], 'utf8')).units || {});
const en = JSON.parse(fs.readFileSync(args.i18n + '/../site-config.json', 'utf8'));
const tr = JSON.parse(fs.readFileSync(`${args.i18n}/${args.lang}.json`, 'utf8'));
const add = (e, t) => { if (e && t) units['banner:' + e] = { en: e, tr: t, status: 'machine', source: 'site-analytics i18n' }; };
for (const k of ['accept', 'decline', 'settings', 'save', 'settingsLink', 'privacyLink', 'prefTitle', 'necessaryTitle', 'analyticsTitle', 'moreTitle']) add(en.text[k], tr.text[k]);
for (const k of ['accept', 'decline', 'title']) add(en.textOptOut[k], tr.textOptOut[k]);
const off = JSON.parse(fs.readFileSync(args.offers, 'utf8')).offers || {};
if (off[args.lang] && off.en) add(off.en.no, off[args.lang].no);
fs.writeFileSync(args.out, JSON.stringify({ lang: args.lang, units }, null, 1));
console.log(JSON.stringify({ lang: args.lang, labels: Object.keys(units).length }));
