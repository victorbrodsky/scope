#!/usr/bin/env python3
# Validation study (b): writes summary.md from the result files (results-wide.csv, summary.csv, exact-vs-hillis.csv,
# calibration-components.csv, equivalence-with-mrmcaov.csv, diagnostic-numerator-denominator.csv, scope-page-plans.csv, build-parity.csv,
# simulation-runs.csv, reproducibility-check-comparison.csv, build-sha256.txt, protocol-sha256.txt). Every number in the text is computed here from those files; the prose states what they show.
# Run from the repository root: python3 validation/studies/b-reader-study-simulation/scripts/b_write_summary.py
import csv, hashlib, os
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda f: list(csv.DictReader(open(os.path.join(H, 'results', f), encoding='utf-8')))
W, S, X, C, E, D, P = rd('results-wide.csv'), rd('summary.csv'), rd('exact-vs-hillis.csv'), rd('calibration-components.csv'), rd('equivalence-with-mrmcaov.csv'), rd('diagnostic-numerator-denominator.csv'), rd('scope-page-plans.csv')
RUNS, RPC = rd('simulation-runs.csv'), rd('reproducibility-check-comparison.csv')
BP = dict(l.strip().split(',', 1) for l in open(os.path.join(H, 'results', 'build-parity.csv')))
sha = [l.split() for l in open(os.path.join(H, 'results', 'build-sha256.txt')) if not l.startswith('#')]
proto_recorded = open(os.path.join(H, 'results', 'protocol-sha256.txt')).read().split()[0]
proto_now = hashlib.sha256(open(os.path.join(H, 'protocol.md'), 'rb').read()).hexdigest()
assert proto_now == proto_recorded, 'protocol.md changed after the simulation of this run started'
F = float
f3 = lambda v: '%.3f' % F(v); f4 = lambda v: '%.4f' % F(v); big = lambda v: format(int(F(v)), ',')
met = {(r['design_id'], r['quantity']): r['criterion_met'] == 'TRUE' for r in S}
d = lambda r: F(r['simulated']) - F(r['scope_value'])
rng = lambda rr: (min(map(d, rr)), max(map(d, rr)))
cell_of = lambda r: r['design_id'].split('/')[0]
kind = lambda cid: 'h80' if cid.endswith('-h80') else 'p50' if cid.endswith('-p50') else 'p80'
def cell(w, est, q):   # a simulated value, with a dagger where the prespecified criterion was missed
    v = w['sim_%s_%s' % ('power' if q == 'power' else 'type1', est)]
    return (f3(v) if q == 'power' else f4(v)) + ('' if met[(w['design_id'] + '/' + est, q)] else ' †')
def sizing(w):
    return {'p80': 'exact power, 0.80', 'h80': 'Hillis approximation, 0.80', 'p50': 'exact power, 0.50'}[kind(w['design_id'])]
order = lambda w: (w['structure'], int(w['J']), {'p80': 0, 'h80': 1, 'p50': 2}[kind(w['design_id'])])
M1 = sorted([w for w in W if w['inference'] == 'random'], key=order); M2 = sorted([w for w in W if w['inference'] == 'fixed'], key=order)
pw = [r for r in S if r['quantity'] == 'power']; t1 = [r for r in S if r['quantity'] == 'type1']
rnd = lambda rr: [r for r in rr if 'random' in r['family']]; fix = lambda rr: [r for r in rr if 'fixed' in r['family']]
of = lambda rr, k: [r for r in rr if kind(cell_of(r)) == k]
mc = lambda rr: (min(F(r['mcse']) for r in rr), max(F(r['mcse']) for r in rr))
nmet = lambda rr: sum(r['criterion_met'] == 'TRUE' for r in rr)
n_studies = sum(int(w['n_sim']) for w in W) * 2
capped = [w for w in M1 if w['capped_at_600'] == 'TRUE']; cap_ids = set(w['design_id'] for w in capped)
atmin = [w for w in W if w['page_minimum_binds'] == 'TRUE']
lowp = [w for w in W if w['N_smallest_even_reaching_target'] not in ('', 'NA') and int(w['N_smallest_even_reaching_target']) < int(w['N']) and w['capped_at_600'] != 'TRUE']

L = []
L.append('# Validation study (b): reader-study power against simulated rating data. Summary\n')
L.append('SCOPE 93.37 (`SCOPE_VERSION` "93.370", tag `v93.370`; SHA-256 of the builds measured, equal to `freeze/manifest-v93.370.tsv`: %s). Protocol in `protocol.md` (SHA-256 when the simulation of this run started `%s`, unchanged since); scripts in `scripts/`, raw results in `results/`. Every SCOPE value in this summary was read from that build.\n' % ('; '.join('`%s` `%s`' % (b, h) for h, b in sha), proto_recorded))

