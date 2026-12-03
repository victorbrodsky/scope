#!/usr/bin/env python3
"""#566 follow-up: the simulation cells (sim_outside.R) from the plans that read_plans.js read from one build.
  python3 make_cells.py plans.json cells.csv [share]
share: 'observed' (the metric of the observed table, the analysis SCOPE stated before the follow-up) or 'planned' (MCC and F1 at the planned
share 0.5 when CV_u > 0, the analysis the methods state after it). Parts of a class: the planned units of a class (perRowTarget) in whole
parts of 25 units. The drift test: misses among the positives, null 1 - Se = 0.05, alternative 0.10, at the level of the arm's check."""
import csv, json, math, sys
plans = json.load(open(sys.argv[1], encoding='utf-8')); plans = plans['plans'] if isinstance(plans, dict) else plans; share = sys.argv[3] if len(sys.argv) > 3 else 'observed'
P = {'imp': dict(p0=0.90, pi=0.5, ra=0.95, rb=0.95, se=0.95, sp=0.95), 'ba': dict(se=0.95, sp=0.95, m0=0.90), 'mcc': dict(se=0.95, sp=0.95, m0=0.80),
     'f1': dict(se=0.95, sp=0.95, m0=0.90), 'hybq0-drift': dict(p0=0.05, p1=0.10), 'aut-drift': dict(p0=0.05, p1=0.10)}
cols = ['cell', 'kind', 'm', 'cv', 'rho', 'parts', 'parts2', 'n0', 'D', 'alpha', 'stated', 'p0', 'p1', 'pi', 'ra', 'rb', 'se', 'sp', 'm0', 'pefix', 'nsim']
rows = []
for r in plans:
    if r.get('status') != 'ok' or r.get('miss'):
        sys.exit('plan %s: status %s, inputs not set %s' % (r['id'], r.get('status'), r.get('miss')))
    k = r['kind']; per = float(r['perRowTarget'][0]); ev = float(r['perRowEval'][0]) if r.get('perRowEval') else per / float(r['D'])
    kind = 'drift' if k.endswith('drift') else k
    alpha = float(r['alpha']) if (kind == 'drift' and r.get('alpha')) else 0.025
    row = dict(cell=r['id'], kind=kind, m=25, cv=r['cv'], rho=r['rho'], parts=math.ceil(per / 25 - 1e-9), parts2='NA', n0=round(ev, 3), D=round(float(r['D']), 6), alpha=alpha, stated=0.80,
               pefix=('0.5' if (share == 'planned' and k in ('mcc', 'f1') and r['cv'] > 0) else 'NA'),
               nsim=(200000 if k.endswith('drift') else (100000 if k in ('mcc', 'f1') else 20000)))   # the designs that the follow-up changes, more precisely
    for c in cols:
        row.setdefault(c, P[k].get(c, 'NA'))
    rows.append(row)
w = csv.DictWriter(open(sys.argv[2], 'w', newline=''), fieldnames=cols); w.writeheader(); w.writerows(rows)
print('%d cells' % len(rows))
