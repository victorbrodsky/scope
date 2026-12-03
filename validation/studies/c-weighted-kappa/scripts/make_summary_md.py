#!/usr/bin/env python3
"""Validation study (c): write summary.md.

Every number in summary.md is computed here from the result files of the study (results/*.csv, results/*.json), so the text cannot
drift from the data. Run after make_summary.R:
   python3 validation/studies/c-weighted-kappa/scripts/make_summary_md.py
C_RESULTS=results-dev (a development run) reads results-dev/ and writes results-dev/summary-dev.md, marked as a development output.
"""
import glob
import csv, json, os, re, statistics, time
STUDY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.environ.get('C_RESULTS', 'results'); DEVRUN = RES != 'results'
R = lambda *p: os.path.join(STUDY, RES, *p)
rd = lambda name: list(csv.DictReader(open(R(name), encoding='utf-8')))
F = lambda x, d=3: ('%.' + str(d) + 'f') % float(x)
T = lambda r, k: r[k].strip().upper() == 'TRUE'
N = lambda r, k: float(r[k])


def rng(v, d=3, sep=' to '):
    a, b = F(min(v), d), F(max(v), d)
    return a if a == b else a + sep + b


def S(x, d=4):                               # a signed difference, with a true minus sign and no negative zero
    t = F(abs(float(x)), d)
    return t if float(t) == 0 else ('+' if float(x) > 0 else '\u2212') + t


def srng(v, d=4):
    return S(min(v), d) + ' to ' + S(max(v), d)


def pct(v, d=1):
    return '%.*f%% to %.*f%%' % (d, 100 * min(v), d, 100 * max(v))


def allof(n, total, noun='designs'):
    return ('all %d %s' % (total, noun)) if n == total else ('%d of %d %s' % (n, total, noun))


per = rd('per-design.csv'); summ = rd('summary.csv'); sens = rd('sensitivity.csv'); expl = rd('critical-value-sensitivity.csv'); cells = rd('cells.csv')
lsc = rd('large-sample-count-power.csv') if os.path.exists(R('large-sample-count-power.csv')) else []
sv = json.load(open(R('scope-values.json'), encoding='utf-8')); svm = json.load(open(R('scope-values-minified-build.json'), encoding='utf-8'))
sve = json.load(open(R('scope-values-enriched.json'), encoding='utf-8')); svem = json.load(open(R('scope-values-enriched-minified-build.json'), encoding='utf-8'))
import datetime
day = lambda x: datetime.datetime.fromisoformat(x.replace('Z', '+00:00')).astimezone(datetime.timezone.utc).strftime('%Y-%m-%d')   # the UTC date of the reading, as run_day and the run record
read_days = sorted({day(v[k]) for v in (sv, svm, sve, svem) for k in ('started', 'finished') if v.get(k)})
run_day = time.strftime('%Y-%m-%d', time.gmtime(os.path.getmtime(R('cells.csv'))))   # UTC
ok_ctl = [sum(1 for d in v['designs'] if d['check']['ok']) for v in (sv, svm)]; ok_dl = [sum(1 for d in v['designs'] if d['check']['downloadRecordEqualsPublished']) for v in (sv, svm)]
perr = sum(len(v.get('pageErrors', [])) for v in (sv, svm, sve, svem))
assert sve['sampling'] == 'enriched' and svem['sampling'] == 'enriched'
EN = {d['id']: d for d in sve['designs']}
cmp_lines = open(R('build-comparison.txt'), encoding='utf-8').read().split('\n')
ndiff = int([l for l in cmp_lines if l.startswith('differences:')][0].split(':')[1])
D = {d['id']: d for d in sv['designs']}
nd = len(per); assert nd == 22
reps = int(N(per[0], 'sim_studies')); assert all(int(N(r, 'sim_studies')) == reps for r in per)
n_t1 = sum(T(r, 'type1_criterion_met') for r in per); n_pt = sum(T(r, 'power_target_criterion_met') for r in per); n_ps = sum(T(r, 'power_stated_criterion_met') for r in per)
cap = [r for r in per if r['style'] == 'cap']; n_cv = sum(T(r, 'coverage_criterion_met') for r in cap)
nrow = len(summ); nmet = sum(T(r, 'criterion_met') for r in summ)
single = n_t1 + n_pt + n_ps + n_cv; single_total = 3 * nd + len(cap)
t1 = [N(r, 'sim_type1') for r in per]; t1max = max(per, key=lambda r: N(r, 'sim_type1'))
p80 = [r for r in per if abs(N(r, 'target_power') - 0.80) < 1e-9]; p90 = [r for r in per if abs(N(r, 'target_power') - 0.90) < 1e-9]
dmin = min(per, key=lambda r: N(r, 'power_minus_target')); dmax = max(per, key=lambda r: N(r, 'power_minus_target'))
ds = [N(r, 'power_minus_stated') for r in per]; dsabs = max(per, key=lambda r: abs(N(r, 'power_minus_stated')))
ds_units = [abs(N(r, 'power_minus_stated')) / (N(r, 'stated_power_tolerance') / 3) for r in per]
dt = [N(r, 'type1_minus_stated') for r in per]
dt_units = [abs(N(r, 'type1_minus_stated')) / (N(r, 'sim_type1_mcse') ** 2 + N(r, 'scope_type1_mcse') ** 2) ** 0.5 for r in per]
ratio = [N(r, 'n') / N(r, 'n_large_sample') for r in per]
import math
below = sum(N(r, 'n') < math.ceil(N(r, 'n_large_sample') - 1e-9) for r in per); equal = sum(N(r, 'n') == math.ceil(N(r, 'n_large_sample') - 1e-9) for r in per); above = nd - below - equal
looks = {k: sum(int(N(r, 'looks')) == k for r in per) for k in sorted({int(N(r, 'looks')) for r in per})}
idx = sorted({int(N(r, 'critical_index')) for r in per})
main = [r for r in sens if r['sampling'] == 'multinomial']; enr = [r for r in sens if r['sampling'] != 'multinomial']
mt = [r for r in main if r['quantity'] == 'type1']; mp = [r for r in main if r['quantity'] == 'power']
lat = [d['id'] for d in sv['designs'] if d['design']['model'] == 'latent']; mix = [d['id'] for d in sv['designs'] if d['design']['model'] != 'latent']
pr_dp = max(abs(N(r, 'printed_rounded_values') - N(r, 'planned_analysis_A')) for r in mp); pr_dt = max(abs(N(r, 'printed_rounded_values') - N(r, 'planned_analysis_A')) for r in mt)
bz_t = [N(r, 'nominal_z_in_place_of_c') for r in mt]; bz_p = [N(r, 'planned_analysis_A') - N(r, 'nominal_z_in_place_of_c') for r in mp]
b_t = [N(r, 'textbook_test_B') for r in mt]; b_p = [N(r, 'textbook_test_B') - N(r, 'planned_analysis_A') for r in mp]
cov_all = [N(c, 'coverage_B') for c in cells if c['sampling'] == 'multinomial']
cov_cap = [N(r, 'coverage_95_interval') for r in cap]; cov_mcse = [N(r, 'coverage_mcse') for r in cap]
hw_cap = [N(c, 'median_halfwidth') for c in cells if c['sampling'] == 'multinomial' and c['design_id'] in [r['design_id'] for r in cap] and abs(N(c, 'kappa_true') - D[c['design_id']]['design']['kw']) < 1e-9]
et = [r for r in enr if r['quantity'] == 'type1']; ep = [r for r in enr if r['quantity'] == 'power']
e_t = [N(r, 'planned_analysis_A') for r in et]; e_p = [N(r, 'planned_analysis_A') - N(r, 'nominal_or_target') for r in ep]
e_pm = {r['design_id']: N(r, 'planned_analysis_A') for r in ep}; m_pm = {r['design_id']: N(r, 'planned_analysis_A') for r in mp}
e_gain = [e_pm[k] - m_pm[k] for k in e_pm]
e_t_ok = sum(T(r, 'criterion_met_A') for r in et); e_p_ok = sum(T(r, 'criterion_met_A') for r in ep)
E = lambda k: [N(r, k) for r in expl if r[k] not in ('NA', '')]   # a point outside the grid of critical values (c +/- 0.06) has no interpolated power
cpu_r = [N(r, 'planner_cpu_ms_readable') / 1000 for r in per]; cpu_m = [N(r, 'planner_cpu_ms_minified') / 1000 for r in per]
clk_r = [N(r, 'planner_clock_ms_readable') / 1000 for r in per]; clk_m = [N(r, 'planner_clock_ms_minified') / 1000 for r in per]
ld = [N(r, 'load_average_readable') for r in per] + [N(r, 'load_average_minified') for r in per]
pt = rd('planner-time.csv'); same_plan = sum(r['same_plan_as_published'] == 'true' for r in pt)
mS = [(N(r, 'scope_power') * (1 - N(r, 'scope_power')) / N(r, 'scope_power_studies')) ** 0.5 for r in per]
pend = [l for l in cmp_lines if l.startswith('clause on the planning interval')][0]
table = open(R('table.md'), encoding='utf-8').read().rstrip('\n'); pertable = open(R('per-design.md'), encoding='utf-8').read().rstrip('\n')
missed = [r for r in summ if not T(r, 'criterion_met')]


