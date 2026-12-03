#!/usr/bin/env python3
"""List the chart-method and correction variants that are not yet in pathway-census.csv: for every primary pathway, each
combination of the chart methods and corrections it offers. Writes raw/leaf-missing-signatures.json (targets for walk.js)."""
import csv, json, os
HERE = os.path.dirname(os.path.abspath(__file__))
rows = list(csv.DictReader(open(os.path.join(HERE, 'pathway-census.csv'), encoding='utf-8')))
walked = {r['signature'] for r in rows}
missing = set()
for r in rows:
    if r['walk_kind'] != 'primary':
        continue
    cms = [x for x in r['leaf_options_continuousMethod'].split(',') if x] or [None]
    mts = [x for x in r['leaf_options_multTest'].split(',') if x] or [None]
    for cm in cms:
        for mt in mts:
            v = r['signature'].split('|')
            if cm:
                v[3] = cm
            if mt:
                v[9] = mt
            s = '|'.join(v)
            if s not in walked:
                missing.add(s)
# order so that consecutive targets differ in one radio (the chart method last)
key = lambda s: (lambda v: (v[1], v[5], v[0], v[2], v[4], v[6], v[7], v[8], v[9], v[3]))(s.split('|'))
json.dump(sorted(missing, key=key), open(os.path.join(HERE, 'raw', 'leaf-missing-signatures.json'), 'w'))
print('walked', len(walked), 'missing leaf combinations', len(missing), 'full product', len(walked) + len(missing))
