#!/usr/bin/env python3
"""Validation study (e): build the manuscript-ready markdown tables from the result files (no number is typed by hand).
Run from the repository root:  python3 validation/studies/e-imperfect-reference/scripts/make_tables.py
Writes results/tables.md."""
import csv, json, re
D = 'validation/studies/e-imperfect-reference/results/'
sv = json.load(open(D + 'scope-values.json'))['designs']
main = list(csv.DictReader(open(D + 'sim-main.csv')))
sens = list(csv.DictReader(open(D + 'sim-sensitivity.csv')))
simu = list(csv.DictReader(open(D + 'sim-simultaneous.csv')))
exact = {(r['cell'], r['rule'], r['class']): r for r in csv.DictReader(open(D + 'exact-enumeration.csv'))}
crit = {r['design_id']: r['criterion_met'] for r in csv.DictReader(open(D + 'summary.csv'))}
F = float
f = lambda x, d=3: ('%.' + str(d) + 'f') % F(x)
def pm(x, se, d=3):
    # value ± Monte Carlo SE; an SE that would print as zero is shown as an upper bound, a value below the last digit as "< 0.001"
    x = F(x); se = F(se); unit = 10 ** (-d)
    xs = ('< ' + f(unit, d)) if 0 < x < unit / 2 else f(x, d)
    ses = ('< ' + f(unit, d)) if se < unit / 2 else f(se, d)
    return xs + ' ± ' + ses
def rng(v, d=3):
    a, b = f(min(v), d), f(max(v), d)
    return a if a == b else a + ' to ' + b
def counts(c):
    return re.sub(r'\d{4,}', lambda m: format(int(m.group(0)), ','), c.replace('cohort ', 'cohort of '))
def missed(design_id):
    return ' **(criterion missed)**' if crit.get(design_id) == 'FALSE' else ''
def missed_any(ids):
    return ' **(criterion missed)**' if any(crit.get(i) == 'FALSE' for i in ids) else ''
WORD = {2: 'two', 3: 'three', 4: 'four', 5: 'five'}
RN = {'wilson': 'Wilson', 'exact': 'Clopper-Pearson'}
out = []

def cap_rows(cell, rule='wilson', src=None):
    return [r for r in (src or main) if r['cell'] == cell and r['coverage'] != 'NA' and r['rule'] == rule]

