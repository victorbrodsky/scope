#!/usr/bin/env python3
"""Pick the pathways re-run on the readable build: every pathway whose status is not ok, plus a seeded stratified random
sample (five per mode x outcome x phase group (all of a group that has fewer), drawn from the walked pathways). Writes raw/sample-signatures.json.
Run after the first pass (the sample is then drawn from the first-pass pathways, so the readable-build run can start while the second
pass walks). After the second pass, `python3 make_sample.py --remaining-nonok` lists the pathways of the complete census whose status is
not ok and that the first sample does not hold (raw/sample-signatures-nonok-rest.json)."""
import csv, json, os, random, collections, sys
HERE = os.path.dirname(os.path.abspath(__file__))
rows = list(csv.DictReader(open(os.path.join(HERE, 'pathway-census.csv'), encoding='utf-8')))
if '--remaining-nonok' in sys.argv:
    first = set(json.load(open(os.path.join(HERE, 'raw', 'sample-signatures.json'))))
    rest = sorted(r['signature'] for r in rows if r['status'] != 'ok' and r['signature'] not in first)
    json.dump(rest, open(os.path.join(HERE, 'raw', 'sample-signatures-nonok-rest.json'), 'w'), indent=0)
    print('non-ok pathways in the census', sum(1 for r in rows if r['status'] != 'ok'), 'not in the first sample', len(rest))
    sys.exit(0)
random.seed(20261122)
by = collections.defaultdict(list)
for r in rows:
    by[(r['mode'], r['outcome'], r['phase'])].append(r)
pick = {r['signature'] for r in rows if r['status'] != 'ok'}
n_nonok = len(pick)
for k in sorted(by):
    ok = [r for r in by[k] if r['status'] == 'ok']
    for r in random.sample(ok, min(5, len(ok))):
        pick.add(r['signature'])
json.dump(sorted(pick), open(os.path.join(HERE, 'raw', 'sample-signatures.json'), 'w'), indent=0)
print('non-ok', n_nonok, 'groups', len(by), 'sample size', len(pick))