# ------------------------------------------------------------------ table 1: random readers
e80 = of(rnd(pw), 'p80'); h80 = of(rnd(pw), 'h80'); e80nc = [r for r in e80 if cell_of(r) not in cap_ids]
L.append('## Table Sx (random readers). Planned against simulated power and type I error of the Obuchowski-Rockette analysis, random readers and random cases\n')
L.append('**Title for the manuscript:** In %s simulated reader studies analyzed as a real study would be, studies with the case count that SCOPE plans for a power of 0.80 reached a power of %.3f to %.3f with random readers, and the false-positive rate of the analysis followed the rate SCOPE reports.\n' % (format(n_studies, ','), min(F(r['simulated']) for r in e80nc), max(F(r['simulated']) for r in e80nc)))
L.append('Each row is one fully crossed study design (every reader reads every case with and without AI; half of the cases diseased). Ratings were simulated from the Roe-Metz model and each simulated study was analyzed with the Obuchowski-Rockette F test of the empirical AUC difference with the Hillis degrees of freedom (two-sided α 0.05), once with the jackknife and once with the unbiased covariance estimator; 20,000 simulated studies per value. SCOPE\'s values were computed by SCOPE from the variance components of the simulation model. "Count set by" names the power calculation and the target that fixed the number of cases: the exact power of the planned analysis is SCOPE\'s default; the Hillis approximation is the calculation of the published programs, which SCOPE offers as an option.\n')
L.append('| Variance structure | Readers | Count set by | Cases | SCOPE: Hillis approximation | SCOPE: exact power of the planned analysis | Simulated power, jackknife | Simulated power, unbiased | SCOPE: exact false-positive rate | Simulated type I error, jackknife | Simulated type I error, unbiased |')
L.append('|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|')
for w in M1:
    cp = w['capped_at_600'] == 'TRUE'
    L.append('| %s | %s | %s | %s%s | %s | %s | %s | %s | %s | %s | %s |' % (w['structure'], w['J'], ('exact power or Hillis approximation, 0.80' if cp else sizing(w)), big(w['N']), ' ‡' if cp else '', f3(w['scope_power_hillis']), f3(w['scope_power_exact']),
        cell(w, 'jackknife', 'power'), cell(w, 'unbiased', 'power'), f4(w['scope_type1']), cell(w, 'jackknife', 'type1'), cell(w, 'unbiased', 'type1')))
L.append('')
# ------------------------------------------------------------------ table 2: fixed readers
L.append('## Table Sx (fixed readers). The same comparison when the conclusions are limited to the study readers (fixed readers, random cases; chi-square test)\n')
L.append('| Variance structure | Readers | Cases | SCOPE: power of the chi-square test | Simulated power, jackknife | Simulated power, unbiased | Simulated type I error, jackknife (nominal 0.05) | Simulated type I error, unbiased (nominal 0.05) |')
L.append('|---|---:|---:|---:|---:|---:|---:|---:|')
for w in M2:
    L.append('| %s | %s | %s | %s | %s | %s | %s | %s |' % (w['structure'], w['J'], big(w['N']), f3(w['scope_power']), cell(w, 'jackknife', 'power'), cell(w, 'unbiased', 'power'), cell(w, 'jackknife', 'type1'), cell(w, 'unbiased', 'type1')))
L.append('')
cap_exact = big([p for p in P if p['plan_id'] == capped[0]['design_id'] and p['build'] == 'index.html'][0]['N_cases']) if capped else ''; cap_hillis = big([p for p in P if p['plan_id'] == capped[0]['design_id'].replace('-p80', '-h80') and p['build'] == 'index.html'][0]['N_cases']) if capped else ''
capnote = ' ‡ Capped at 600 cases, where SCOPE states a power of %s (SCOPE plans %s cases for 0.80 with the exact power and %s with the Hillis approximation).' % (f3(capped[0]['scope_power']), cap_exact, cap_hillis) if capped else ''
L.append('*Footnote.* AUC, area under the receiver operating characteristic curve; SCOPE, the calculator under test. Variance structure A: low reader variance and high case correlation, unaided AUC 0.85 and AI-aided AUC 0.91 (true difference 0.06). Structure B: high reader variance and low case correlation, AUC 0.80 and 0.88 (true difference 0.08); the component values are in `protocol.md`. Cases were set by rule before the simulation: the count SCOPE plans, in whole cases per class and at least 20 per class, for a power of 0.80 (or 0.50 for the last 6-reader row of each structure).%s For fixed readers one set of readers was drawn per row and held for all its simulated studies. Monte Carlo standard errors: %.4f to %.4f for power and %.4f to %.4f for the type I error. SCOPE\'s exact power and false-positive rate are numerical integrals and carry no Monte Carlo error. † The value missed the acceptance criterion fixed in advance, |simulated - SCOPE| ≤ 3 Monte Carlo standard errors + 0.010, where SCOPE is the exact power (random readers) or the chi-square power (fixed readers), and for the type I error SCOPE\'s exact false-positive rate (random readers) or the nominal 0.05 (fixed readers); %d of %d values met it. Sources: `results/results-wide.csv`, `results/summary.csv`; scripts `b_calibrate.R`, `b_design.R`, `b_scope_page.js`, `b_scope_predict.js`, `b_simulate.R`, `b_summarise.R`.\n' % ((capnote,) + mc(pw) + mc(t1) + (nmet(S), len(S))))

