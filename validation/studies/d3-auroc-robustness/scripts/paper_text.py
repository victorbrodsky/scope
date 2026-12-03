#!/usr/bin/env python3
"""Study d3: the facts the paper cites and the supplementary table, from the result files (results/cells.csv, results/scope-values.json).
  python3 validation/studies/d3-auroc-robustness/scripts/paper_text.py <results dir> [--tables-dir <dir>]
writes <results dir>/paper-text.json and <results dir>/sup-auroc-robustness.md (and a copy in --tables-dir)."""
import csv, json, os, sys

NAMES = {'K1': 'AUROC 0.97, W = 0.05', 'K2': 'AUROC 0.97, W = 0.05, natural sampling (20% positive)', 'K3': 'AUROC 0.90, W = 0.05',
         'K4': 'AUROC 0.80, W = 0.05', 'K5': 'AUROC 0.97, W = 0.03', 'K6': 'AUROC 0.90, W = 0.05, natural sampling (10% positive)',
         'F1': 'AUROC 0.97 against 0.87', 'F2': 'AUROC 0.97 against 0.92', 'F3': 'AUROC 0.97 against 0.87, natural sampling (20% positive)', 'F4': 'AUROC 0.85 against 0.75'}
f = lambda x: float(x)
T = lambda x: str(x).upper() == 'TRUE'


def read(R):
    rows = list(csv.DictReader(open(os.path.join(R, 'cells.csv'), encoding='utf-8')))
    sv = json.load(open(os.path.join(R, 'scope-values.json'), encoding='utf-8'))
    return rows, sv


def rng(xs, d=3):
    return ('%.*f' % (d, min(xs))) if min(xs) == max(xs) else ('%.*f to %.*f' % (d, min(xs), d, max(xs)))


def facts(R):
    rows, sv = read(R)
    cap = [r for r in rows if r['style'] == 'cap']; fda = [r for r in rows if r['style'] == 'fda']
    lowC = min(cap, key=lambda r: f(r['rate'])); hiT = max(fda, key=lambda r: f(r['rate']))
    plans = {}
    for d in sv['designs']:
        x = [r for r in rows if r['design_id'] == d['id']][0]
        plans[d['id']] = {'style': x['style'], 'count': int(f(x['count'])), 'sampling': x['sampling'], 'qU': None if x['q_upper'] in ('', 'NA') else f(x['q_upper']), 'qL': None if x['q_lower'] in ('', 'NA') else f(x['q_lower']),
                          'earlier_count': None if x['earlier_count'] in ('', 'NA') else int(f(x['earlier_count']))}
    return {'development': os.path.basename(os.path.normpath(R)).endswith('-dev'), 'n_cap': len(cap), 'cap_within': sum(T(r['within']) for r in cap),
            'n_fda': len(fda), 'fda_within': sum(T(r['within']) for r in fda), 'min_coverage': round(f(lowC['rate']), 4), 'min_coverage_cell': [lowC['design_id'], lowC['family'], lowC['ratio']],
            'min_coverage_limit': f(lowC['limit']), 'max_type1': round(f(hiT['rate']), 4), 'max_type1_cell': [hiT['design_id'], hiT['family'], hiT['ratio']], 'max_type1_limit': f(hiT['limit']),
            'earlier_coverage': [round(min(f(r['earlier_coverage']) for r in cap), 4), round(max(f(r['earlier_coverage']) for r in cap), 4)],
            'earlier_coverage_criterion_shapes_min': round(min(f(r['earlier_coverage']) for r in cap), 4),
            'plans': plans, 'n_sim': max(int(f(r['n_sim'])) for r in rows)}


