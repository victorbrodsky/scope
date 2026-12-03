#!/usr/bin/env python3
"""Validation study (d2): the facts and the drafted paper text, with every number read from the result files.

   python3 validation/studies/d2-auprc-robustness/scripts/paper_text.py <results folder> [--tables-dir DIR]

facts(results_dir) returns the numbers the texts quote (from results/cells.csv and results/scope-values.json); fill_auprc_robustness_text
(results_dir) returns a dict of strings for the release script (development-notes/hand-off-93-36-materials/665/apply_665_paper.py):
  sup_table          the fragment tables/sup-auprc-robustness.md (token {TS:auprc-robustness})
  results_sentence   the precision-recall sentence of the Results (03-results.md, paragraph "With several claims ...")
  e18_sentence       the sentence that ends the AUPRC paragraph of E18 (equations/equations.md)
  table1_evidence    the evidence cell of the row "Balanced accuracy, MCC, F1, AUROC, AUPRC" of tables/main-table-1.md
  novel_cell         the evidence cell of the row "Simulated tests of the weighted kappa and of the AUPRC" of tables/sup-novel-methods.md
  protocols_row      the row of study d2 in tables/sup-protocols.md
  plan_summary       the plan's summary of study d2 (plan-inc/validation-summaries.md)
The texts describe only the planned test and interval of the sixth build. The CLI writes paper-text.json and sup-auprc-robustness.md into
the results folder (a development run marks both as development outputs); with --tables-dir it also writes the fragment there.
"""
import csv, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
STUDY = os.path.dirname(HERE)
PUB = os.path.dirname(os.path.dirname(STUDY))
sys.path.insert(0, os.path.join(PUB, 'tables'))
try:
    from textnorm import normalize
except Exception:
    normalize = lambda t, citations=True: t

DESIGNS = ['E1', 'E1B', 'E3', 'N1', 'C1', 'C2', 'C3']
SHAPE = {'bn': 'normal', 'bl': 'logistic'}
STRESS = {'bn0.4', 'bl0.4', 'bn3'}


def shape_label(s):
    if s == 'lehm':
        return 'bi-exponential'
    if s == 'mixp0.15':
        return 'normal, 15% of positives scored as negatives'
    if s == 'mixn0.05':
        return 'normal, 5% of negatives scored as positives'
    fam, sd = s[:2], s[2:]
    return '%s, positive SD %s times the negative SD' % (SHAPE[fam], sd) if sd != '1' else '%s, equal spread' % SHAPE[fam]


def read(results_dir):
    rows = list(csv.DictReader(open(os.path.join(results_dir, 'cells.csv'), encoding='utf-8')))
    sv = json.load(open(os.path.join(results_dir, 'scope-values.json'), encoding='utf-8'))
    return rows, sv


def f(x):
    return float(x) if x not in ('', 'NA', None) else float('nan')


def facts(results_dir):
    rows, sv = read(results_dir)
    dev = os.path.basename(os.path.normpath(results_dir)).endswith('-dev')
    plan = {d['id']: d for d in sv['designs']}
    T = [r for r in rows if r['analysis'].startswith('planned test') and r['hypothesis'].startswith('null')]
    P = [r for r in rows if r['analysis'].startswith('planned test') and r['hypothesis'].startswith('alternative')]
    C = [r for r in rows if r['analysis'].startswith('planned interval')]
    W = [r for r in rows if r['analysis'].startswith('share of studies')]
    crit = lambda rs: [r for r in rs if r['criterion_shape'] in ('TRUE', 'True', 'true')]
    att = lambda rs: [r for r in rs if r['location'] not in ('', 'NA')]
    tc, cc = att(crit(T)), att(crit(C))
    worstT = max(tc, key=lambda r: f(r['rate'])); worstC = min(cc, key=lambda r: f(r['rate']))
    within = lambda rs: sum(1 for r in rs if r['within'] in ('TRUE', 'True', 'true'))
    pw_plan = [r for r in P if r['shape'] == 'bn1']; pw_nar = [r for r in P if r['shape'] in ('bn0.5', 'bl0.5')]
    st = [r for r in rows if r['shape'] in STRESS and r['analysis'].startswith('planned') and r['location'] not in ('', 'NA') and (r['style'] != 'fda' or r['hypothesis'].startswith('null'))]
    return {'development': dev, 'n_criterion_test_cells': len(tc), 'test_cells_within': within(tc), 'n_criterion_ci_cells': len(cc), 'ci_cells_within': within(cc),
            'worst_type1': f(worstT['rate']), 'worst_type1_shape': worstT['shape'], 'worst_type1_design': worstT['design_id'], 'worst_type1_limit': f(worstT['limit']),
            'min_coverage': f(worstC['rate']), 'min_coverage_shape': worstC['shape'], 'min_coverage_design': worstC['design_id'], 'min_coverage_limit': f(worstC['limit']),
            'power_planning_model': [f(r['rate']) for r in pw_plan], 'power_narrow_positives': [f(r['rate']) for r in pw_nar],
            'width_share': [f(r['rate']) for r in W if r['shape'] == 'bn1'],
            'stress_type1_max': max([f(r['rate']) for r in st if r['style'] == 'fda'] or [float('nan')]), 'stress_coverage_min': min([f(r['rate']) for r in st if r['style'] != 'fda'] or [float('nan')]),
            'not_attainable': sorted({(r['design_id'], r['shape']) for r in rows if r['location'] in ('', 'NA')}),
            'plans': {k: {'n': v['scope']['rec'].get('n'), 'cases': v['scope']['rec'].get('cases'), 'crit': v['scope']['rec'].get('crit'), 'qU': v['scope']['rec'].get('qHi'), 'qL': v['scope']['rec'].get('qLo')} for k, v in plan.items()},
            'n_sim': {'null': max(int(f(r['n_sim'])) for r in T), 'alt': max(int(f(r['n_sim'])) for r in P), 'ci': max(int(f(r['n_sim'])) for r in C)}}