# ------------------------------------------------------------------ table 3: aim 2
L.append('## The exact plan against the Hillis approximation (aim 2)\n')
L.append('For each design, the two counts for a power of 0.80, what SCOPE states at each, and what the simulation gave (unbiased covariance estimator; the jackknife values are in the first table).\n')
L.append('| Variance structure | Readers | Cases: Hillis approximation | Cases: exact power (SCOPE default) | Additional cases | At the Hillis-sized count: the approximation states | SCOPE: exact power | Simulated power | At the exact-plan count: SCOPE: exact power | Simulated power |')
L.append('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|')
for x in X:
    cp = x['capped_at_600'] == 'TRUE'
    L.append('| %s | %s | %s%s | %s%s | %s | %s | %s | %s | %s | %s |' % (x['structure'], x['J'], big(x['N_hillis_plan']), ' ‡' if cp else '', big(x['N_exact_plan']), ' ‡' if cp else '', '' if cp else '%d (%.1f%%)' % (int(x['extra_cases_of_exact_plan']), 100 * F(x['extra_cases_of_exact_plan']) / F(x['N_hillis_plan'])),
        f3(x['hillis_count_hillis_value']), f3(x['hillis_count_exact_power']), f3(x['hillis_count_sim_unbiased']), f3(x['exact_count_exact_power']), f3(x['exact_count_sim_unbiased'])))
Xn = [x for x in X if x['capped_at_600'] != 'TRUE']
L.append('')
L.append('‡ Both counts exceed the cap of 600 cases; the design was simulated once, at 600. Monte Carlo standard error of each simulated power at most %.4f. Source: `results/exact-vs-hillis.csv`.\n' % max(max(F(x['hillis_count_mcse']), F(x['exact_count_mcse'])) for x in X))

# ------------------------------------------------------------------ findings
byJ = lambda J: [x for x in Xn if int(x['J']) == J]
gapH = lambda x: F(x['hillis_count_hillis_value']) - F(x['hillis_count_exact_power'])
sm = lambda v: 'less than 0.001' if abs(v) < 0.0005 else '%.3f' % v
def both(vals):   # 'a and b', or 'a in both designs' where the two print alike
    t = [sm(v) for v in vals]; return (t[0] + ' in both designs') if len(t) == 2 and t[0] == t[1] else ' and '.join(t)
simH = lambda x: (F(x['hillis_count_sim_jackknife']), F(x['hillis_count_sim_unbiased'])); simE = lambda x: (F(x['exact_count_sim_jackknife']), F(x['exact_count_sim_unbiased']))
allH = [v for x in Xn for v in simH(x)]; allE = [v for x in Xn for v in simE(x)]
belowH = [(x, v) for x in Xn for v in simH(x) if v < 0.80]; belowE = [(x, v) for x in Xn for v in simE(x) if v < 0.80]
m1t = rnd(t1); m2t = fix(t1); m2p = fix(pw); p50 = of(pw, 'p50')
L.append('## Findings (for the Results)\n')
L.append('1. **Studies with the count SCOPE plans delivered the planned power or slightly more.** Over the %d random-reader designs planned for 0.80 by the exact power (%d values, two covariance estimators), the simulated power was %.3f to %.3f; simulated minus SCOPE\'s exact power was %+.3f to %+.3f in structure A and %+.3f to %+.3f in structure B. In the design capped at 600 cases SCOPE states %s and the simulation gave %s.' % (
    len(e80nc) // 2, len(e80nc), min(F(r['simulated']) for r in e80nc), max(F(r['simulated']) for r in e80nc), *rng([r for r in e80nc if '-A-' in r['design_id']]), *rng([r for r in e80nc if '-B-' in r['design_id']]),
    f3(capped[0]['scope_power']), ' and '.join(sorted(set(f3(capped[0]['sim_power_' + e]) for e in ('jackknife', 'unbiased'))))))
L.append('2. **The exact plan against the Hillis approximation.** For the same target of 0.80 the approximation gave fewer cases: %s. At the Hillis-sized count SCOPE\'s exact power was %.4f to %.4f where the approximation states %.4f to %.4f; that is, the approximation overstated the power of the planned analysis by %s. In the simulated rating data the Hillis-sized counts gave a power of %.3f to %.3f (%s), and the exact-plan counts %.3f to %.3f (%s).%s' % (
    '; '.join('%d readers, %s' % (J, ' and '.join('%s against %s' % (big(x['N_hillis_plan']), big(x['N_exact_plan'])) for x in byJ(J))) for J in (4, 5, 6, 10) if byJ(J)),
    min(F(x['hillis_count_exact_power']) for x in Xn), max(F(x['hillis_count_exact_power']) for x in Xn), min(F(x['hillis_count_hillis_value']) for x in Xn), max(F(x['hillis_count_hillis_value']) for x in Xn),
    '; '.join('%s with %d readers' % (both([gapH(x) for x in byJ(J)]), J) for J in (4, 5, 6, 10) if byJ(J)),
    min(allH), max(allH), ('%d of %d values below 0.80, the lowest %.3f' % (len(belowH), len(allH), min(v for _, v in belowH))) if belowH else 'none of %d values below 0.80' % len(allH),
    min(allE), max(allE), ('%d of %d values below 0.80, the lowest %.3f' % (len(belowE), len(allE), min(v for _, v in belowE))) if belowE else 'none of %d values below 0.80' % len(allE),
    (' For the design that was capped at 600 cases, SCOPE plans %s cases with the exact power and %s with the approximation.' % (cap_exact, cap_hillis)) if capped else ''))