def sup_table(R):
    rows, sv = read(R); F = facts(R)
    lab = lambda r: ('binormal' if r['family'] == 'binormal' else 'logistic' if r['family'] == 'bilogistic' else 'bi-exponential') + ('' if r['ratio'] in ('', 'NA') else ', ratio %s' % r['ratio'])
    out = ['**Table {TS:auroc-robustness}.** The AUROC plans of SCOPE under score shapes other than the planning model. *Simulation.* At the counts and '
           'multipliers SCOPE publishes, the coverage of the planned interval (estimation route) and the type I error of the planned score-form test '
           '(testing route), under normal and logistic scores whose spreads differ by up to a factor of 2 and the bi-exponential shape. Each simulated study '
           'has the cases SCOPE plans and is analyzed with the planned interval or test; the AUROC is held at the anticipated value (coverage) or at the floor '
           '(type I error).', '']
    designs = [d['id'] for d in sv['designs']]
    out.append('| Design | Evaluable cases | Multipliers q~U~ / q~L~ | Lowest coverage or highest type I error (shape) | Cells within the criterion | Earlier plan: cases; coverage |')
    out.append('|---|---|---|---|---|---|')
    for i in designs:
        x = [r for r in rows if r['design_id'] == i]; p = F['plans'][i]
        cases = ('%d cases' % p['count']) if p['sampling'] == 'natural' else ('%d + %d' % (p['count'], p['count']))
        if p['style'] == 'cap':
            lo = min(x, key=lambda r: f(r['rate'])); hm = [f(r['earlier_coverage']) for r in x]
            oc = ('%d cases' % p['earlier_count']) if p['sampling'] == 'natural' else ('%d + %d' % (p['earlier_count'], p['earlier_count']))
            out.append('| %s | %s | %.3f / %.3f | %.4f (%s) | %d of %d | %s; %s |' % (NAMES[i], cases, p['qU'], p['qL'], f(lo['rate']), lab(lo), sum(T(r['within']) for r in x), len(x), oc, rng(hm, 3)))
        else:
            hi = max(x, key=lambda r: f(r['rate']))
            out.append('| %s | %s | (test) | %.4f (%s) | %d of %d | |' % (NAMES[i], cases, f(hi['rate']), lab(hi), sum(T(r['within']) for r in x), len(x)))
    out += ['', 'AUROC, area under the receiver operating characteristic curve; W, target half-width; SE, standard error. Planned interval: [expit(logit A - q~U~S), '
            'expit(logit A + q~L~S)], S = V^1/2^/(A(1 - A)) with V the DeLong variance[@DeLong1988] of the empirical AUROC; earlier plan (SCOPE before this '
            'revision): the logit interval with the large-sample Hanley-McNeil standard error at the estimate and z~0.975~[@Hanley1982], at the count of its '
            'closed form. Planned test: (A - AUROC~0~)/SE~0~ > z~0.975~ with the large-sample '
            'Hanley-McNeil standard error at the floor. Shapes: normal and logistic scores with the positive-score SD 0.5, 0.59, 0.71, 0.84, 1, 1.41 and 2 times '
            'the negative-score SD, and bi-exponential scores; %s simulated studies per cell. Criteria fixed in advance: coverage at least 0.95 - 3 SE - 0.006; '
            'type I error at most 0.025 + 3 SE + 0.003. Source: `validation/d3-auroc-robustness/results/cells.csv`.' % format(F['n_sim'], ',')]
    return '\n'.join(out) + '\n'


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    R = os.path.abspath(sys.argv[1]); d = {'facts': facts(R), 'sup_table': sup_table(R)}
    json.dump(d, open(os.path.join(R, 'paper-text.json'), 'w', encoding='utf-8'), indent=1)
    open(os.path.join(R, 'sup-auroc-robustness.md'), 'w', encoding='utf-8').write(d['sup_table'])
    if '--tables-dir' in sys.argv:
        open(os.path.join(sys.argv[sys.argv.index('--tables-dir') + 1], 'sup-auroc-robustness.md'), 'w', encoding='utf-8').write(d['sup_table'])
    print('wrote paper-text.json and sup-auroc-robustness.md in', os.path.relpath(R))