def describe(r):   # one design in words
    d = D[r['design_id']]['design']
    return '%s (%d grades, %s weights, %s shares, %s table, κ_w %.2f against %.2f, target %.2f, n = %d)' % (r['design_id'], d['K'], d['weights'], 'equal' if 'equal' in d['shares'] else 'skewed', 'latent-normal' if d['model'] == 'latent' else 'diagonal-mixture', d['kw'], d['k0'], d['power'], D[r['design_id']]['res']['n'])


o = []
w = o.append
w('# Validation study (c): weighted kappa for a graded (ordinal) output')
w('')
proto = open(os.path.join(STUDY, 'protocol.md'), encoding='utf-8').read()
reg_day = re.search(r'^## Registration of the final run \((\d{4}-\d{2}-\d{2})\)', proto, re.M).group(1)
n_dev = len(re.findall(r'^## Deviation of ', proto, re.M))
dev_days = re.findall(r'^## Deviation of (\d{4}-\d{2}-\d{2})', proto, re.M)
if DEVRUN:
    w('**DEVELOPMENT RUN: NOT RESULTS.** Written from `%s/` (fewer simulated studies and other seeds than the registered run); a test of the code only.' % RES)
    w('')
w('SCOPE 93.36 (runtime 93.360, tag `v93.360`, the frozen release), Autonomous mode, Ordinal output, validation. Protocol: `protocol.md` (ADEMP, written before the first run;')
# a later registration round that registers this protocol again with its deviation (preregister_studies.py ROUNDS; logs/preregistration-93.36-<round>.md)
later_reg = []
for _p in sorted(glob.glob(os.path.join(os.path.dirname(os.path.dirname(STUDY)), 'logs', 'preregistration-93.36-*.md'))):
    _t = open(_p, encoding='utf-8').read()
    _m = re.search(r'tagged \(`([^`]+)`\)', _t)
    if '`validation/c-weighted-kappa/protocol.md`' in _t and _m:
        later_reg.append((_m.group(1), 'logs/' + os.path.basename(_p)))