L.append('3. **At a power near 0.50 the prediction was accurate** (simulated minus SCOPE %+.3f to %+.3f over the two random-reader designs and %+.3f to %+.3f over the two fixed-reader designs planned for 0.50).' % (rng(rnd(p50)) + rng(fix(p50))))
hi = max(m1t, key=lambda r: F(r['simulated'])); hw = [w for w in M1 if w['design_id'] == cell_of(hi)][0]; hs = max(M1, key=lambda w: F(w['scope_type1']))
hi_txt = ('and it was highest where SCOPE says it is highest (%s readers, structure %s, %s cases: %.3f simulated against %.3f from SCOPE and 0.050 nominal)' % (hw['J'], hw['structure'], big(hw['N']), F(hi['simulated']), F(hi['scope_value']))) if hs['design_id'] == hw['design_id'] else ('its highest value was %.3f (%s readers, structure %s, %s cases; SCOPE %.3f), and SCOPE\'s highest rate was %.3f (%s readers, structure %s, %s cases; simulated %.3f and %.3f)' % (F(hi['simulated']), hw['J'], hw['structure'], big(hw['N']), F(hi['scope_value']), F(hs['scope_type1']), hs['J'], hs['structure'], big(hs['N']), F(hs['sim_type1_jackknife']), F(hs['sim_type1_unbiased'])))
L.append('4. **The false-positive rate followed the rate SCOPE reports.** With random readers the simulated type I error was %.3f to %.3f; it differed from SCOPE\'s exact false-positive rate by %+.4f to %+.4f, %s. With fixed readers it was %.3f to %.3f against the nominal 0.05.' % (
    min(F(r['simulated']) for r in m1t), max(F(r['simulated']) for r in m1t), *rng(m1t), hi_txt, min(F(r['simulated']) for r in m2t), max(F(r['simulated']) for r in m2t)))
du = lambda ws: [F(w['sim_power_unbiased']) - F(w['sim_power_jackknife']) for w in ws]
L.append('5. **The two covariance estimators gave nearly the same result with random readers** (largest difference in power %.3f). With fixed readers the unbiased estimator rejected more often than the jackknife (power higher by %.3f to %.3f), most at the smallest case counts.' % (max(abs(v) for v in du(M1)), min(du(M2)), max(du(M2))))
miss = [r for r in pw if r['criterion_met'] != 'TRUE']; up = [r for r in miss if d(r) > 0]; dn = [r for r in miss if d(r) < 0]
def where(rr):
    cells = sorted(set(cell_of(r) for r in rr)); a = sum(1 for c in cells if '-A-' in c); return ('%d design%s, all in structure %s' % (len(cells), '' if len(cells) == 1 else 's', 'A' if a else 'B')) if a in (0, len(cells)) else ('%d designs, %d in structure A and %d in structure B' % (len(cells), a, len(cells) - a))
dn_txt = '; '.join('%s readers, structure %s, %s cases, %s, %s: %.3f simulated against %.3f' % (('fixed' if 'fixed' in r['family'] else 'random'), [w for w in W if w['design_id'] == cell_of(r)][0]['structure'], big([w for w in W if w['design_id'] == cell_of(r)][0]['N']), [w for w in W if w['design_id'] == cell_of(r)][0]['J'] + ' readers', r['design_id'].split('/')[1], F(r['simulated']), F(r['scope_value'])) for r in dn)
L.append('6. **Acceptance criterion:** %d of %d values met it: %d of %d type I values and %d of %d power values. Of the %d power values that missed it, %d were above SCOPE\'s value (the study had more power than stated; %s; differences %+.3f to %+.3f) and %d %s below it%s. By family: exact-plan cells with random readers %d of %d values; Hillis-sized cells %d of %d; fixed readers %d of %d.\n' % (
    nmet(S), len(S), nmet(t1), len(t1), nmet(pw), len(pw), len(miss), len(up), where(up) if up else 'none', min(map(d, up)) if up else 0, max(map(d, up)) if up else 0, len(dn), 'was' if len(dn) == 1 else 'were', (' (' + dn_txt + ')') if dn else '',
    nmet([r for r in rnd(S) if kind(cell_of(r)) != 'h80']), len([r for r in rnd(S) if kind(cell_of(r)) != 'h80']), nmet(of(rnd(S), 'h80')), len(of(rnd(S), 'h80')), nmet(fix(S)), len(fix(S))))
L.append('**Suggested sentences for the Results:** *"When %s reader studies were simulated from the Roe-Metz rating model and analyzed with the Obuchowski-Rockette test, studies with the count that SCOPE plans for a power of 0.80 reached %.3f to %.3f with random readers and %.3f to %.3f with fixed readers, and the false-positive rate of the random-reader analysis (%.3f to %.3f) followed the rate SCOPE reports rather than the nominal 0.05 (Table Sx). The exact plan needed %d to %d more cases (%.1f%% to %.1f%%) than a count set by the Hillis approximation; under the model of the analysis the power at the Hillis-sized counts was %.4f to %.4f, and in the simulated rating data it was %.3f to %.3f."*\n' % (
    format(n_studies, ','), min(F(r['simulated']) for r in e80nc), max(F(r['simulated']) for r in e80nc), min(F(r['simulated']) for r in of(m2p, 'p80')), max(F(r['simulated']) for r in of(m2p, 'p80')), min(F(r['simulated']) for r in m1t), max(F(r['simulated']) for r in m1t),
    min(int(x['extra_cases_of_exact_plan']) for x in Xn), max(int(x['extra_cases_of_exact_plan']) for x in Xn), min(100 * F(x['extra_cases_of_exact_plan']) / F(x['N_hillis_plan']) for x in Xn), max(100 * F(x['extra_cases_of_exact_plan']) / F(x['N_hillis_plan']) for x in Xn),
    min(F(x['hillis_count_exact_power']) for x in Xn), max(F(x['hillis_count_exact_power']) for x in Xn), min(allH), max(allH)))

