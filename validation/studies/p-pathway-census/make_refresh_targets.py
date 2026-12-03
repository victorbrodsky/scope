#!/usr/bin/env python3
"""List the pathways of the census that match the given radio values, for a re-read (refresh_rows.sh).
Run: python3 make_refresh_targets.py style=fda perfMetric=auprc sampling=natural
     several sets in one re-read: python3 make_refresh_targets.py style=fda perfMetric=auprc sampling=natural --or outcome=multi sampling=natural
Writes raw/refresh-signatures.json (every matching pathway of pathway-census.csv) and raw/refresh-signatures-readable.json (those of
them that the readable-build sample holds)."""
import csv, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
G = ['phase', 'mode', 'timing', 'continuousMethod', 'style', 'outcome', 'sampling', 'perfMetric', 'prognosticEndpoint', 'multTest']
groups, cur = [], []
for a in sys.argv[1:] + ['--or']:
    if a == '--or':
        if cur: groups.append(dict(x.split('=', 1) for x in cur))
        cur = []
    else: cur.append(a)
assert groups and all(g and all(k in G for k in g) for g in groups), 'give one or more of ' + ', '.join(G) + ' as name=value (sets separated by --or)'
rows = list(csv.DictReader(open(os.path.join(HERE, 'pathway-census.csv'), encoding='utf-8')))
sel = [r['signature'] for r in rows if any(all(r[k] == v for k, v in g.items()) for g in groups)]
# order so that consecutive targets differ in one radio (the chart method last)
key = lambda s: (lambda v: (v[1], v[5], v[0], v[2], v[4], v[6], v[7], v[8], v[9], v[3]))(s.split('|'))
sel.sort(key=key)
sample = set()
for name in ('sample-signatures.json', 'sample-signatures-nonok-rest.json'):
    p = os.path.join(HERE, 'raw', name)
    if os.path.exists(p):
        sample |= set(json.load(open(p)))
json.dump(sel, open(os.path.join(HERE, 'raw', 'refresh-signatures.json'), 'w'), indent=0)
json.dump([s for s in sel if s in sample], open(os.path.join(HERE, 'raw', 'refresh-signatures-readable.json'), 'w'), indent=0)
print('pathways to re-read', len(sel), '; of them in the readable-build sample', sum(1 for s in sel if s in sample))