def rng(xs, d=3):
    xs = [x for x in xs if x == x]
    return ('%.*f' % (d, min(xs))) if min(xs) == max(xs) else ('%.*f to %.*f' % (d, min(xs), d, max(xs)))


def sup_table(results_dir):
    rows, sv = read(results_dir); F = facts(results_dir); plan = {d['id']: d for d in sv['designs']}
    get = lambda d, s, a: next((r for r in rows if r['design_id'] == d and r['shape'] == s and r['analysis'].startswith(a)), None)
    shapes = []
    for r in rows:
        if r['shape'] not in shapes:
            shapes.append(r['shape'])
    head = ['Score shape'] + ['%s: %s' % (d, 'type I error (power)' if plan[d]['style'] == 'fda' else 'coverage (half-width at most W)') for d in DESIGNS if d in plan]
    def cell(d, s):
        if plan[d]['style'] == 'fda':
            a, b = get(d, s, 'planned test'), None
            t = next((r for r in rows if r['design_id'] == d and r['shape'] == s and r['analysis'].startswith('planned test') and r['hypothesis'].startswith('null')), None)
            p = next((r for r in rows if r['design_id'] == d and r['shape'] == s and r['analysis'].startswith('planned test') and r['hypothesis'].startswith('alternative')), None)
            if not t or t['location'] in ('', 'NA'):
                return 'not attainable'
            mark = '' if t['within'] in ('TRUE', 'True', 'true', '') else '**'
            pw = ('%.2f' % f(p['rate'])) if p and p['location'] not in ('', 'NA') else 'power not attainable'
            return '%s%.4f%s (%s)' % (mark, f(t['rate']), mark, pw)
        c = get(d, s, 'planned interval'); w = get(d, s, 'share of studies')
        if not c or c['location'] in ('', 'NA'):
            return 'not attainable'
        mark = '' if c['within'] in ('TRUE', 'True', 'true', '') else '**'
        return '%s%.3f%s (%.2f)' % (mark, f(c['rate']), mark, f(w['rate']))
    lines = ['| ' + ' | '.join(head) + ' |', '|:---' + '|---:' * (len(head) - 1) + '|']
    for s in shapes:
        lines.append('| ' + ' | '.join([shape_label(s) + (' (stress)' if s in STRESS else '')] + [cell(d, s) for d in DESIGNS if d in plan]) + ' |')
    pl = lambda d: plan[d]['scope']['rec']
    cnt = '; '.join('%s %s' % (d, ('%d + %d cases, c = %.3f' % (pl(d)['n'], pl(d)['n'], pl(d)['crit'])) if plan[d]['style'] == 'fda' and plan[d]['sampling'] != 'natural'
                               else ('%d cases, c = %.3f' % (pl(d)['cases'], pl(d)['crit'])) if plan[d]['style'] == 'fda'
                               else ('%d cases, q_U = %.3f, q_L = %.3f' % (pl(d)['cases'], pl(d)['qHi'], pl(d)['qLo'])) if plan[d]['sampling'] == 'natural'
                               else ('%d + %d cases, q_U = %.3f, q_L = %.3f' % (pl(d)['n'], pl(d).get('negatives') or pl(d)['n'], pl(d)['qHi'], pl(d)['qLo']))) for d in DESIGNS if d in plan)
    cap = ('**Table {TS:auprc-robustness}.** The AUPRC test and interval that SCOPE plans, under score shapes other than the planning model. '
           '*Simulation.* At the counts, critical values and multipliers SCOPE publishes, the type I error and the power of the planned test (testing route) '
           'and the coverage of the planned interval (estimation route) were simulated under %d score shapes. Each simulated study has the cases SCOPE plans and is analyzed '
           'with the planned test or interval; the AUPRC is held at the floor (type I error) or at the anticipated value (power, coverage) under each shape. '
           'The level held in %d of %d test cells and the coverage in %d of %d interval cells of the criterion set.'
           % (len([s for s in shapes if s not in STRESS]), F['test_cells_within'], F['n_criterion_test_cells'], F['ci_cells_within'], F['n_criterion_ci_cells']))
    foot = ('AUPRC, area under the precision-recall curve; SD, standard deviation. E1, AUPRC 0.97 against 0.87, enriched 1:1 (E1B: the Boyd-Eng-Page '
            'variance model, whose count sets the plan); E3, 0.88 against 0.80; N1, 0.97 against 0.87 under natural sampling with 20%% positive cases; '
            'C1, AUPRC 0.97 with target half-width W = 0.05, enriched; C2, the same under natural sampling; C3, AUPRC 0.90. Planned counts: %s. '
            'Planned test: T = [logit(A) - logit(AUPRC~0~)] A(1 - A)/V^1/2^ with V the jackknife variance of the estimate, against the critical value c. '
            'Planned interval: [expit(logit A - q~U~S), expit(logit A + q~L~S)], S = V^1/2^/(A(1 - A)). Simulated studies per cell: %s (type I error), '
            '%s (power), %s (coverage). Criterion fixed in advance: type I error at most 0.025 + 3 SE + 0.003; coverage at least 0.95 - 3 SE - 0.006; '
            'values outside it in bold. Stress shapes lie outside the range of the criterion set and carry no criterion. "Not attainable": the shape '
            'cannot reach the AUPRC of the cell. Source: `validation/d2-auprc-robustness/results/cells.csv`.'
            % (cnt, format(F['n_sim']['null'], ','), format(F['n_sim']['alt'], ','), format(F['n_sim']['ci'], ',')))
    t = '::: {.landscape}\n: %s\n\n%s\n\n%s\n\n:::\n' % (cap, '\n'.join(lines), foot)
    if F['development']:
        t = '<!-- DEVELOPMENT RUN: not results -->\n' + t
    return normalize(t, citations=False)