# ------------------------------------------------------------------ discrepancies
alt = [r for r in D if r['hypothesis'] == 'alternative']; nul = [r for r in D if r['hypothesis'] == 'null']
L.append('## Every discrepancy, explained\n')
r80 = [r for r in rnd(pw) if kind(cell_of(r)) != 'p50']; mean = lambda v: sum(v) / len(v)
mA = mean([d(r) for r in r80 if '-A-' in r['design_id']]); mB = mean([d(r) for r in r80 if '-B-' in r['design_id']])
upr = [r for r in up if 'random' in r['family']]; upf = [r for r in up if 'fixed' in r['family']]; f80 = of(m2p, 'p80')
mFA = mean([d(r) for r in f80 if '-A-' in r['design_id']]); mFB = mean([d(r) for r in f80 if '-B-' in r['design_id']])
L.append('**(1) In the designs sized for 0.80 the simulated power was above SCOPE\'s value: with random readers by %.3f on average in structure A and %.3f in structure B, with fixed readers by %.3f and %.3f (%d values outside the criterion on this side, %d with random and %d with fixed readers; %s).** The power calculation, in its exact and in its approximate form, treats the estimated AUC difference as normal and independent of its estimated error. For an empirical AUC neither holds exactly: the variance of an AUC falls as the AUC rises, so the estimated difference and the estimated error move together, and the difference is slightly skewed. The exploratory analysis of protocol section 8 (`scripts/b_diagnostic.R`; 20,000 further studies per design and hypothesis, random readers, unbiased estimator) first checked the mapping to SCOPE\'s inputs: the simulated standard deviation of the difference was within %.1f%% of the value the components imply, and the mean of the estimated F denominator within %.1f%% of its model value. It then gave every study the estimated error term of another, independent study, which restores the independence the calculation assumes:\n' % (
    mA, mB, mFA, mFB, len(up), len(upr), len(upf), ('all %d in structure A' % len(up)) if all('-A-' in r['design_id'] for r in up) else ('%d in structure A' % sum('-A-' in r['design_id'] for r in up)),
    100 * max(abs(F(r['ratio_sd']) - 1) for r in D), 100 * max(abs(F(r['ratio_denominator']) - 1) for r in D)))
L.append('| Design (structure, readers, cases) | Correlation of the estimated difference with its estimated error term | Skewness of the estimated difference | Rejection rate as analyzed | Rejection rate with an independent error term | SCOPE: exact power | SCOPE: Hillis approximation |')
L.append('|---|---:|---:|---:|---:|---:|---:|')
for r in alt:
    L.append('| %s, %s, %s%s | %+.2f | %+.2f | %s | %s | %s | %s |' % (r['structure'], r['J'], big(r['N']), ' ‡' if r['design_id'] in cap_ids else '', F(r['correlation_difference_denominator']), F(r['skewness_difference']), f3(r['reject_unbiased']), f3(r['reject_with_independent_denominator']), f3(r['scope_exact']), f3(r['scope_hillis'])))
di = [F(r['reject_with_independent_denominator']) - F(r['scope_exact']) for r in alt]; da = [F(r['reject_unbiased']) - F(r['scope_exact']) for r in alt]
mcd = max((F(r['reject_with_independent_denominator']) * (1 - F(r['reject_with_independent_denominator'])) / F(r['n_sim'])) ** 0.5 for r in alt)
dn0 = [F(r['reject_with_independent_denominator']) - F(r['scope_exact']) for r in nul]; da0 = [F(r['reject_unbiased']) - F(r['scope_exact']) for r in nul]
wi = max(range(len(di)), key=lambda i: abs(di[i])); ww = [w for w in W if w['design_id'] == alt[wi]['design_id']][0]   # the design with the largest departure
L.append('')
L.append('With an independent error term the rejection rate differed from SCOPE\'s exact power by %+.3f to %+.3f (Monte Carlo standard error at most %.4f; the largest departure, %+.4f, in the design with %s cases, where the scaling from the pilot count alone accounts for %+.4f), against %+.3f to %+.3f as analyzed. Under the independence it assumes, SCOPE\'s exact power therefore describes the analysis to within %.3f in these designs, and the additional power comes from the dependence between an AUC and its own variance, which works in the study\'s favor when the AI-aided AUC is the higher one (the correlation of the two terms was %.2f to %.2f here). Under the null hypothesis the correlation of the difference with its error term was %+.2f to %+.2f, and that of the absolute difference %+.2f to %+.2f. There the rejection rate as analyzed differed from SCOPE\'s exact false-positive rate by %+.4f to %+.4f, and with an independent error term by %+.4f to %+.4f. The exploratory analysis covers random readers only; the fixed-reader test divides the same numerator by an error term estimated from the same cases, and the same explanation is offered for its excess without a separate test. (Unbiased estimator; source `results/diagnostic-numerator-denominator.csv`.)\n' % (
    min(di), max(di), mcd, di[wi], big(alt[wi]['N']), F(ww['sens_power_exact']) - F(ww['scope_power_exact']), min(da), max(da), max(abs(v) for v in di), min(F(r['correlation_difference_denominator']) for r in alt), max(F(r['correlation_difference_denominator']) for r in alt),
    min(F(r['correlation_difference_denominator']) for r in nul), max(F(r['correlation_difference_denominator']) for r in nul), min(F(r['correlation_abs_difference_denominator']) for r in nul), max(F(r['correlation_abs_difference_denominator']) for r in nul), min(da0), max(da0), min(dn0), max(dn0)))