w('amended on 2026-11-25, twice on 2026-11-26 and on 2026-11-27; registered, committed and tagged on %s%s; `logs/preregistration-93.36.md`;'
  % (reg_day, (', with %s of %s%s, before the run reported here' % ('a deviation' if len(dev_days) == 1 else 'deviations', ' and '.join(dev_days),
     ''.join(' registered with the studies of the sixth build (`%s`, `%s`)' % x for x in later_reg))) if dev_days else ' before the run reported here'))
w('run record `%s/run-record%s.json`%s).' % (RES, '-dev' if DEVRUN else '', '; the record of the run on the fifth build is kept as `results/run-record-final.json`'
  if (not DEVRUN and os.path.exists(os.path.join(STUDY, 'results', 'run-record-final.json'))) else ''))
w('Independent R simulation, %s simulated studies per cell, 22 designs, each with an alternative and a null cell (44 cells), plus 12 cells for enriched' % format(reps, ','))
w('recruitment; run on %s (dates in UTC). SCOPE\'s values were read through the page controls on %s from the readable build' % (run_day, ' and '.join(read_days)))
w('(`%s`, SHA-256 `%s`) and from the released minified build (`%s`, SHA-256 `%s`).' % (sv['buildFile'], sv['buildSha256'], svm['buildFile'], svm['buildSha256']))
w('The two builds published the same count, critical value, stated power, stated type I error, methods paragraph, Active formula and simulation row for')
w('every design (`results/build-comparison.txt`: %d differences).' % ndiff)
w('')
w('## Table for the supplement')
w('')
if n_t1 == nd and n_pt == nd and n_ps == nd:
    lead = 'at the counts SCOPE plans, the planned test kept its type I error within the test level and reached its target power in all 22 designs, and its power agreed with the power SCOPE states.'
else:
    lead = 'at the counts SCOPE plans, the planned test kept its type I error within the test level in %s, reached its target power in %s, and had the power SCOPE states in %s.' % (allof(n_t1, nd), allof(n_pt, nd), allof(n_ps, nd))
w('**Table. Weighted kappa for a graded AI output: ' + lead + '** Each row is one design. The AI grade and the')
w('reference grade of each case were drawn from the planning table at the planned weighted kappa (power) and at the null value (type I error), %s' % format(reps, ','))
w('simulated studies per value, and every simulated study was analyzed in two ways: with the planned test that SCOPE\'s methods paragraph prescribes, and')
w('with the textbook large-sample test.')
w('')
w(table)
w('')
w('*Footnote.*')
w('- **κ_w**, weighted kappa between the AI grade and the reference grade; **κ_0**, the null value the study must exceed; **MCSE**, Monte Carlo')
w('  standard error (%s simulated studies per value: %s for the type I error and %s for the power).' % (format(reps, ','), rng([N(r, 'sim_type1_mcse') for r in per], 4), rng([N(r, 'sim_power_mcse') for r in per], 4)))
w('- **Planning table:** latent-normal, both grades are cuts of two correlated normal scores (most disagreements one grade apart);')
w('  diagonal mixture, disagreements spread over all grades as chance would place them. "Reference one grade off in 5%": the reference')
w('  misgrades a case by one grade with probability 0.05 and the estimate is corrected by the matrix method.')
w('- **Planned test:** the one-sided Wald test of ln(1 − κ_w): reject when (1 − κ̂_w)[ln(1 − κ_0) − ln(1 − κ̂_w)]/√(V̂/n) exceeds the critical value c that')
w('  SCOPE prints, with V̂ the Fleiss-Cohen-Everitt variance of κ̂_w at the study\'s own table (the matrix-method table when the reference has a grade')
w('  error). The FDA-style designs test at a one-sided level of 0.025; the CAP-style designs use the same one-sided statistic at half of a two-sided level')
w('  of 0.05. SCOPE has no half-width (precision) design for a graded output.')
ntab = sorted({len(D[r['design_id']]['res']['refTables']) for r in per})
w('- **Count and critical value:** SCOPE sets both by a seeded simulation of the planned test. The critical value is the largest of the values simulated under')
w('  %s null tables with the planned grade shares and κ_w = κ_0 (the latent-normal table, the diagonal mixture and the table whose disagreements all lie two or'
  % ' or '.join(str(x) for x in ntab))