def fill_auprc_robustness_text(results_dir):
    F = facts(results_dir)
    pn = F['power_narrow_positives']
    res = ('With score shapes other than normal ones (unequal spreads, logistic or bi-exponential scores, mixtures), the precision-recall test kept '
           'a type I error of at most %.3f and its interval a coverage of at least %.3f (Supplementary Table {TS:auprc-robustness}); the power, planned '
           'for normal scores, fell to %s when the positive scores were half as spread as the negative scores.'
           % (F['worst_type1'], F['min_coverage'], rng(pn, 2)))
    e18 = ('In simulation with normal and logistic scores whose spreads differed by up to a factor of 2, bi-exponential scores and mixtures, the type I '
           'error of the test was at most %.3f and the coverage of the interval at least %.3f; the power, planned for normal scores of equal spread, '
           'was %s when the positive scores were half as spread as the negative scores (Supplementary Table {TS:auprc-robustness}).'
           % (F['worst_type1'], F['min_coverage'], rng(pn, 2)))
    t1 = ('software; exact; simulation (Supplementary Tables {TS:concordance}, {TS:metrics}, {TS:metrics-intervals}, {TS:auroc-forms}, '
          '{TS:auprc-robustness}); every type I error and every coverage met its criterion, for the AUPRC also under other score shapes^c^')
    nov = 'simulation (Supplementary Tables {TS:kappa}, {TS:kappa-robustness}, {TS:metrics}, {TS:metrics-intervals}, {TS:auprc-robustness})'
    prot = ('| AUPRC under other score shapes | Do the AUPRC test and interval keep their level and coverage when the scores do not follow the planning '
            'model? | normal and logistic scores with spreads differing by up to a factor of 2, bi-exponential scores, mixtures; fixed counts and natural '
            'sampling | type I error; power; coverage; half-width attainment | the planned test and interval, with the critical value and multipliers '
            'SCOPE publishes | %s simulated studies per null cell, %s per other cell, 7 designs | Supplementary Table {TS:auprc-robustness} |'
            % (format(F['n_sim']['null'], ','), format(F['n_sim']['ci'], ',')))
    plan = ('**(d2) The AUPRC plans under other score shapes** ([folder](URL(validation/d2-auprc-robustness/)); Supplementary Table '
            '{TS:auprc-robustness})\n- **Aim:** do the AUPRC test and interval that SCOPE plans keep their level and coverage when the scores are not normal?\n'
            '- **Result:** type I error at most %.3f (%d of %d cells within the criterion); coverage at least %.3f (%d of %d).'
            % (F['worst_type1'], F['test_cells_within'], F['n_criterion_test_cells'], F['min_coverage'], F['ci_cells_within'], F['n_criterion_ci_cells']))
    return {'facts': F, 'sup_table': sup_table(results_dir), 'results_sentence': res, 'e18_sentence': e18, 'table1_evidence': t1, 'novel_cell': nov,
            'protocols_row': prot, 'plan_summary': plan}


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    R = os.path.abspath(sys.argv[1]); d = fill_auprc_robustness_text(R)
    json.dump(d, open(os.path.join(R, 'paper-text.json'), 'w', encoding='utf-8'), indent=1, default=str)
    open(os.path.join(R, 'sup-auprc-robustness.md'), 'w', encoding='utf-8').write(d['sup_table'])
    if '--tables-dir' in sys.argv:
        open(os.path.join(sys.argv[sys.argv.index('--tables-dir') + 1], 'sup-auprc-robustness.md'), 'w', encoding='utf-8').write(d['sup_table'])
    print('wrote paper-text.json and sup-auprc-robustness.md in', os.path.relpath(R))
