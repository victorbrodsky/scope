// The language suggester's lines for all 27 languages (lang-offers.json), each in the language it offers; a termbase's
// resources.offer/go/no wins where it exists. Every page carries the whole table, so the line is there for any language the page can
// reach, including one its own build did not list (a language the site's languages.json names later).
//   offersTable(termbaseDir) -> { code: { offer, go, no, dir } }
import fs from 'node:fs';
import path from 'node:path';
const HERE = path.dirname(new URL(import.meta.url).pathname);
export function offersTable(tbDir) {
  const base = JSON.parse(fs.readFileSync(path.join(HERE, 'lang-offers.json'), 'utf8')).offers;
  const out = {};
  for (const [c, e] of Object.entries(base)) {
    let r = {};
    try { r = (JSON.parse(fs.readFileSync(path.join(tbDir || path.join(HERE, '..', 'termbase'), c + '.json'), 'utf8')).resources) || {}; } catch (err) { r = {}; }
    const src = r.offer && r.go && r.no ? r : e;
    out[c] = { offer: src.offer, go: src.go, no: src.no, dir: e.dir === 'rtl' ? 'rtl' : 'ltr' };
  }
  return out;
}