if dn:
    fx = [r for r in dn if 'fixed' in r['family']]
    for r in fx:
        w = [w for w in W if w['design_id'] == cell_of(r)][0]
        L.append('**(2) Fixed readers, structure %s, %s readers, %s cases, %s: %.3f simulated against %.3f from SCOPE (below the criterion).** %s The jackknife overestimates the variance of an AUC in small samples, so the fixed-reader test, whose denominator is that variance alone, rejects less often (type I error %.3f with the jackknife, against %.3f with the unbiased estimator, whose power was %.3f). SCOPE\'s chi-square power is a large-sample value; over the fixed-reader designs with at least 64 cases the simulated power differed from it by %+.3f to %+.3f.\n' % (
            w['structure'], w['J'], big(w['N']), r['design_id'].split('/')[1], F(r['simulated']), F(r['scope_value']), ('This design sits at the minimum of 20 cases per class.' if w['page_minimum_binds'] == 'TRUE' else ''),
            F(w['sim_type1_jackknife']), F(w['sim_type1_unbiased']), F(w['sim_power_unbiased']), *rng([x for x in m2p if int([v for v in W if v['design_id'] == cell_of(x)][0]['N']) >= 64])))
    for r in [r for r in dn if 'fixed' not in r['family']]:
        w = [w for w in W if w['design_id'] == cell_of(r)][0]
        L.append('**Random readers, structure %s, %s readers, %s cases (%s), %s: %.3f simulated against %.3f from SCOPE (below the criterion).**\n' % (w['structure'], w['J'], big(w['N']), sizing(w), r['design_id'].split('/')[1], F(r['simulated']), F(r['scope_value'])))
below = [r for r in m1t if d(r) < 0]; above = [r for r in m1t if d(r) > 0]
L.append('**(3) Type I error against SCOPE\'s exact false-positive rate (%d of %d values within the criterion).** Of the %d random-reader values, %d were below SCOPE\'s rate (by up to %.4f) and %d above it (by up to %.4f). The exact rate is computed under the normal model; the direction and the size of the departure from 0.05 were as SCOPE reports (mean absolute difference from SCOPE\'s rate %.4f, from the nominal level %.4f).\n' % (
    nmet(m1t), len(m1t), len(m1t), len(below), -min(map(d, below)) if below else 0, len(above), max(map(d, above)) if above else 0, sum(abs(d(r)) for r in m1t) / len(m1t), sum(abs(F(r['simulated']) - 0.05) for r in m1t) / len(m1t)))

# ------------------------------------------------------------------ checks
cr = [c for c in C if c['inference'] == 'random']
rel = max(abs(F(c[a]) / F(c['analytic_' + a]) - 1) for c in cr for a in ('sigma2_TR', 'sigma2_eps', 'cov1', 'cov2', 'cov3'))
sens = [(abs(F(w['sens_power_exact']) - F(w['scope_power_exact'])), int(w['N'])) for w in M1]
pmin = [p for p in P if p['build'] == 'index.html']
L.append('## Checks that support the comparison\n')
lift = [int(p['N_cases']) - int(p['N_cases_before_whole_cases_per_class']) for p in pmin if p['inference'] == 'random']
smallest_txt = ('in every design that is neither capped nor at the minimum of 20 cases per class it is the smallest even count at which the power by the method that set the count reaches the target' if not lowp else
                'in %d of the designs that are neither capped nor at the minimum of 20 cases per class it is the smallest even count at which the power by the method that set the count reaches the target' % (sum(1 for w in W if w['capped_at_600'] != 'TRUE' and w['page_minimum_binds'] != 'TRUE') - len(lowp)))