LABEL = {
    'E1': 'Default page: two classes, reference error 0.05, prevalence 0.50',
    'E2': 'Reference error 0.02',
    'E3': 'Reference error 0.10',
    'E4': 'Reference error 0.05, Target prevalence 0.10',
    'E5': 'Reference error 0.05, Target prevalence 0.30',
    'E6': 'Natural sampling, class shares 0.2 / 0.8, reference error 0.05',
    'E7': 'Three classes (Se 0.90, Sp 0.95), reference error 0.05, population prevalences 1/3 each',
    'E9': 'Three classes (Se 0.90, Sp 0.95), reference error 0.05, population prevalences 0.6 / 0.3 / 0.1',
    'E10': 'Four classes (Se 0.90, Sp 0.967), reference error 0.05, population prevalences 0.4 / 0.3 / 0.2 / 0.1',
    'E11': 'Five classes (Se 0.90, Sp 0.975), reference error 0.05, population prevalences 0.3 / 0.25 / 0.2 / 0.15 / 0.1',
    'E8': 'Default page with the width-assurance objective (0.80)',
    'G1': 'Gold reference, reference error 0 (anchor)',
}
MULTI = ['E7', 'E9', 'E10', 'E11']
out.append('**Table E1. Interval designs (CAP-style): coverage of the true sensitivity and specificity and attainment of the target half-width W = 0.05, at the evaluable counts SCOPE plans.**\n')
out.append('| Design | Evaluable cases (reference-positive + reference-negative per class, or cohort) | Parts to collect (SCOPE total) | Stated level | Simulated coverage of the true Se | Simulated coverage of the true Sp | Probability that both half-widths are at most W: SCOPE states | exact (R) | simulated |')
out.append('|---|---:|---:|---:|---:|---:|---:|---:|---:|')
for cell in ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E9', 'E10', 'E11', 'E8', 'G1']:
    g = sv[cell]; rr = cap_rows(cell); classes = sorted(set(r['class'] for r in rr), key=int)
    per_class = len(classes) > 1
    for c in classes:
        se = [r for r in rr if r['class'] == c and r['endpoint'] == 'Se'][0]; sp = [r for r in rr if r['class'] == c and r['endpoint'] == 'Sp'][0]
        wa = g['widthAssurance']; sc = wa['perRow'][int(c) - 1]['a'] if wa.get('perRow') and len(wa['perRow']) >= int(c) else wa['value']
        e = exact.get((cell, 'wilson', c)); ex = f(e['width_met_both']) if e and e['width_met_both'] != 'NA' else 'n/a'
        tag = (':c' + c) if per_class else ''
        lab = LABEL[cell] + (('; class ' + c) if per_class else '') + ('; Wilson limits' if cell in MULTI else '')
        out.append('| %s | %s | %s | %s | %s%s | %s%s | %s | %s | %s%s |' % (lab, counts(se['counts']), g['cards']['nTotal'], f(se['level'], 4 if F(se['level']) > 0.96 else 2),
                   pm(se['coverage'], se['coverage_mcse']), missed('%s:Se%s' % (cell, tag)), pm(sp['coverage'], sp['coverage_mcse']), missed('%s:Sp%s' % (cell, tag)),
                   f(sc), ex, pm(se['width_met_both'], se['width_met_both_mcse']), missed('%s:both%s' % (cell, tag))))
    if cell in MULTI:
        K = int(rr[0]['n_classes'])
        for rule in ('wilson', 'exact'):
            rt = '' if rule == 'wilson' else ':CP'
            if rule == 'exact':   # the Clopper-Pearson limits of the exact rule on the same simulated studies: every class, lowest to highest
                rx = cap_rows(cell, 'exact'); se = [r for r in rx if r['endpoint'] == 'Se']; sp = [r for r in rx if r['endpoint'] == 'Sp']
                mse = max(F(r['coverage_mcse']) for r in rx)
                out.append('| %s; Clopper-Pearson limits (exact rule), each class | %s | %s | %s | %s ± %s%s | %s ± %s%s | n/a | n/a | n/a |' % (LABEL[cell], counts(se[0]['counts']), g['cards']['nTotal'], f(se[0]['level'], 4),
                           rng([F(r['coverage']) for r in se]), '< 0.001' if mse < 0.0005 else f(mse), missed_any(['%s:Se:c%s:CP' % (cell, r['class']) for r in se]),
                           rng([F(r['coverage']) for r in sp]), '< 0.001' if mse < 0.0005 else f(mse), missed_any(['%s:Sp:c%s:CP' % (cell, r['class']) for r in sp])))
            s = [r for r in simu if r['cell'] == cell and r['set'] == 'main' and r['rule'] == rule][0]; se = cap_rows(cell, rule)[0]
            out.append('| %s; %s limits; all %s classes together | %s | %s | %s | %s%s | %s%s | n/a | n/a | n/a |' % (LABEL[cell], RN[rule], WORD[K], counts(se['counts']), g['cards']['nTotal'], f(s['family_level'], 2),
                       pm(s['all_Se_cover'], s['all_Se_cover_mcse']), missed(cell + ':Se:all' + rt), pm(s['all_Sp_cover'], s['all_Sp_cover_mcse']), missed(cell + ':Sp:all' + rt)))
