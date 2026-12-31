#!/usr/bin/env python3
"""Working analysis of pathway-census.csv: where one radio leaves the Total unchanged, what the labels and the methods text say per
design, and the data behind the phase and role tables of summary.md. Writes raw/analysis.txt (a working file, not a deliverable).
Run: python3 analyze.py"""
import csv, os, re, collections

HERE = os.path.dirname(os.path.abspath(__file__))
rows = list(csv.DictReader(open(os.path.join(HERE, 'pathway-census.csv'), encoding='utf-8')))
G = ['phase', 'mode', 'timing', 'continuousMethod', 'style', 'outcome', 'sampling', 'perfMetric', 'prognosticEndpoint', 'multTest']
out = []
P = lambda *a: out.append(' '.join(str(x) for x in a))

P('pathways', len(rows), 'primary', sum(r['walk_kind'] == 'primary' for r in rows))
P('distinct (status, Total, formula-200, methods-200):', len({(r['status'], r['total_raw'], r['active_formula_200'], r['methods_200']) for r in rows}))
P('distinct (status, Total, formula-200):', len({(r['status'], r['total_raw'], r['active_formula_200']) for r in rows}))
P('distinct Totals:', len({r['total_raw'] for r in rows}))

# A. one radio varied, the other nine equal: which values give the same Total and formula
P('\n=== A. One radio varied (the other nine equal): share of value pairs with identical status, Total and Active formula (first 200 chars)')
for d in G:
    others = [g for g in G if g != d]
    grp = collections.defaultdict(list)
    for r in rows:
        grp[tuple(r[g] for g in others)].append(r)
    same = collections.Counter(); tot = collections.Counter(); ex = {}
    for k, rs in grp.items():
        if len(rs) < 2:
            continue
        for i in range(len(rs)):
            for j in range(i + 1, len(rs)):
                a, b = rs[i], rs[j]
                key = (a['mode'], a['phase_group'], a['outcome'], a['timing']) if d not in ('mode', 'outcome', 'timing', 'phase') else tuple(a[g] for g in ('mode', 'phase_group', 'outcome', 'timing') if g != d and not (d == 'phase' and g == 'phase_group'))
                tot[key] += 1
                if (a['status'], a['total_raw'], a['active_formula_200']) == (b['status'], b['total_raw'], b['active_formula_200']):
                    same[key] += 1
                    ex.setdefault(key, (a[d], b[d], a['total_card'], a['signature']))
    P(f'\n-- {d}: pairs {sum(tot.values())}, identical {sum(same.values())}')
    for k in sorted(same, key=lambda x: -same[x])[:40]:
        P('   ', k, f'{same[k]}/{tot[k]}', 'e.g.', ex[k])

# B. methods opening by phase and mode
P('\n=== B. Opening of the methods paragraph (first 70 characters) by phase group and mode')
c = collections.Counter((r['phase_group'], r['mode'], r['timing'], (r['methods_200'] or '')[:70]) for r in rows)
for k in sorted(c):
    P('   ', k, c[k])

# C. labels
P('\n=== C. Total label and unit by mode, outcome, phase group, timing')
c = collections.Counter((r['mode'], r['outcome'], r['phase_group'], r['timing'], r['total_label'], (r['total_unit'] or '')[:60]) for r in rows)
for k in sorted(c):
    P('   ', k, c[k])

# D. phase table data: Autonomous, enriched, first metric, leaf at defaults
P('\n=== D. Phase table data (Autonomous, enriched sampling; Se/Sp or the outcome\'s own metric; chart method and correction at their first option)')
def find(**kw):
    for r in rows:
        if all(r[k] == v for k, v in kw.items()):
            return r
    return None
for ph, tm in [('training-wsi', 'initial'), ('training-cnn', 'initial'), ('fine-tuning-imagenet', 'initial'), ('fine-tuning-foundation', 'initial'), ('validation', 'initial'), ('verification-samd', 'initial'), ('verification-ivd', 'initial'), ('validation', 'periodic'), ('validation', 'continuous'), ('verification-samd', 'periodic'), ('verification-ivd', 'periodic'), ('verification-samd', 'continuous')]:
    P(f'\n## {ph} / {tm}')
    for oc in ['single', 'multi', 'ordinal', 'cont-segmented', 'cont-correlation', 'prognostic-time-to-event']:
        for st in ['fda', 'cap-imperfect', 'cap-gold']:
            cand = [r for r in rows if r['mode'] == 'autonomous' and r['phase'] == ph and r['timing'] == tm and r['outcome'] == oc and r['style'] == st and r['sampling'] in ('enriched', 'n/a') and r['perfMetric'] in ('sesp', 'tdauc', 'c-index', 'n/a') and r['continuousMethod'] in ('cusum', 'n/a') and r['multTest'] in ('bonferroni', 'n/a')]
            if not cand:
                P(f'   {oc:26s} {st:14s} not offered')
                continue
            r = cand[0]
            P(f"   {oc:26s} {st:14s} {r['status']:12s} {r['total_card']:>10s} | {r['total_label']} | {r['perfMetric']} | {r['engines_table_s1']} || {(r['active_formula_200'] or '')[:150]}")

# E. role table data (validation, initial, enriched)
P('\n=== E. Role table data (validation, initial timing, enriched sampling, first metric or endpoint, first correction)')
for md in ['autonomous', 'assistive', 'hybrid']:
    for oc in ['single', 'multi', 'ordinal', 'cont-segmented', 'cont-correlation', 'prognostic-time-to-event']:
        for st in ['fda', 'cap-imperfect', 'cap-gold']:
            cand = [r for r in rows if r['mode'] == md and r['phase'] == 'validation' and r['timing'] == 'initial' and r['outcome'] == oc and r['style'] == st and r['sampling'] in ('enriched', 'n/a') and r['perfMetric'] in ('sesp', 'tdauc', 'c-index', 'n/a') and r['prognosticEndpoint'] in ('delta-c', 'n/a') and r['multTest'] in ('bonferroni', 'n/a')]
            if not cand:
                P(f'   {md:10s} {oc:26s} {st:14s} not offered')
                continue
            r = cand[0]
            P(f"   {md:10s} {oc:26s} {st:14s} {r['status']:12s} {r['total_card']:>10s} | {r['total_label']} | {r['total_unit'][:40]} | {r['engines_table_s1']} || {(r['active_formula_200'] or '')[:130]}")

# F. non-ok
P('\n=== F. Status other than ok')
c = collections.Counter((r['status'], r.get('status_reasons', '')[:80], r['mode'], r['outcome'], r['phase_group'], r['prognosticEndpoint']) for r in rows if r['status'] != 'ok')
for k in sorted(c, key=lambda x: -c[x]):
    P('   ', k, c[k])

# G. options offered: counts of pathways per value
P('\n=== G. Pathways per option')
for g in G:
    P('   ', g, dict(collections.Counter(r[g] for r in rows)))
open(os.path.join(HERE, 'raw', 'analysis.txt'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print('\n'.join(out[:6]))
print('written raw/analysis.txt,', len(out), 'lines')