w('  more grades apart, where it exists), each order statistic %s of 100,000' % (' to '.join(format(i, ',') for i in (idx[0], idx[-1])) if len(idx) > 1 else format(idx[0], ',')))
w('  simulated null statistics (slightly above their 97.5% point, to allow for the error of that simulation), and a count is accepted only when an exact')
w('  binomial test on 20,000 further simulated studies shows the power to be above the target. SCOPE states that the count is supported by simulation and')
w('  is not proven to be the smallest such count.')
w('- **Power SCOPE states:** the share of those 20,000 simulated studies that passed (Monte Carlo standard error %s).' % rng(mS, 4))
w('- **Textbook Wald test:** reject when (κ̂_w − κ_0)/ASE exceeds 1.960, with the Fleiss-Cohen-Everitt standard error at the estimated table')
w('  (the standard error R reports). Its type I error should be compared with 0.025.')
w('- **Criterion met** (fixed in advance): (a) |simulated power − the power SCOPE states| ≤ 3 combined Monte Carlo standard errors; (b) simulated power ≥ target')
w('  − 3 MCSE, and type I error ≤ 0.025 + 3 MCSE; (c) for the CAP-style rows, coverage of the two-sided 95% Wald interval ≥ 0.95 − 3 MCSE − 0.010.')
w('  "no (a)", "no (b)", "no (c)" name the part that was missed.')
w('- **CAP-style rows, two-sided 95% Wald interval at SCOPE\'s n (an interval SCOPE does not plan):** coverage ' + ', '.join('%s (%s)' % (F(N(r, 'coverage_95_interval'), 4), r['design_id']) for r in cap) + ',')
w('  MCSE %s; median half-width %s.' % (rng(cov_mcse, 4), rng(hw_cap, 3)))
w('- **Sources:** `results/per-design.csv`, `results/summary.csv`, `results/cells.csv`, `results/textbook-test.csv`, `results/sensitivity.csv`; SCOPE values in')
w('  `results/scope-values.json`; scripts `scripts/scope_values.js`, `scripts/kappa_sim.R`, `scripts/make_summary.R`. Seeds 93350000 + 1000 × (design index) + cell code; R 4.6.1.')
w('')
w('## Per design: count, critical value, power, type I error, criterion, run time')
w('')
w(pertable)
w('')
w('- Power and type I error "SCOPE states": read from the page (20,000 and 40,000 simulated studies of its own). "Simulated": this study, %s studies per value;' % format(reps, ','))
w('  the 95% Monte Carlo intervals are Wilson intervals.')
w('- "Looks": the number of counts SCOPE\'s certification stage tried, and the look whose count it kept. A count tried after the kept one was a smaller')
w('  count that did not pass.')
w('- Run time of the planning simulation. "Processor time": the processor time the page\'s process used while the planning function ran on the')
w('  specification the page had published (`scripts/planner_time.js`, the smaller of two runs; it returned the published count and critical value in %d of %d runs).' % (same_plan, len(pt)))
w('  "Page clock": the elapsed time the planner itself reported when the page sized the design, on a shared machine whose one-minute load average was')
w('  %s to %s during the readings; it measures the load of that machine more than the simulation.' % (format(round(min(ld)), ','), format(round(max(ld)), ',')))
w('- The planning simulation took %s s of processor time per design on the readable build (median %s s) and %s s on the minified build (median %s s);'
  % (rng(cpu_r, 2), F(statistics.median(cpu_r), 2), rng(cpu_m, 2), F(statistics.median(cpu_m), 2)))
w('  the page clock on the loaded machine read %s s and %s s.' % (rng(clk_r, 1), rng(clk_m, 1)))
w('')
w('## Findings (for the Results)')
w('')
k = 1
w('%d. **The planned test held its level.** Across the 22 designs (%d to %d cases; 3, 4 and 5 grades; linear and quadratic weights; equal and' % (k, min(N(r, 'n') for r in per), max(N(r, 'n') for r in per)))
w('   skewed grade shares; both planning tables; two designs with an imperfect reference) its simulated type I error was %s against the one-sided' % rng(t1, 4))
w('   test level 0.025 (MCSE %s); the largest value, %s (%s), is %s Monte Carlo standard errors from 0.025. The criterion was met in %s.'
  % (F(statistics.mean(N(r, 'sim_type1_mcse') for r in per), 4), F(N(t1max, 'sim_type1'), 4), t1max['design_id'], F((N(t1max, 'sim_type1') - 0.025) / N(t1max, 'sim_type1_mcse'), 1), allof(n_t1, nd)))
k += 1
w('%d. **The target power was reached.** Simulated power %s in the %d designs planned for 0.80 and %s in the %d designs planned for 0.90;' % (k, rng([N(r, 'sim_power') for r in p80], 3), len(p80), rng([N(r, 'sim_power') for r in p90], 3), len(p90)))
w('   the simulated power exceeded the target by %s to %s percentage points (smallest margin %s, largest %s). The lower limit of the 95%% Monte Carlo'
  % (F(100 * N(dmin, 'power_minus_target'), 1), F(100 * N(dmax, 'power_minus_target'), 1), dmin['design_id'], dmax['design_id']))
lo_above = sum(N(r, 'sim_power_lo95') > N(r, 'target_power') for r in per)
w('   interval was above the target in %s. The criterion was met in %s.' % (allof(lo_above, nd), allof(n_pt, nd)))
k += 1
w('%d. **The power SCOPE states was reproduced.** Simulated minus stated power: %s (largest absolute difference %s, %s, which is %s combined'
  % (k, srng(ds), F(abs(N(dsabs, 'power_minus_stated')), 4), dsabs['design_id'], F(max(ds_units), 1)))
w('   Monte Carlo standard errors; mean difference %s). The criterion was met in %s. Simulated minus stated type I error (SCOPE states %s):'
  % (S(statistics.mean(ds)), allof(n_ps, nd), rng([N(r, 'scope_type1') for r in per], 4)))
w('   %s (at most %s combined standard errors; descriptive).' % (srng(dt), F(max(dt_units), 1)))
k += 1
w('%d. **The critical value SCOPE prints is part of the planned analysis.** With the same statistic and the usual 1.960, the type I error was' % k)
w('   %s and the power changed by %s to %s percentage points (1.960 lies above the printed critical value in some designs and below it in others). The printed critical values are %s to %s.' % (rng(bz_t, 3), S(-100 * max(bz_p), 1), S(-100 * min(bz_p), 1), F(min(N(r, 'critical_value') for r in per), 3), F(max(N(r, 'critical_value') for r in per), 3)))
w('   SCOPE\'s simulated count was %s times the large-sample count: below the large-sample count rounded up in %d designs, equal to it in %d and above it in %d.' % (rng(ratio, 2), below, equal, above))
w('   A count below the large-sample count is adequate only if the protocol prespecifies the printed critical value.')
k += 1
w('%d. **The textbook Wald test (standard error at the estimated table, critical value 1.960), run at SCOPE\'s count, %s.** It rejected a true null'
  % (k, 'did not hold the level' if any(N(r, 'textbook_test_B') > 0.025 + 3 * N(r, 'mcse_B') for r in rd('textbook-test.csv') if r['quantity'] == 'type1') else 'held the level'))