out.append('')
out.append('**Table E2. Test designs (FDA-style, margin 0.05, one-sided α 0.025, target power 0.90): type I error and power of the one-sided test on the corrected estimate.**\n')
out.append('| Design | Evaluable cases | Parts to collect (SCOPE total) | Endpoint | Type I error: SCOPE states | exact (R) | simulated | Power: SCOPE states | exact (R) | simulated |')
out.append('|---|---:|---:|---|---:|---:|---:|---:|---:|---:|')
FL = {'F1': 'Two classes, reference error 0.05, enriched, Wilson (score) limits', 'F2': 'Two classes, reference error 0.05, enriched, Clopper-Pearson (exact) limits', 'F3': 'Two classes, reference error 0.03, natural sampling 0.3 / 0.7, Wilson limits',
      'F4': 'Three classes (Se 0.90, Sp 0.95), reference error 0.05, population prevalences 0.6 / 0.3 / 0.1, Wilson limits, level 0.0083 per claim',
      'F5': 'Four classes (Se 0.90, Sp 0.967), reference error 0.05, population prevalences 0.4 / 0.3 / 0.2 / 0.1, Wilson limits, level 0.0063 per claim',
      'F6': 'Five classes (Se 0.90, Sp 0.975), reference error 0.05, population prevalences 0.3 / 0.25 / 0.2 / 0.15 / 0.1, Wilson limits, level 0.0050 per claim',
      'F7': 'Three classes (Se 0.90, Sp 0.95), reference error 0.05, population prevalences 0.6 / 0.3 / 0.1, Clopper-Pearson limits, level 0.0083 per claim',
      'F8': 'Four classes (Se 0.90, Sp 0.967), reference error 0.05, population prevalences 0.4 / 0.3 / 0.2 / 0.1, Clopper-Pearson limits, level 0.0063 per claim',
      'F9': 'Five classes (Se 0.90, Sp 0.975), reference error 0.05, population prevalences 0.3 / 0.25 / 0.2 / 0.15 / 0.1, Clopper-Pearson limits, level 0.0050 per claim',
      'LS1': 'Limited-sample rows of the three-class design (population prevalences 0.6 / 0.3 / 0.1), Wilson limits, level 0.0083 per claim',
      'LS2': 'Limited-sample rows of the three-class design (population prevalences 0.6 / 0.3 / 0.1), Clopper-Pearson limits, level 0.0083 per claim',
      'G2': 'Two classes, reference error 0 (anchor), score test'}
for cell in ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'LS1', 'LS2', 'G2']:
    g = sv[cell]; rr = [r for r in main if r['cell'] == cell]; K = int(rr[0]['n_classes']); classes = [str(k) for k in range(1, K + 1)] if K >= 3 else ['1']
    rule = rr[0]['rule']
    for c in classes:
        fin = g['limited']['rows'][int(c) - 1] if g.get('limited') else g['seSpDesign']['final']['rows'][int(c) - 1]
        for ep, side in (('Se', 'pos'), ('Sp', 'neg')):
            nul = [r for r in rr if r['class'] == c and r['endpoint'] == ep and ('null for ' + ep) in r['scenario']][0]
            alt = [r for r in rr if r['class'] == c and r['endpoint'] == ep and 'alternative' in r['scenario']][0]
            e = exact.get((cell, rule, c)); tag = (':c' + c) if K >= 3 else ''
            out.append('| %s | %s | %s | %s | %s | %s | %s%s | %s | %s | %s%s |' % (FL[cell] + (('; class ' + c) if K >= 3 else ''), counts(nul['counts']), 'n/a' if g.get('limited') else g['cards']['nTotal'], ep,
                       f(fin[side]['size'], 4), f(e['size_' + ep], 4) if e else 'n/a', pm(nul['reject'], nul['reject_mcse'], 4), missed('%s:%s%s:type1' % (cell, ep, tag)),
                       f(fin[side]['power'], 4), f(e['power_' + ep], 4) if e else 'n/a', pm(alt['reject'], alt['reject_mcse'], 4), missed('%s:%s%s:power' % (cell, ep, tag))))
