// The page-translation scripts the tour pipeline borrows from: the language table (lib/langs.mjs) and the termbases
// (termbase/<lang>.json). scripts-v2 is preferred; scripts-v1 is used only when scripts-v2 is absent (no lib/langs.mjs there).
// One folder serves the whole run: a language whose termbase that folder lacks gets none (no per-file mixing of v1 and v2).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const SCRIPT_FOLDERS = ['scripts-v2', 'scripts-v1'];

// base: the folder that holds scripts-v2/ and scripts-v1/ (internationalization/). Returns { dir, name } or null.
export function resolveScripts(base) {
  for (const name of SCRIPT_FOLDERS) {
    const dir = path.join(base, name);
    if (fs.existsSync(path.join(dir, 'lib', 'langs.mjs'))) return { dir, name };
  }
  return null;
}

export async function loadLangs(scripts) {
  const mod = await import(pathToFileURL(path.join(scripts.dir, 'lib', 'langs.mjs')).href);
  if (!mod.LANGS) throw new Error(`${scripts.name}/lib/langs.mjs exports no LANGS`);
  return mod.LANGS;
}

export const termbasePath = (scripts, lang) => path.join(scripts.dir, 'termbase', `${lang}.json`);

// The language's English name: the table's enName (scripts-v2), else the platform's name for the code, else the native name.
export function englishName(lang, L) {
  if (lang === 'en') return 'English';
  if (L && L.enName) return L.enName;
  try { const n = new Intl.DisplayNames(['en'], { type: 'language' }).of(lang); if (n && n !== lang) return n; } catch (e) { /* unknown code */ }
  return (L && L.name) || lang;
}

// The page labels a termbase rewrites on the whole built page (scripts-v2: resources.labels, e.g. "95% UI" -> "II 95%").
export function termbaseLabels(tb) {
  const r = (tb && tb.resources && tb.resources.labels) || {};
  return Object.entries(r).filter(([from, to]) => from && typeof to === 'string' && to && from !== to);
}

// Apply them to one text, as the v2 builder applies them to the page (every occurrence).
export function applyLabels(text, labels) {
  let s = String(text);
  for (const [from, to] of labels) s = s.split(from).join(to);
  return s;
}