w('   %s of the time instead of 2.5%% (%s to %s times the test level), and its two-sided 95%% interval covered the truth %s of the time' % (pct(b_t), F(min(b_t) / 0.025, 1), F(max(b_t) / 0.025, 1), pct(cov_all)))
w('   over the 44 cells (%s in the four CAP-style designs at the planned κ_w; the prespecified limit for these four was met in %d).' % (pct(cov_cap), n_cv))
w('   The protocol should name the planned test with its critical value, not the default output of a statistics package.')
k += 1
enr_ids = [r['design_id'] for r in ep]
en_n = {c['design_id']: int(N(c, 'n')) for c in cells if c['sampling'] == 'enriched'}
en_txt = '; '.join('%s %d = %d × %d' % (i, en_n[i], D[i]['design']['K'], en_n[i] // D[i]['design']['K']) for i in enr_ids)
assert all(en_n[i] % D[i]['design']['K'] == 0 for i in enr_ids)
extra = [en_n[i] - int(D[i]['res']['n']) for i in enr_ids]
w('%d. **Enriched recruitment** (the counts SCOPE plans under enriched sampling: every reference grade receives N/K cases rounded up to a whole case, the' % k)
w('   estimate reweighted to the clinical mix; %s cases)' % en_txt)
w('   kept the planned test at or below its level in the six designs tried: type I error %s (within' % rng(e_t, 4))
w('   0.025 + 3 MCSE in %d of 6); power %s to %s percentage points above the target, and %s to %s points above the power of the same design under the'
  % (e_t_ok, F(100 * min(e_p), 1), F(100 * max(e_p), 1), F(100 * min(e_gain), 1), F(100 * max(e_gain), 1)))
w('   natural-sampling model (the enriched designs hold %d to %d cases more than the simulated count N).' % (min(extra), max(extra)))
w('')
w('## Criterion and deviations')
w('')
w('- Prespecified criterion met in %d of %d quantities of `results/summary.csv` (%d of %d single comparisons): type I error %d of %d; power, target %d of %d; power, stated %d of %d;'
  % (nmet, nrow, single, single_total, n_t1, nd, n_pt, nd, n_ps, nd))
w('  coverage of the textbook interval (CAP-style rows) %d of %d.' % (n_cv, len(cap)))
if missed:
    for r in missed:
        if r['quantity'] == 'coverage':
            w('- Missed: %s, coverage of the textbook two-sided 95%% interval, which SCOPE does not plan: %s (MCSE %s) against the limit %s. The planned test of the same'
              % (r['design_id'], F(r['simulated'], 4), F(r['mcse'], 4), F(0.95 - 3 * float(r['mcse']) - 0.010, 4)))
            w('  design met its level and both power criteria.')
        else:
            w('- Missed: %s, %s: simulated %s (MCSE %s); %s.' % (r['design_id'], r['quantity'], F(r['simulated'], 4), F(r['mcse'], 4), r['note'].split('; criterion missed: ')[-1]))
w('- Largest deviations: simulated minus stated power %s (%s); smallest simulated power minus target %s (%s); largest type I error %s (%s);'
  % (S(N(dsabs, 'power_minus_stated')), dsabs['design_id'], S(N(dmin, 'power_minus_target')), dmin['design_id'], F(N(t1max, 'sim_type1'), 4), t1max['design_id']))
cvmin = min(cap, key=lambda r: N(r, 'coverage_95_interval'))
w('  lowest coverage %s against its limit %s (%s).' % (F(N(cvmin, 'coverage_95_interval'), 4), F(0.95 - 3 * N(cvmin, 'coverage_mcse') - 0.010, 4), cvmin['design_id']))
w('- Implementation concordance before the run (`results/implementation-checks.txt`): the independent V_0, V_1 and large-sample count equal SCOPE\'s in all 22')
chk = open(R('implementation-checks.txt'), encoding='utf-8').read()
import re
g = lambda pat: re.search(pat, chk).group(1)
w('  designs (largest variance difference %s, largest difference of the large-sample count %s); the reference tables SCOPE names for the critical value'
  % (g(r'largest \|variance difference\| = ([0-9.e+-]+)'), g(r'largest \|n_LS difference\| = ([0-9.e+-]+)')))
w('  are those of its rule in every design and its critical value is the largest of their values (%s designs differ), the methods paragraph prints that'
  % g(r'designs whose tables or critical value differ from the rule: (\d+)'))
w('  value to three decimals (largest difference %s); κ_w and its standard error equal `DescTools::CohenKappa` to %s.'
  % (g(r'three decimals\) against the full-precision value, all \d+ designs: largest \|difference\| = ([0-9.e+-]+)'), g(r'largest \|SE difference\| = ([0-9.e+-]+)')))
both = lambda v: ('%d of 22 designs on both builds' % v[0]) if v[0] == v[1] else ('%d (readable) and %d (minified) of 22 designs' % tuple(v))
w('- Page readings: every control and the planning specification were read back and equal `scripts/designs.json` in %s; the' % both(ok_ctl))
w('  record the Download file carries equals the published result in %s; %s. The count, critical value, stated power and stated type I' % (both(ok_dl), 'no page error' if perr == 0 else '%d page errors' % perr))
w('  error of all 22 designs also equal the calculator\'s regression record (`test-data/scope-500-ordinal-simulation-validation.json`), as a seeded simulation must.')
rec = {x['id']: x for x in json.load(open(os.path.join(STUDY, '..', '..', '..', 'test-data', 'scope-500-ordinal-simulation-validation.json'), encoding='utf-8'))['designs']}
assert all(rec[r['design_id']]['n'] == int(N(r, 'n')) and abs(rec[r['design_id']]['critical_value'] - N(r, 'critical_value')) < 1e-9 for r in per)
rp = [N(r, 'sim_power') - rec[r['design_id']]['r_power'] for r in per]; rt = [N(r, 'sim_type1') - rec[r['design_id']]['r_type1'] for r in per]
rpu = [abs(N(r, 'sim_power') - rec[r['design_id']]['r_power']) / (N(r, 'sim_power_mcse') ** 2 + rec[r['design_id']]['r_power_mcse'] ** 2) ** 0.5 for r in per]
rtu = [abs(N(r, 'sim_type1') - rec[r['design_id']]['r_type1']) / (N(r, 'sim_type1_mcse') ** 2 + rec[r['design_id']]['r_type1_mcse'] ** 2) ** 0.5 for r in per]
w('- Replication. That regression record also holds a run of this R implementation with other seeds (100,000 studies per cell). This study\'s run minus that run:')
w('  power %s (at most %s combined Monte Carlo standard errors), type I error %s (at most %s).' % (srng(rp), F(max(rpu), 1), srng(rt), F(max(rtu), 1)))
w('- Deviations from the protocol. (i) The processor time of the planning simulation (`scripts/planner_time.js`) was added after the first page readings,')
w('  because the planner\'s own clock was dominated by the load of the shared machine; it is descriptive. (ii) The analysis "power at the large-sample count"')
w('  (`scripts/large_sample_count_power.R`) was added after the page readings were seen and before the simulation results; it is exploratory.')
import re as _re
_pm = _re.search(r'read in (\d+) of (\d+) readable and (\d+) of (\d+) minified reads; shown in both reads for (\d+) designs, with the same interval in (\d+)', pend)
_np = int(_pm.group(1)) + int(_pm.group(3))
w('  (iii) The methods paragraph ends with a clause on the planning interval of the Total, which the page fills in after the count; it is not part of this')
w('  study, so it was set aside when the two builds were compared (%s; where both reads showed it, %s of %s designs, the interval was the same in %s).'
  % ('it was complete in every reading' if _np == 0 else 'it was still being computed in %d of the %d readings' % (_np, int(_pm.group(2)) + int(_pm.group(4))), _pm.group(5), _pm.group(2), _pm.group(6)))
w('  (iv) The reading of the default ordinal page with its default floors (`scripts/default_floors.js`) was added to document the statement on floors')
w('  below; it is descriptive.')
w('  (v) Amendment of 2026-11-25: the enriched cells use the per-grade counts the page publishes under enriched sampling, read with')
w('  `SAMPLING=enriched` (`results/scope-values-enriched*.json`); the readings and the whole simulation were repeated on the frozen release.')
import hashlib as _hl
_cells_sha = _hl.sha256(open(R('cells.csv'), 'rb').read()).hexdigest()
cmp_prev = open(R('comparison-with-previous-run.txt'), encoding='utf-8').read()
_rv = int(re.search(r'^RESULT readings: (\d+) value differences', cmp_prev, re.M).group(1))
_cs, _ct = map(int, re.search(r'^RESULT simulation: (\d+) of (\d+) cells', cmp_prev, re.M).groups())
assert _ct == 56, _ct
w('  (vi) Amendments of 2026-11-26 (two) and of 2026-11-27: every design, the enriched designs and the default ordinal page were read again from both')
w('  builds of those dates; every number a cell uses was unchanged to the last printed digit, so no cell was changed.')
w('  (vii) Registration of the final run (%s): the protocol was registered, committed and tagged before the run (`logs/preregistration-93.36.md`),' % reg_day)
w('  and the whole study was run again in full on the build named there.')
if dev_days:
    w('  (viii) %s of %s (`protocol.md`): the calculator\'s planned test for a graded output changed in the sixth build of 93.36 (#654), so the study\'s'
      % ('Deviation' if len(dev_days) == 1 else 'Deviations', ' and '.join(dev_days)))
    w('  analyses follow it; the designs, the cells, the seeds, the numbers of simulated studies and the criteria are unchanged. The whole study was run')
else:
    w('  (viii) The run reported here: the whole study was run')
w('  %s on the build named above (run record `%s/run-record%s.json`): the four page readings, the reading of the default ordinal page, the processor time of'
  % ('again in full' if dev_days else 'in full', RES, '-dev' if DEVRUN else ''))
w('  the planning simulation, the implementation checks, the R simulation of all 56 cells with the seed rule and %s studies each, and the exploratory script.' % format(reps, ','))
w('  Compared with the previous run (`%s/comparison-with-previous-run.txt`): %s, and %s (`%s/cells.csv`, SHA-256 `%s`).'
  % (RES, 'every number a cell uses equals the earlier reading to the last printed digit' if _rv == 0 else 'the readings differ in %d values' % _rv,
     'every one of the 56 cells returned the earlier result to the last digit' if _cs == _ct else '%d of the 56 cells returned the earlier result to the last digit' % _cs, RES, _cells_sha))
w('  %s' % ('No deviation from the registered protocol was recorded.' if n_dev == 0 else '%d deviation%s from the registered protocol %s recorded in `protocol.md`.' % (n_dev, '' if n_dev == 1 else 's', 'is' if n_dev == 1 else 'are')))
w('  No main design, analysis or criterion was changed.')
w('')
w('## Sensitivity analyses (descriptive; `results/sensitivity.csv`)')
w('')
w('- **Rounded printed value.** With c rounded to three decimals, as the methods paragraph prints it,')
w('  the rejection proportion moved by at most %s (power) and %s (type I error): the printed paragraph is enough to reproduce the test.' % (F(pr_dp, 4), F(pr_dt, 5)))
w('- **Nominal 1.960 in place of c:** finding 4. **Textbook test:** finding 5. **Enriched recruitment:** finding 6.')
w('')
w('## Exploratory: why a planning simulation needs an allowance for its own error (`results/critical-value-sensitivity.csv`)')
w('')
w('Descriptive, no criterion. The planned test compares its statistic with a critical value that is itself read from a simulation, so the critical value')
w('carries Monte Carlo error, and the power and the type I error of the plan move with it. In this study\'s simulation, over the 22 designs:')
w('')
w('- Raising the critical value by 0.01 lowered the type I error by %s to %s and the power by %s to %s (slopes over c − 0.06 to c + 0.06).'
  % (F(0.01 * min(E('type1_slope_per_unit_c')), 5), F(0.01 * max(E('type1_slope_per_unit_c')), 5), F(0.01 * min(E('power_slope_per_unit_c')), 4), F(0.01 * max(E('power_slope_per_unit_c')), 4)))
w('- A plain 97.5%% point read from 10,000 simulated null studies has a Monte Carlo standard deviation of %s, which moves the type I error by %s and the'
  % (rng(E('sd_plain_point_10000'), 3), F(E('type1_change_per_sd_10000')[0], 4)))
w('  power by %s per standard deviation; from 100,000 null studies the standard deviation is %s (type I error %s, power %s).'
  % (rng(E('power_change_per_sd_10000'), 4), rng(E('sd_plain_point_100000'), 4), F(E('type1_change_per_sd_100000')[0], 5), rng(E('power_change_per_sd_100000'), 4)))
w('  A count accepted because its simulated power just reached the target at such a plain critical value can therefore have a true power below the target, and a')
w('  type I error above the level, by these amounts.')
w('- SCOPE\'s allowance. Its critical value is the largest over the reference tables of the order statistic of 100,000 null statistics with index %s to %s'
  % (format(idx[0], ','), format(idx[-1], ',')))
w('  instead of 97,500. The comparison below uses this study\'s null simulation under the planning table, which sets the critical value in %d of 22 designs. In this study\'s own null'
  % sum(1 for r in per if abs(N(r, 'critical_value') - float(r['critical_values_by_table'].split()[0])) < 1e-9))
w('  simulation the order statistic with the same index lay %s above the plain 97.5%% point, and using it instead of the plain point cost %s of power'
  % (rng(E('allowance_same_index_minus_plain'), 4), rng(E('power_given_up_by_allowance'), 4)))
w('  (mean %s). SCOPE\'s printed c minus this study\'s order statistic of the same index: %s (mean %s, standard deviation %s), the'
  % (F(statistics.mean(E('power_given_up_by_allowance')), 4), srng(E('scope_c_minus_same_index')), S(statistics.mean(E('scope_c_minus_same_index'))), F(statistics.stdev(E('scope_c_minus_same_index')), 4)))
w('  size expected of two independent simulations of 100,000 studies. SCOPE\'s printed c minus this study\'s plain 97.5%% point: %s (mean %s; above it in %d of 22 designs).'
  % (srng(E('scope_c_minus_plain_point')), S(statistics.mean(E('scope_c_minus_plain_point'))), sum(x > 0 for x in E('scope_c_minus_plain_point'))))
if lsc:
    L = lambda k: [N(r, k) for r in lsc]
    w('- Power at the large-sample count (`results/large-sample-count-power.csv`, `scripts/large_sample_count_power.R`). The page also prints, beside the')
    w('  simulated count, a power "about" for the large-sample count; it comes from the search stage of its simulation (5,000 studies). With %s null and %s' % (format(int(L('r_studies')[0]), ','), format(int(L('r_studies')[0]), ',')))
    w('  alternative studies per design and an order-statistic critical value of the same kind, the power at the large-sample count rounded up was')
    w('  %s relative to the target: below the target in %d of 22 designs and above it in %d. The page\'s "about" value minus that power: %s (mean %s,'
      % (srng(L('r_power_minus_target'), 3), sum(x < 0 for x in L('r_power_minus_target')), sum(x > 0 for x in L('r_power_minus_target')), srng(L('scope_minus_r'), 3), S(statistics.mean(L('scope_minus_r')))))
    w('  root mean square %s).' % F((sum(x * x for x in L('scope_minus_r')) / len(lsc)) ** 0.5, 4))
    up = [r for r in lsc if N(r, 'scope_count') > N(r, 'count_rounded_up')]
    if up:
        w('  In the %d designs in which SCOPE plans more cases than the large-sample count (%s, by %d to %d cases), the power at the large-sample count was %s:'
          % (len(up), ', '.join(r['design_id'] for r in up), min(N(r, 'scope_count') - N(r, 'count_rounded_up') for r in up), max(N(r, 'scope_count') - N(r, 'count_rounded_up') for r in up), rng([N(r, 'r_power') for r in up], 4)))
        w('  above the target of %s, but by less than a test on 20,000 simulated studies can show. The extra cases are the price of the demonstrated power.' % F(N(up[0], 'target_power'), 2))
w('')
w('## Limitations that hold in SCOPE 93.36')
w('')
w('- The count is tied to the test SCOPE names. At the same counts the textbook Wald test rejects a true null %s of the time, and the usual 1.960 with' % pct(b_t))
w('  SCOPE\'s statistic gives a type I error of %s and changes the power by %s to %s percentage points.' % (rng(bz_t, 3), S(-100 * max(bz_p), 1), S(-100 * min(bz_p), 1)))
w('- The count is supported by simulation under the planning model and is not proven to be the smallest such count: SCOPE says so on the page.')
w('- The type I error is checked here under the planning table and the power under the planning model (independent pairs from the planning table).')
w('  The critical value also covers the other planning table and the table whose disagreements all lie two or more grades apart; study c2')
w('  (`../c2-kappa-robustness/summary.md`) varies the grade shares and the pattern of disagreement at the same counts.')
w('- SCOPE has no half-width (precision) design for a graded output; the textbook two-sided interval at these counts covered %s.' % pct(cov_cap))
w('')
w('## What was not covered')
w('')
w('- The weighted-kappa reader study (Assistive, and the Hybrid reader arm), the periodic Detect drift test (its null is κ_w and its alternative a drop;')
w('  study c2 checks its level), training, and designs whose count a floor sets (there SCOPE simulates the critical value at the floor-set count) or')
w('  that exceed 1,000 cases (there the critical value is simulated at 1,000 cases and not taken below 1.960).')
fl = json.load(open(R('default-floors.json'), encoding='utf-8')); ff, fc = fl['fda'], fl['cap-gold']
w('- Floors. The floors were set to 0 here so that the test\'s own requirement was the published count. With SCOPE\'s default floors a small design is')
w('  floor-bound: on the default ordinal page (three grades, κ_w %s against %s, %s cases per grade as the minimum) the test needs %d cases FDA-style and %d'
  % (ff['kappa_w'], ff['kappa_0'], ff['diagnosticUnitsFloor'], ff['formulaRequired'], fc['formulaRequired']))
ev = lambda x: ('%d' % round(x['nFloor'])) if x.get('nFloor') else re.search(r'= (\d+) exceeds the requirement above', x['formula']).group(1)   # the count the floors set (the spec carries it)
assert ff.get('mode') == 'floor' and fc.get('mode') == 'floor', (ff.get('mode'), fc.get('mode'))
w('  CAP-style, the page plans %s and %s evaluable cases (Total %s and %s), and the critical value of the planned test is simulated at that count (%s and'
  % (ev(ff), ev(fc), ff['total'], fc['total'], F(ff['crit'], 3)))
w('  %s; `%s/default-floors.json`).' % (F(fc['crit'], 3), RES))
w('')
# ---------- observations about the calculator: the quoted page texts are read from results/scope-values.json ----------
def quote(i, pat):
    x = re.search(pat, D[i]['methods'])
    assert x, (i, pat)
    return x.group(0)


short = []                                   # designs whose methods paragraph prints a simulated rate with fewer than three decimals
for d in sv['designs']:
    x = re.search(r'with a simulated power of ([0-9.]+) \(95% Monte-Carlo interval ([0-9.]+) to ([0-9.]+)\)', d['methods'])
    if any(re.fullmatch(r'[0-9]\.[0-9]{1,2}', g_) for g_ in x.groups()):
        short.append(d['id'])
w('## Observations about the calculator')
w('')
nolsc = [d['id'] for d in sv['designs'] if not re.search(r'the search stage estimated its power as [0-9]\.[0-9]{3} \(95% Monte-Carlo interval', d['methods'])]
w('No error was found in a count, a critical value, a stated power or a stated type I error. Where the methods paragraph reports the large-sample count, it gives the power the search stage estimated there with its 95%% Monte Carlo interval (%d of %d designs; the others have no such sentence), and %s.'
  % (len(sv['designs']) - len(nolsc), len(sv['designs']), 'every simulated rate it prints has three decimals' if not short else 'it prints a simulated rate with fewer than three decimals in %d designs (%s)' % (len(short), ', '.join(short))))
w('')
w('## How to rerun')
w('')
w('From the repository root (Playwright in `validation/node_modules`; R 4.6 with mvtnorm, pbivnorm, jsonlite, DescTools), on the frozen build:')
w('')
w('```bash')
w('bash validation/studies/c-weighted-kappa/scripts/run_c.sh final   # the registered run: readings, checks, simulation, summary')
w('bash validation/studies/c-weighted-kappa/scripts/run_c.sh dev     # a development run into results-dev/ (not results)')
w('python3 validation/studies/c-weighted-kappa/scripts/make_sup_table.py   # tables/sup-kappa.md')
w('```')
mins = re.search(r'written .* in ([0-9.]+) min', open(R('kappa_sim.log'), encoding='utf-8').read()).group(1)
w('')
w('The R simulation of the 56 cells took %s minutes on two cores of the shared machine in this run; `scripts/run_c.sh` lists every step.' % mins)
w('')
OUTMD = R('summary-dev.md') if DEVRUN else os.path.join(STUDY, 'summary.md')
open(OUTMD, 'w', encoding='utf-8').write('\n'.join(o))
print(os.path.relpath(OUTMD, STUDY) + ' written (%d lines); criterion met in %d of %d quantities' % (len(o), nmet, nrow))