out.append('')
e1 = [r for r in main if r['cell'] == 'E1' and r['endpoint'] == 'Se'][0]; f1r = sv['F1']['seSpDesign']['final']['rows'][0]
e9n = cap_rows('E9')[0]
out.append('**Table E3. Outside the stated model or the stated analysis (descriptive): what the same plans deliver when an input of the correction is wrong, when AI and reference errors are correlated, when the reference error is ignored, and when the classes of a three-class design are not handled as stated.** Two classes: interval design E1 (%s evaluable cases, stated level 0.95) and test design F1 (%s, stated type I error %s and power %s); the true Se and Sp are 0.95. Three classes: interval design E9 (%s cases per reference class, population prevalences 0.6 / 0.3 / 0.1, stated level %s per class, Wilson limits); values for classes 1 / 2 / 3.\n' % (
    e1['counts'], [r for r in main if r['cell'] == 'F1'][0]['counts'], f(f1r['pos']['size']), f(f1r['pos']['power']), e9n['counts'].split(' ')[0], f(e9n['level'], 4)))
out.append('| Departure | Mean corrected (or naive) estimate | Coverage of the true value by the interval | Type I error of the test (F1; nominal 0.025) | Power of the test (F1; planned 0.90) |')
out.append('|---|---:|---:|---:|---:|')
def sens_row(label, key, both=False):
    def one(ep):
        c = [r for r in sens if r['cell'] == 'E1' and r['endpoint'] == ep and key in r['scenario']][0]
        t1 = [r for r in sens if r['cell'] == 'F1' and r['endpoint'] == ep and key in r['scenario'] and ('null for ' + ep) in r['scenario']][0]
        pw = [r for r in sens if r['cell'] == 'F1' and r['endpoint'] == ep and key in r['scenario'] and 'alternative' in r['scenario']][0]
        return [f(c['mean_estimate']), pm(c['coverage'], c['coverage_mcse']), pm(t1['reject'], t1['reject_mcse']), pm(pw['reject'], pw['reject_mcse'])]
    a = one('Se')
    if both:
        b = one('Sp'); a = ['Se ' + x + '; Sp ' + y for x, y in zip(a, b)]
    out.append('| %s | %s | %s | %s | %s |' % tuple([label] + a))
m1 = [r for r in main if r['cell'] == 'E1' and r['endpoint'] == 'Se'][0]
f1n = [r for r in main if r['cell'] == 'F1' and r['endpoint'] == 'Se' and 'null for Se' in r['scenario']][0]; f1a = [r for r in main if r['cell'] == 'F1' and r['endpoint'] == 'Se' and 'alternative' in r['scenario']][0]
out.append('| None (the stated model; Tables E1 and E2) | %s | %s | %s | %s |' % (f(m1['mean_estimate']), pm(m1['coverage'], m1['coverage_mcse']), pm(f1n['reject'], f1n['reject_mcse']), pm(f1a['reject'], f1a['reject_mcse'])))
sens_row('Reference truly errs at 0.08; the analysis uses 0.05', 'truly errs at 0.08')
sens_row('Reference truly errs at 0.02; the analysis uses 0.05', 'truly errs at 0.02')
sens_row('AI and reference errors correlated given the truth (25% of the maximum covariance)', '25% of the maximum')
sens_row('AI and reference errors correlated given the truth (50% of the maximum covariance)', '50% of the maximum')
sens_row('Population prevalence truly 0.30; the correction uses the sampled share 0.50', 'truly 0.30', both=True)
sens_row('Population prevalence truly 0.10; the correction uses the sampled share 0.50', 'truly 0.10', both=True)
sens_row('Naive analysis (reference read as the truth), at SCOPE\'s corrected counts', 'at the corrected count')
# naive at the gold-reference counts: different counts for the interval and the test
c = [r for r in sens if r['cell'] == 'E1' and r['endpoint'] == 'Se' and 'gold-reference count' in r['scenario']][0]
t1 = [r for r in sens if r['cell'] == 'F1' and r['endpoint'] == 'Se' and 'gold-reference count' in r['scenario'] and 'null for Se' in r['scenario']][0]
pw = [r for r in sens if r['cell'] == 'F1' and r['endpoint'] == 'Se' and 'gold-reference count' in r['scenario'] and 'alternative' in r['scenario']][0]
out.append('| Naive analysis at the counts a gold-reference plan gives (%s for the interval, %s for the test) | %s | %s | %s | %s |' % (c['counts'], t1['counts'], f(c['mean_estimate']), pm(c['coverage'], c['coverage_mcse']), pm(t1['reject'], t1['reject_mcse']), pm(pw['reject'], pw['reject_mcse'])))
# nuisance rows (type I error only)
nz = [r for r in sens if r['cell'] == 'F1' and 'S5' in r['scenario'] and r['endpoint'] == 'Se' and abs(F(r['truth']) - 0.90) < 1e-9]
for r in nz:
    out.append('| Inside the model: true Sp %s instead of the anticipated 0.95 (Se at its null value 0.90) | %s | n/a | %s | n/a |' % (r['scenario'].split('Sp ')[1], f(r['mean_estimate']), pm(r['reject'], r['reject_mcse'])))