L.append('- **The count is the one the page plans.** For every design the inputs were typed into the page of each build (%s plans per build: the %d designs, and the 8 random-reader designs for 0.80 again with the Hillis approximation selected). In every design that is not capped the page planned the count used here, and the page\'s solver on the grid of even counts gave the same count; %s (a scan of every even count from 40). The page checks its solution at the count it solved and then lifts that count to whole cases per class (in %d of the %d random-reader plans by one case); its exact power, Hillis value and false-positive rate at the solved count, and the power it reports at the planned count, equaled the values of its power function to 1e-9 (`results/scope-page-plans.csv`, `results/design-cells.csv`). The methods paragraph and the Active formula of every plan are saved in `results/scope-page-plans-min.json` and `results/scope-page-plans-src.json`.' % (BP['page_plans_per_build'], sum(1 for w in W if not w['design_id'].endswith('-h80')), smallest_txt, sum(1 for v in lift if v == 1), len(lift)))
L.append('- **The analysis code equals MRMCaov.** On %s simulated studies (both structures; 4, 5 and 6 readers; 40, 60 and 100 cases) the direct implementation used for the grid and `MRMCaov::mrmc()` 0.3.1 differed by at most %.1e (relative) in F, %.1e in the denominator degrees of freedom, %.1e in the random-reader p value, %.1e (relative) in the fixed-reader X² and %.1e in its p value, for both estimators; %s decisions at 0.05 differed (`results/equivalence-with-mrmcaov.csv`).' % (E[0]['datasets'], max(F(e['max_rel_diff_F']) for e in E), max(F(e['max_rel_diff_ddf']) for e in E), max(F(e['max_abs_diff_p_rrrc']) for e in E), max(F(e['max_rel_diff_X2']) for e in E), max(F(e['max_abs_diff_p_frrc']) for e in E), sum(int(e['decisions_differing_at_0.05']) for e in E)))
L.append('- **The components fed to SCOPE are right.** The calibrated components (10,000 calibration studies of 10 readers at 200 cases; reader-by-test variance from 2,000,000 simulated readers) agreed with the closed-form values of Hillis (2018, `MRMCaov::RMH_to_OR`) within %.1f%%; the true effect is known in closed form (`results/calibration-components.csv`).' % (100 * rel))
L.append('- **Sensitivity to the pilot-size scaling.** Recomputing SCOPE\'s exact power from the closed-form components at each design\'s own case count changed it by at most %.3f (at %s cases; at most %.4f in the designs with 170 cases or more).' % (max(sens)[0], big(max(sens)[1]), max(s for s, n in sens if n >= 170)))
L.append('- **Both builds.** The minified and the readable build gave the same function-level predictions for every design (largest difference %s), the same planned counts on the page, and the same page-level values (largest difference %s); the methods paragraphs of the %s plans were %s on the two builds.' % (BP['function_level_parity_max_abs_diff'], BP['page_parity_max_abs_diff'], BP['page_plans_per_build'], 'identical' if BP['methods_paragraphs_identical_on_both_builds'] == 'TRUE' else 'not identical'))
kept = [r for r in RUNS if r['result'].startswith('kept')]; simd = [r for r in RUNS if r['result'].startswith('simulated')]
simd_cells = sorted(set(r['design_id'] for r in simd), key=lambda c: [w['design_id'] for w in W].index(c))
simd_txt = '; '.join('%s, %s, %s cases' % (c, ' and '.join(sorted(set(r['hypothesis'] for r in simd if r['design_id'] == c))) + (' hypotheses' if len(set(r['hypothesis'] for r in simd if r['design_id'] == c)) > 1 else ' hypothesis'), big([r['N'] for r in simd if r['design_id'] == c][0])) for c in simd_cells)
if kept:
    L.append('- **Stored results (protocol section 5).** The simulated studies of a cell depend only on its count, the components of its model and its seed, not on SCOPE. Of the %d cell-hypotheses, %d kept the stored result made with the same count, components and seed (%d cells, re-read on 93.36, unchanged: their counts and every SCOPE value are those with which the stored results were made, to the last printed digit), and %d %s simulated in this run (%s). The calibration run was repeated and %s the stored components byte for byte, and %s cell-hypotheses of %s cells simulated again (`results/reproducibility-check.csv`) equaled the stored results in every column but the run time (%s of %s; `results/reproducibility-check-comparison.csv`). The stored results of the exploratory analysis are of the same counts and SCOPE values.' % (
        len(RUNS), len(kept), len(set(r['design_id'] for r in kept) - set(r['design_id'] for r in simd)), len(simd), 'was' if len(simd) == 1 else 'were', simd_txt if simd else 'none',
        'reproduced' if BP['calibration_reproduced_byte_for_byte'] == 'TRUE' else 'did NOT reproduce', BP['cell_hypotheses_simulated_again'], BP['cells_simulated_again'], BP['cell_hypotheses_identical'], BP['cell_hypotheses_simulated_again']))
else:   # every cell simulated in this run (no stored result kept)
    L.append('- **Every cell simulated in this run (protocol section 5).** The simulated studies of a cell depend only on its count, the components of its model and its seed, not on SCOPE. All %d cell-hypotheses (%d cells) were simulated in this run from their seeds; no stored result was kept (`results/simulation-runs.csv`). The calibration run was repeated and %s the components whose SHA-256 the protocol records byte for byte, and %s cell-hypotheses of %s cells simulated a second time (`results/reproducibility-check.csv`) equaled the main run in every column but the run time (%s of %s; `results/reproducibility-check-comparison.csv`). The results of the exploratory analysis are of the same counts and SCOPE values.' % (
        len(RUNS), len(set(r['design_id'] for r in simd)), 'reproduced' if BP['calibration_reproduced_byte_for_byte'] == 'TRUE' else 'did NOT reproduce', BP['cell_hypotheses_simulated_again'], BP['cells_simulated_again'], BP['cell_hypotheses_identical'], BP['cell_hypotheses_simulated_again']))
L.append('- **Reproducibility.** L\'Ecuyer-CMRG streams, one per chunk of 500 studies, so the results do not depend on the number of cores; seeds in `results/simulation-cells.csv`; R session in `R-session.txt`.\n')
L.append('## Deviations from the protocol\n')
L.append('None. The analysis of discrepancy (1) is the exploratory analysis announced in protocol section 8; it changes no cell and is reported separately from the acceptance criterion.\n')

