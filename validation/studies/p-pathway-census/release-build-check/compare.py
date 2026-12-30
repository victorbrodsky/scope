#!/usr/bin/env python3
"""The 1,983 pathways of the census (each at the first correction and chart option) read again on the build that was released
(commit 74de6483, the re-release of 2026-12-29), compared with the census, which read an earlier build of release 93.40 (commit 4b859f3e). (#818)

  walk:    NODE_PATH=<Playwright> node ../walk.js --build <released index.html> --out walk.jsonl --targets primary-signatures.json --conc 3
  compare: python3 compare.py walk.jsonl <released index.html>     writes release-build-check.csv and prints the summary
"""
import csv, hashlib, json, os, sys
H = os.path.dirname(os.path.abspath(__file__))
base = {r['signature']: r for r in csv.DictReader(open(os.path.join(H, '..', 'pathway-census.csv'), encoding='utf-8'))}
want = json.load(open(os.path.join(H, 'primary-signatures.json'), encoding='utf-8'))
rows = {}
for l in open(sys.argv[1], encoding='utf-8'):
    x = json.loads(l) if l.strip() else {}
    if x.get('type') == 'pathway':
        rows[x['sig']] = x['snap']
sha = hashlib.sha256(open(sys.argv[2], 'rb').read()).hexdigest()
out, diff = [], []
for s in want:
    b, n = base[s], rows.get(s)
    if n is None:
        diff.append((s, 'not read')); continue
    raw = n['nTotal']
    same_raw = abs(float(b['total_raw']) - float(raw)) <= 1e-9 * max(1.0, abs(float(raw)))
    ok = same_raw and b['total_card'] == n['card'] and b['status'] == n['status']
    out.append([s, b['total_raw'], raw, b['total_card'], n['card'], n['status'], 'yes' if ok else 'no'])
    if not ok:
        diff.append((s, b['total_raw'], raw, b['total_card'], n['card'], b['status'], n['status']))
with open(os.path.join(H, 'release-build-check.csv'), 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f); w.writerow(['signature', 'total_raw_census', 'total_raw_released_build', 'total_card_census', 'total_card_released_build', 'status_released_build', 'identical']); w.writerows(out)
print('released build SHA-256 %s\npathways %d, read %d, identical total, card and status %d, different %d' % (sha, len(want), len(rows), sum(r[-1] == 'yes' for r in out), len(diff)))
for d in diff[:20]:
    print('  ', d)
sys.exit(1 if diff else 0)