# three classes (design E9): one row per measure, values for classes 1 / 2 / 3
def three(label, key, src):
    for ep, name in (('Se', 'sensitivity'), ('Sp', 'specificity')):
        rr = sorted([r for r in src if r['cell'] == 'E9' and r['endpoint'] == ep and key in r['scenario'] and r['rule'] == 'wilson' and r['coverage'] != 'NA'], key=lambda r: int(r['class']))
        tr = ' / '.join(('%.2f' if abs(F(r['truth']) * 100 - round(F(r['truth']) * 100)) < 1e-9 else '%.4f') % F(r['truth']) for r in rr)
        out.append('| %s; %s (true %s) | %s | %s | n/a | n/a |' % (label, name, tr, ' / '.join(f(r['mean_estimate']) for r in rr), ' / '.join(f(r['coverage']) for r in rr)))
three('Three classes, the stated model and analysis (Table E1)', 'stated model', main)
three('Three classes: the reference-negative cases pooled as recruited, without the population weights', 'S6', sens)
three('Three classes: the AI\'s errors fall unevenly on the other classes (the analysis as stated)', 'S7', sens)
three('Three classes: the reference\'s wrong results fall on the neighboring class; the analysis keeps the even spread', 'S8', sens)
out.append('')
# ---- Table E4: three to five classes, per class and rule
out.append('**Table E4. Three to five classes recruited in fixed numbers per reference class: bias of the corrected estimates, and the side on which the intervals miss with the Wilson limits and with the Clopper-Pearson limits, at the counts SCOPE plans.**\n')
out.append('| Design; class | Population prevalence of the class | Smallest expected number of AI-positive cases in a reference-negative stratum | Mean corrected Se (true 0.90) | True Sp | Mean corrected Sp | Wilson: Se interval wholly below / wholly above the true value | Wilson: Sp interval wholly below / wholly above | Clopper-Pearson: coverage of the true Se / Sp | Clopper-Pearson: Se interval wholly below / wholly above | Clopper-Pearson: Sp interval wholly below / wholly above |')
out.append('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|')
for cell in MULTI:
    g = sv[cell]; rr = cap_rows(cell); rx = cap_rows(cell, 'exact'); K = g['inputs']['N']; pp = g['design'].get('popPrevs') or [1.0 / K] * K
    for c in [str(k) for k in range(1, K + 1)]:
        one = lambda src, ep: [r for r in src if r['class'] == c and r['endpoint'] == ep][0]
        se, sp, xse, xsp = one(rr, 'Se'), one(rr, 'Sp'), one(rx, 'Se'), one(rx, 'Sp')
        mc = lambda r: F(r['sd_estimate']) / F(r['n_sim']) ** 0.5
        tl = lambda r, cid: '%s%s / %s%s' % (f(r['miss_below'], 4), missed(cid + ':tail_upper'), f(r['miss_above'], 4), missed(cid + ':tail_lower'))
        out.append('| %s; class %s | %s | %s | %s%s | %s | %s%s | %s | %s | %s%s / %s%s | %s | %s |' % (LABEL[cell], c, f(pp[int(c) - 1], 3), f(sp['min_expected_ai_positive'], 1),
                   pm(se['mean_estimate'], mc(se), 4), missed('%s:Se:c%s:bias' % (cell, c)), '%.4f' % F(sp['truth']), pm(sp['mean_estimate'], mc(sp), 4), missed('%s:Sp:c%s:bias' % (cell, c)),
                   tl(se, '%s:Se:c%s' % (cell, c)), tl(sp, '%s:Sp:c%s' % (cell, c)),
                   f(xse['coverage'], 4), missed_any(['%s:Se:c%s:CP' % (cell, c), '%s:Se:c%s:CP:stated' % (cell, c)]), f(xsp['coverage'], 4), missed_any(['%s:Sp:c%s:CP' % (cell, c), '%s:Sp:c%s:CP:stated' % (cell, c)]),
                   tl(xse, '%s:Se:c%s:CP' % (cell, c)), tl(xsp, '%s:Sp:c%s:CP' % (cell, c))))
