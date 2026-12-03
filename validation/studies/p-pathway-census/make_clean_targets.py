#!/usr/bin/env python3
"""List the walked pathways that were read while a leaf group that the design hides held a value other than the page default
(the monitoring-chart method other than CUSUM under initial or periodic timing, or a correction other than Bonferroni in a design
that hides the correction card). Inside one page the walk visits many leaf combinations, so a hidden leaf group can keep the value
of the combination visited before. These pathways are read again on pages on which the hidden group was never moved:

  raw/clean-signatures-chart.json       hidden chart method not CUSUM; no target of this list has continuous timing, so the chart
                                        card is never shown and the hidden chart stays at CUSUM
  raw/clean-signatures-correction.json  hidden correction not Bonferroni; no target of this list shows the correction card, so the
                                        hidden correction stays at Bonferroni

Run: python3 make_clean_targets.py   (after build_tables.py; reads the raw walk files)
Then: node walk.js --build <minified> --out raw/walk-minified-clean-chart.jsonl --targets raw/clean-signatures-chart.json --conc 2
      node walk.js --build <minified> --out raw/walk-minified-clean-correction.jsonl --targets raw/clean-signatures-correction.json --conc 2
      cat raw/walk-minified-clean-chart.jsonl raw/walk-minified-clean-correction.jsonl > raw/walk-minified-refresh.jsonl
build_tables.py and consistency_check.py let these re-read rows replace the rows with the same signature."""
import gzip, json, os
HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT = {'continuousMethod': 'cusum', 'multTest': 'bonferroni'}


def load(name):
    p = os.path.join(HERE, 'raw', name)
    f = open(p, encoding='utf-8') if os.path.exists(p) else (gzip.open(p + '.gz', 'rt', encoding='utf-8') if os.path.exists(p + '.gz') else None)
    if f is None:
        return []
    with f:
        return [json.loads(x) for x in f if x.strip()]


seen, chart, corr = set(), [], []
for r in load('walk-minified.jsonl') + load('walk-minified-leaf.jsonl'):
    if r.get('type') != 'pathway' or r['sig'] in seen:
        continue
    seen.add(r['sig'])
    hv = r.get('hiddenValues') or {}
    if hv.get('continuousMethod') not in (None, DEFAULT['continuousMethod']):
        assert r['radios']['timing'] != 'continuous', r['sig']
        chart.append(r['sig'])
    if hv.get('multTest') not in (None, DEFAULT['multTest']):
        assert r['radios']['multTest'] == 'n/a', r['sig']
        corr.append(r['sig'])
key = lambda s: (lambda v: (v[1], v[5], v[0], v[2], v[4], v[6], v[7], v[8], v[9], v[3]))(s.split('|'))
json.dump(sorted(chart, key=key), open(os.path.join(HERE, 'raw', 'clean-signatures-chart.json'), 'w'), indent=0)
json.dump(sorted(corr, key=key), open(os.path.join(HERE, 'raw', 'clean-signatures-correction.json'), 'w'), indent=0)
print('read with a hidden chart method other than CUSUM:', len(chart), '; with a hidden correction other than Bonferroni:', len(corr), '; in both lists:', len(set(chart) & set(corr)))
