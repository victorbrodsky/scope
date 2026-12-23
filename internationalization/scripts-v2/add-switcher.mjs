#!/usr/bin/env node
// RETIRED (the language-selector ticket of #748): the language switcher is now added by
// internationalization/i18n-lang-selector/patch-lang-selector.mjs, which shows the selector and the suggester only for the languages a page
// can really reach (the site's languages.json over http, the pages themselves on file://) and patches the manual too. This wrapper keeps the
// old command working for the calculator:
//   node add-switcher.mjs <in.html> <out.html> [--langs en,es]
//   ==  node ../i18n-lang-selector/patch-lang-selector.mjs --calculator <in.html> <out.html> [--langs en,es]
// The manual: node ../i18n-lang-selector/patch-lang-selector.mjs --manual <manual/index.html> <manual-switch.html>
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const here = path.dirname(new URL(import.meta.url).pathname);
const r = spawnSync(process.execPath, [path.join(here, '..', 'i18n-lang-selector', 'patch-lang-selector.mjs'), '--calculator', ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(r.status == null ? 1 : r.status);