out.append('')
# ---- Table E5: coverage of the K intervals together, both rules, at the planned count and at larger counts
out.append('**Table E5. Three to five classes: coverage of each specificity interval and of all classes together, with the Wilson limits and with the Clopper-Pearson limits, at the planned count and (four and five classes, descriptive) at larger counts per reference class.**\n')
out.append('| Design | Limits | Cases per reference class | Smallest expected number of AI-positive cases in a reference-negative stratum | Stated level per class | Coverage of the true Sp, lowest to highest class | Largest share of studies with the Sp interval wholly below / wholly above the true value | Sp intervals of all classes cover (family level 0.95) | Se intervals of all classes cover (family level 0.95) |')
out.append('|---|---|---:|---:|---:|---:|---:|---:|---:|')
def e5(cell, src, s):
    rr = [r for r in src if r['cell'] == cell and r['scenario'] == s['scenario'] and r['coverage'] != 'NA' and r['rule'] == s['rule']]; sp = [r for r in rr if r['endpoint'] == 'Sp']
    cov = [F(r['coverage']) for r in sp]; is_main = s['set'] == 'main'; rt = '' if s['rule'] == 'wilson' else ':CP'
    out.append('| %s%s | %s | %s | %s | %s | %s to %s | %s / %s | %s%s | %s%s |' % (LABEL[cell], '' if is_main else ' (larger count, descriptive)', RN[s['rule']], format(int(s['counts'].split(' ')[0]), ','),
               f(min(F(r['min_expected_ai_positive']) for r in sp), 1), f(sp[0]['level'], 4), f(min(cov)), f(max(cov)), f(max(F(r['miss_below']) for r in sp), 4), f(max(F(r['miss_above']) for r in sp), 4),
               pm(s['all_Sp_cover'], s['all_Sp_cover_mcse']), missed(cell + ':Sp:all' + rt) if is_main else '', pm(s['all_Se_cover'], s['all_Se_cover_mcse']), missed(cell + ':Se:all' + rt) if is_main else ''))
for cell in MULTI:
    for rule in ('wilson', 'exact'):
        e5(cell, main, [r for r in simu if r['cell'] == cell and r['set'] == 'main' and r['rule'] == rule][0])
    for s in [r for r in simu if r['cell'] == cell and r['scenario'].startswith('L:')]:
        e5(cell, sens, s)
open(D + 'tables.md', 'w').write('\n'.join(out) + '\n')
print('\n'.join(out))
