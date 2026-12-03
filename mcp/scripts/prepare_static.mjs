#!/usr/bin/env node
// Copies the calculator files from the repository root into a static folder for the server (and the hosting), and inserts the page
// interface (window.SCOPE_API) there when the build does not have it yet, with the page patcher (mcp/page/patch_page.py).
//   node scripts/prepare_static.mjs --repo <repository root> --out <folder> [--patcher <patch_page.py>]
// Copies: index.html, pathology-ai-sample-size-calculator.html, scope-release-notes.json, manual/, tour/ (without tour/audio-segments/generated),
// and when present llms.txt, CITATION.cff, LICENSE, LICENSE-docs, NOTICE, TRADEMARKS.md, integrations/listing/privacy-policy.html -> privacy.html,
// integrations/listing/terms-of-use.html -> terms.html (a missing optional file is reported).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
function arg(n, d) { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; }

export function prepareStatic({ repo, out, patcher = null, log = (m) => process.stderr.write(m + '\n') }) {
  repo = path.resolve(repo); out = path.resolve(out);
  const need = ['index.html', 'pathology-ai-sample-size-calculator.html', 'scope-release-notes.json'];
  for (const f of need) if (!fs.existsSync(path.join(repo, f))) throw new Error(`${f} is missing in ${repo} (pass --repo <repository root>)`);
  fs.mkdirSync(out, { recursive: true });
  for (const f of need) fs.copyFileSync(path.join(repo, f), path.join(out, f));
  const skip = (src) => src.includes(path.join('tour', 'audio-segments', 'generated')) || path.basename(src).startsWith('.');
  for (const d of ['manual', 'tour']) if (fs.existsSync(path.join(repo, d))) fs.cpSync(path.join(repo, d), path.join(out, d), { recursive: true, filter: (s) => !skip(s) });
  const optional = [['llms.txt', 'llms.txt'], ['CITATION.cff', 'CITATION.cff'], ['LICENSE', 'LICENSE'], ['LICENSE-docs', 'LICENSE-docs'], ['NOTICE', 'NOTICE'], ['TRADEMARKS.md', 'TRADEMARKS.md'],
    [path.join('integrations', 'listing', 'privacy-policy.html'), 'privacy.html'], [path.join('integrations', 'listing', 'terms-of-use.html'), 'terms.html']];
  const missing = [];
  for (const [src, dst] of optional) {
    const p = path.join(repo, src);
    if (fs.existsSync(p)) fs.copyFileSync(p, path.join(out, dst)); else missing.push(src);
  }
  if (missing.length) log('warning: not found in the repository (not served): ' + missing.join(', '));
  if (!fs.readFileSync(path.join(out, 'index.html'), 'utf8').includes('SCOPE_API')) {
    const cands = [patcher, path.join(repo, 'mcp', 'page', 'patch_page.py'), path.join(repo, 'development-notes', 'hand-off-93-36-materials', 'mcp', 'page', 'patch_page.py'), path.resolve(HERE, '..', '..', 'page', 'patch_page.py')].filter(Boolean);
    const pp = cands.find((c) => fs.existsSync(c));
    if (!pp) throw new Error('index.html has no window.SCOPE_API and no page patcher (patch_page.py) was found; pass --patcher <path>');
    log('index.html has no window.SCOPE_API: patching the copy in ' + out + ' with ' + pp);
    const r = spawnSync('python3', [pp], { cwd: out, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });
    if (r.status !== 0) throw new Error('the page patcher failed:\n' + (r.stdout || '') + (r.stderr || ''));
    log((r.stdout || '').trim());
  }
  return { out, missing };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const r = prepareStatic({ repo: arg('--repo', process.cwd()), out: arg('--out', path.resolve(HERE, '..', 'static')), patcher: arg('--patcher', null) });
    process.stderr.write('static files ready in ' + r.out + '\n');
  } catch (e) { process.stderr.write('prepare_static failed: ' + e.message + '\n'); process.exit(1); }
}