# ------------------------------------------------------------------ scope, limitations
L.append('## What this study does and does not show\n')
L.append('- It shows that, in the designs sized for a power of 0.80, the planned analysis run on rating data rather than on normally distributed figures of merit had SCOPE\'s stated power plus %.3f to %.3f with random readers, and SCOPE\'s stated power %+.3f to %+.3f with fixed readers, for the fully crossed design with 4 to 10 readers and %s to %s cases, two variance structures and AUCs of 0.80 to 0.91.' % (min(map(d, r80)), max(map(d, r80)), min(map(d, f80)), max(map(d, f80)), big(min(int(w['N']) for w in W)), big(max(int(w['N']) for w in W))))
L.append('- It shows the size of the difference between the two power calculations in these designs: under the model of the analysis, a count set by the Hillis approximation for 0.80 has a power of %.4f to %.4f; the exact plan adds %d to %d cases.' % (min(F(x['hillis_count_exact_power']) for x in Xn), max(F(x['hillis_count_exact_power']) for x in Xn), min(int(x['extra_cases_of_exact_plan']) for x in Xn), max(int(x['extra_cases_of_exact_plan']) for x in Xn)))
L.append('- It does not cover AUCs above 0.91, ordinal (tied) ratings, unequal numbers of diseased and non-diseased cases, or figures of merit other than the empirical AUC. The additional power of the rating data depends on the design (on average %.3f in structure A, with an AI-aided AUC of 0.91, and %.3f in structure B, with 0.88) and should not be relied on to reduce a planned count.' % (mA, mB))
L.append('- The analysis itself is not calibrated: its false-positive rate with random readers was %.3f to %.3f for a nominal 0.05, as SCOPE reports; sizing by the exact power does not change that.\n' % (min(F(r['simulated']) for r in m1t), max(F(r['simulated']) for r in m1t)))
L.append('## Limitations of the plan seen in this study\n')
if lowp:
    w = lowp[0]
    L.append('- **The planned count can be above the smallest sufficient count.** In the design with structure %s, %s %s readers and a target of %s the page plans %s cases (power %s by the method that set the count), although that power already reaches the target at %s cases (`results/design-cells.csv`, column `sizing_power_at_smaller_count`).' % (w['structure'], w['J'], w['inference'], w['target_rule'], big(w['N']), f4(w['sizing_power_at_N']), big(w['N_smallest_even_reaching_target'])))

L.append('- **The case-level components are scaled from the pilot count.** SCOPE scales the error variance and the covariances by the ratio of the pilot count to the planned count; the true components of an AUC do not scale exactly so. The effect on the stated power was at most %.3f here (the sensitivity analysis above).\n' % max(sens)[0])

# ------------------------------------------------------------------ manuscript
L.append('## Implication for the manuscript\n')
L.append('SCOPE\'s exact power is the power of the planned analysis under the Obuchowski-Rockette model, and it is the default for every number of readers. Under that model a count set by the Hillis approximation falls short of the target, by %s. With simulated rating data the power of the analysis in the designs sized for 0.80 was SCOPE\'s exact power plus %.3f to %.3f, so the realized power at the Hillis-sized counts was %.3f to %.3f and at the exact-plan counts %.3f to %.3f. The accurate statement is therefore: the exact plan is the cautious plan, it costs %d to %d additional cases in these designs, and these simulations do not show that studies sized by the approximation are underpowered in practice when the figure of merit is an empirical AUC of 0.88 to 0.91.\n' % (
    '; '.join('%s with %d readers' % (both([0.80 - F(x['hillis_count_exact_power']) for x in byJ(J)]), J) for J in (4, 5, 6, 10) if byJ(J)), min(map(d, r80)), max(map(d, r80)), min(allH), max(allH), min(allE), max(allE),
    min(int(x['extra_cases_of_exact_plan']) for x in Xn), max(int(x['extra_cases_of_exact_plan']) for x in Xn)))
L.append('## How to re-run\n')
L.append('From the repository root, with `export NODE_PATH=$PWD/validation/node_modules OPENBLAS_NUM_THREADS=1` and `S=validation/studies/b-reader-study-simulation/scripts`:\n')
L.append('1. `Rscript $S/b_calibrate.R` (components of the simulation model; fixed reader sets)\n2. `Rscript $S/b_equivalence.R` (the analysis code against MRMCaov)\n3. `Rscript $S/b_design.R` (the plans read from the page of the frozen minified build; predictions at each count from both frozen builds; the design table)\n4. `python3 $S/b_fill_protocol.py` (design table into the protocol, or, for a registered protocol, the check that its section 7 equals the design table; its SHA-256)\n5. `Rscript $S/b_simulate.R` (the main simulation; a stored result with the same count and seed is kept, so remove `results/simulation-cells.csv`, `results/reproducibility-check.csv` and `results/diagnostic-numerator-denominator.csv` first to simulate every cell) and `B_OUT=results/reproducibility-check.csv B_CELLS=M2-B-J4-p80,M2-B-J5-p80,M2-B-J6-p80,M2-B-J6-p50,M2-B-J10-p80,M1-B-J10-p80,M1-B-J10-h80,M1-A-J6-p50 Rscript $S/b_simulate.R` (the reproducibility check)\n6. `node $S/b_scope_page.js validation/freeze/calculator-93.37/pathology-ai-sample-size-calculator.html $S/../results/page-plans-input.json $S/../results/scope-page-plans-src.json` (the same plans on the readable build)\n7. `Rscript $S/b_diagnostic.R` (exploratory analysis)\n8. `Rscript $S/b_summarise.R`, `python3 $S/b_write_summary.py`, `python3 $S/b_write_sup_tables.py` (result tables, this summary, the two supplementary-table fragments)\n')
open(os.path.join(H, 'summary.md'), 'w', encoding='utf-8').write('\n'.join(L))
print('written', len('\n'.join(L)), 'chars')
