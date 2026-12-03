#!/usr/bin/env python3
"""Validation study (k): writes ../summary.md. Every number is read from results/k-headline.json, results/k-cells.csv,
results/k-joint-cells.csv and results/k-more-parts-first.csv (written by k_summary.R); the prose is fixed here.
   python3 validation/studies/k-clustered-units/scripts/make_summary_md.py
"""
import csv, json, os
HERE = os.path.dirname(os.path.abspath(__file__))
R = lambda *p: os.path.join(HERE, '..', 'results', *p)
H = json.load(open(R('k-headline.json'), encoding='utf-8'))
cells = list(csv.DictReader(open(R('k-cells.csv'), encoding='utf-8')))
joint = list(csv.DictReader(open(R('k-joint-cells.csv'), encoding='utf-8')))
more = list(csv.DictReader(open(R('k-more-parts-first.csv'), encoding='utf-8'))) if os.path.exists(R('k-more-parts-first.csv')) else []


def r3(v):
    return '%.3f to %.3f' % (v[0] + 1e-9, v[1] + 1e-9)


def r2(v):
    return '%.2f to %.2f' % (v[0] + 1e-9, v[1] + 1e-9)


def pc(v):
    return '%.1f%% to %.1f%%' % (100 * v[0], 100 * v[1])


def F(x):
    return float(x) + 1e-9   # rates are multiples of 1/n_sim; exact halves round up, as in k_summary.R


def nr0(a, b):
    """a range of whole numbers, written once when both ends round to the same number"""
    return '%.0f' % a if '%.0f' % a == '%.0f' % b else '%.0f to %.0f' % (a, b)


def sel(rows, **kw):
    return [r for r in rows if all(str(r[k]) == str(v) for k, v in kw.items())]


def rng(rows, col):
    v = [F(r[col]) for r in rows]
    return [min(v), max(v)]


def yes(rows):
    return sum(1 for r in rows if r['supports_plan'] == 'TRUE')


P1, C, J, M, CK = H['part1'], H['criterion'], H['joint'], H['mcse'], H['check']
u1 = list(csv.DictReader(open(os.path.join(HERE, '..', '..', '..', 'results', 'v9332-units-within-parts.csv'), encoding='utf-8')))


def andl(v):
    v = [str(x) for x in list(v)]
    return v[0] if len(v) == 1 else ', '.join(v[:-1]) + ' and ' + v[-1]
bm, EX, XB = C['by_mechanism'], H['extension_m125_exact'], H['extension_both_bounds_primary']
prim = [r for r in cells if r['claim'] == 'primary']
pe, ps = sel(prim, plan='exact'), sel(prim, plan='score')
inside = lambda rows: [r for r in rows if r['mechanism'] in ('1', '2', '4', '5')]
m3 = lambda rows: [r for r in rows if r['mechanism'] in ('3a', '3b')]
ja = [r for r in joint if r['scenario'] == 'as planned']
jx = [r for r in joint if r['scenario'] != 'as planned']
jpos = [r for r in ja if float(r['rho_u']) > 0]
j0 = [r for r in ja if float(r['rho_u']) == 0]
b = H['builds']
PL = H['plans_simulated_equal_plans_read']; assert PL['all_equal'] is True and PL['read_on'] == '93.360'
# v93.36 (#566): the sixth build sizes the Wilson score rule from its large-sample count where the clustered check does not run (variable
# yields, CV 0.5 entered). Whether this run's plans were made so (the applied design effect above the formula's) and whether the score plans of
# mechanism 2 met the criterion are read from the results; the registration sentence names the round of this run.
import glob as _g566, re as _re566
SV566 = json.load(open(R('scope-values.json'), encoding='utf-8'))
LS566 = [r for r in SV566.get('rows', []) if r.get('claim') == 'primary' and r.get('cv_u') == 0.5 and r.get('rule') == 'score' and r.get('D', 0) > r.get('Dmodel', 0) * (1 + 1e-9)]
LSN566 = (int(LS566[0]['n0']), int(round(LS566[0]['n0'] * LS566[0]['D'] / LS566[0]['Dmodel']))) if LS566 else None
M2MISS566 = [r for r in csv.DictReader(open(R('summary.csv'), encoding='utf-8')) if '-m2-' in r['design_id'] and r['design_id'].endswith('-score-Dknown') and r['quantity'] == 'power' and r['criterion_met'].strip().upper() == 'FALSE']
_proto566 = open(os.path.join(HERE, '..', 'protocol.md'), encoding='utf-8').read()
_dev566 = _re566.findall(r'^## Deviation of (\d{4}-\d{2}-\d{2})', _proto566, _re566.M)
_later566 = []
for _p566 in sorted(_g566.glob(os.path.join(HERE, '..', '..', '..', 'logs', 'preregistration-93.36-*.md'))):
    _t566 = open(_p566, encoding='utf-8').read(); _m566 = _re566.search(r'tagged \(`([^`]+)`\)', _t566)
    if '`validation/k-clustered-units/protocol.md`' in _t566 and _m566: _later566.append((_m566.group(1), 'logs/' + os.path.basename(_p566)))
REG566 = ('registered, committed and tagged on 2026-12-01 before the final run of the fifth build, `logs/preregistration-93.36.md`'
          + (('; with %s of %s registered with the studies of the sixth build (%s) before this run' % ('a deviation' if len(_dev566) == 1 else 'deviations', ' and '.join(_dev566), '; '.join('`%s`, `%s`' % x for x in _later566))) if (_dev566 and _later566) else '')
          + '; run record `results/run-record.json`' + ('; the record of the run on the fifth build is kept as `results/run-record-final.json`' if os.path.exists(R('run-record-final.json')) else ''))
_ls566 = (lambda: '%d independent units in place of %d, times the design effect' % (LSN566[1], LSN566[0])) if LSN566 else None
o = []
o += ['# Validation study (k): claims on units inside a part', '',
      'SCOPE 93.36 (runtime 93.360, tag v93.360). Values and methods text were read from the readable build `%s` (SHA-256 `%s`) and from the minified build `%s` (SHA-256 `%s`), the files of the release (`freeze/manifest-v93.360.tsv`), with identical results. '
      'Every simulation and exact computation of the study was run in full on this build, with the seeds and numbers of simulated studies of the protocol, at the plans read from it: every plan at which a cell was simulated (%d cells of part 3, %d cells of part 2, %d rows of exact values of the planned tests, %d starting plans of the exploratory grid) equals the plan read (`results/k-headline.json`, `plans_simulated_equal_plans_read`). '
      'Protocol: `protocol.md` (ADEMP; dated 2026-11-22, written before the simulations, with amendments of 2026-11-24 for the check of the plan and of 2026-11-25, 2026-11-26 and 2026-11-27 for the build the values are read on; %s). Supplementary tables: `tables/sup-units-exact.md`, `tables/sup-units-joint.md` and `tables/sup-units-estimated.md`; every table of the study: `results/k-tables.md`.'
      % (b[0]['file'], b[0]['sha256'], b[1]['file'], b[1]['sha256'], PL['main_cells'], PL['joint_cells'], PL['exact_rows'], PL['more_parts_bases'], REG566), '']
o += ['## Outcome against the prespecified criterion', '',
      'The criterion is applied to the test SCOPE plans, which takes the within-part correlation ρ_u as known: the exact clustered test for the exact rule, the clustered score test for the score rule (type I error at most 0.025 + 3 Monte Carlo SE + 0.005 and power at least 0.80 − 3 Monte Carlo SE − 0.02).', '',
      '- **Part 1 (one claim, one class per part; exact values).** At the parts SCOPE plans the exact clustered test had a type I error of %s and a power of %s; all %d rows met the criterion (type I error at most 0.025, power at least 0.78). The plan is never below the exact requirement and within %d parts of it; the design effect alone would plan one part fewer at ρ_u = 0.02 (power %.3f), which SCOPE\'s check of the plan adds.'
      % ('%.4f to %.4f' % (min(float(r['size_at_scope_plan']) for r in u1), max(float(r['size_at_scope_plan']) for r in u1)), r3([min(P1['power_at_scope_plan']), max(P1['power_at_scope_plan'])]), P1['rows'], P1['max_abs_gap_parts'], min(P1['power_at_design_effect'])),
      '- **Part 2 (two classes planned together, classes mixed within parts).** %d of the %d endpoints planned with the true class clustering met the criterion: %d of %d under the exact rule and %d of %d under the score rule.'
      % (yes(ja), len(ja), yes(sel(ja, plan='exact')), len(sel(ja, plan='exact')), yes(sel(ja, plan='score')), len(sel(ja, plan='score'))),
      '- **Part 3 (five mechanisms).** Primary claim: %d of the %d cells inside SCOPE\'s stated model (mechanisms 1, 2, 4 and 5) met the criterion, %d of %d under the exact rule and %d of %d under the score rule; %d of the %d cells with informative yields, which SCOPE does not model, met it. Secondary claim: %d of %d.'
      % (yes(inside(prim)), len(inside(prim)), yes(inside(pe)), len(inside(pe)), yes(inside(ps)), len(inside(ps)), yes(m3(prim)), len(m3(prim)), C['secondary_supports'], C['secondary_cells']),
      '- **The extension (ρ_u estimated; outside what SCOPE plans).** Of the %d primary cells, both bounds were met by the cluster-robust Wald test in %d, by the same test on the logit scale in %d, by the exact clustered test with ρ̂ in %d and by the clustered score test with ρ̂ in %d.'
      % (XB['At']['cells'], XB['At']['both'], XB['Alogit']['both'], XB['B']['both'], XB['D']['both']), '']
BM = H['by_mechanism_exact']
sc = lambda mech: [r for r in ps if r['mechanism'] in mech]
exm = lambda mech: [r for r in pe if r['mechanism'] in mech]
u = list(csv.DictReader(open(os.path.join(HERE, '..', '..', '..', 'results', 'v9332-units-within-parts.csv'), encoding='utf-8')))
nv = P1['naive']
o += ['## What was done', '',
      '- **Claim.** Sensitivity per unit above 0.90 when it is truly 0.95 (secondary: above 0.75 when 0.85); one-sided α 0.025; power 0.80; 25 units per part. In part 2 the same claim is also made for specificity and both are planned together.',
      '- **Plans.** n₀ is 217 (score rule) or 231 (exact rule) independent units per class, times the design effect of the endpoint, in whole parts of 25 units (`results/scope-values.csv`).',
      '- **Part 1.** One claim with 25 eligible units of one class in every part and ρ_u known (in SCOPE: Class clustering within parts = 1). Exact enumeration by SCOPE and by independent R code, and 100,000 simulated studies per row, at ρ_u = 0, 0.02, 0.10, 0.40 and 1.',
      '- **Part 2.** Two equal classes mixed within parts; class counts per part beta-binomial with class clustering ρ_mix = 0.25 (SCOPE\'s default) or 0; ρ_u = 0, 0.02, 0.10 and 0.40; both rules; the planned test of each endpoint with ρ_u known; %s studies per cell and hypothesis. Eight further cells enter a class clustering that is too low.' % format(H['n_sim_joint'], ','),
      '- **Part 3.** Five mechanisms, each at ρ_u = 0.02, 0.10 and 0.40 and for both rules: (1) the planning model; (2) variable yields (CV 0.5, entered in SCOPE); (3) informative yields (3a larger parts less accurate, 3b more accurate; error odds × 1.65 or 0.61 per SD of part size); (4) both classes in every part (class clustering 0.20, entered in SCOPE); (5) logit-normal clustering with the same correlation. '
      '%s studies per cell and hypothesis; 36 primary cells and 12 secondary cells (mechanisms 1 and 2). Each study is analyzed with the planned test (ρ_u known) and, as an extension, with four analyses that estimate ρ_u.' % format(H['n_sim_main'], ','),
      '- **Check of the simulation.** For mechanism 1 the simulated type I error and power of the two planned tests equaled their exact values within %.1f Monte Carlo SE in all %d comparisons.' % (CK['max_abs_z'] + 0.049, CK['comparisons']), '']
o += ['## Results', '', '### Part 1: one claim, one class per part, correlation known', '',
      '| ρ_u | Parts SCOPE plans | Exact power at those parts | Parts needed by the exact clustered test | Exact type I error | Exact power | Simulated type I error | Simulated power |', '|---:|---:|---:|---:|---:|---:|---:|---:|']
for r in u:
    o.append('| %s | %s | %.3f | %s | %.4f | %.3f | %.4f | %.3f |' % (('%g' % float(r['rho'])), r['parts_scope_plan'], F(r['power_at_scope_plan']), r['parts_exact'], F(r['size_exact']), F(r['power_exact']), F(r['size_sim']), F(r['power_sim'])))
o += ['', '- SCOPE\'s exact clustered test and the independent R code gave the same part counts and thresholds, and the same type I error and power to nine decimal places.',
      '- Every simulated value lies within %.1f Monte Carlo SE of its exact value.' % (int(P1['max_abs_z'] * 10 + 0.999) / 10.0),
      '- Treating the 25 units of a part as independent would plan %d parts; at ρ_u = %.2f that test has a type I error of %.3f and a power of %.3f.' % (nv['parts'], nv['rho'], nv['size'], nv['power']),
      '- The page plans sensitivity and specificity together: with Class clustering within parts = 1 its Parts card shows %s parts for the five rows (both classes).' % andl(P1['page_parts_two_classes']), '']
ja_e, ja_s = [r for r in jpos if r['plan'] == 'exact'], [r for r in jpos if r['plan'] == 'score']
dr = [F(r[c]) for r in jpos for c in ('D_ratio_null', 'D_ratio_alt')]
o += ['### Part 2: sensitivity and specificity planned together, classes mixed within parts, correlation known', '',
      '| Rule | ρ_mix | ρ_u | Parts | D_e | Empirical / model design effect (Se / Sp) | Type I error (Se / Sp) | Power (Se / Sp) | Supports the plan (Se / Sp) |', '|---|---:|---:|---:|---:|---:|---:|---:|---|']
for plan in ('exact', 'score'):
    for mix in ('0.25', '0'):
        for rho in ('0', '0.02', '0.1', '0.4'):
            a_ = [r for r in ja if r['plan'] == plan and float(r['rho_mix_planned']) == float(mix) and float(r['rho_u']) == float(rho)]
            se = [r for r in a_ if r['endpoint'] == 'Se'][0]; sp = [r for r in a_ if r['endpoint'] == 'Sp'][0]
            o.append('| %s | %.2f | %.2f | %s | %.2f | %.2f / %.2f | %.3f / %.3f | %.3f / %.3f | %s / %s |' % (plan, F(mix), F(rho), se['parts'], F(se['D_model']), F(se['D_ratio_alt']), F(sp['D_ratio_alt']), F(se['planned_type1']), F(sp['planned_type1']),
                     F(se['planned_power']), F(sp['planned_power']), 'yes' if se['supports_plan'] == 'TRUE' else 'no', 'yes' if sp['supports_plan'] == 'TRUE' else 'no'))
o += ['', '- **Design effect.** With ρ_u above 0 the empirical design effect was %s times D_e (mean %.3f; %d endpoint values under the null and the alternative), inside the 10%% band fixed in advance.' % (r2([min(dr), max(dr)]), sum(dr) / len(dr), len(dr)),
      '- **Exact rule, ρ_u above 0.** Type I error %s, power %s; %d of %d endpoints met the criterion.' % (r3(rng(ja_e, 'planned_type1')), r3(rng(ja_e, 'planned_power')), yes(ja_e), len(ja_e)),
      '- **Score rule, ρ_u above 0.** Type I error %s, power %s; %d of %d endpoints met the criterion.' % (r3(rng(ja_s, 'planned_type1')), r3(rng(ja_s, 'planned_power')), yes(ja_s), len(ja_s)),
      '- **ρ_u = 0 (independent units, D = 1).** The units of a class are a random count (SD %.0f to %.0f units around a mean of %s), and SCOPE applies the rule at the expected count. Power %s (exact rule %s; score rule %s); %d of %d endpoints met the criterion.'
      % (min(F(r['sd_units_power']) for r in j0), max(F(r['sd_units_power']) for r in j0), nr0(min(F(r['mean_units_power']) for r in j0), max(F(r['mean_units_power']) for r in j0)), r3(rng(j0, 'planned_power')),
         r3(rng(sel(j0, plan='exact'), 'planned_power')), r3(rng(sel(j0, plan='score'), 'planned_power')), yes(j0), len(j0)),
      '- **Both endpoints together.** The probability that both tests reject under the alternative was %s at ρ_u above 0; SCOPE states the power per endpoint.' % r3(rng(jpos, 'power_both_endpoints'))]
lo0 = [r for r in jx if float(r['rho_mix_planned']) == 0]; lo25 = [r for r in jx if float(r['rho_mix_planned']) == 0.25]
o += ['- **Class clustering entered too low (outside the criterion).** Planned at 0 when the truth is 0.25: empirical design effect %s times the planned one, power %s. Planned at the default 0.25 when the truth is 0.50: %s times, power %s.'
      % (r2(rng(lo0, 'D_ratio_alt')), r3(rng(lo0, 'planned_power')), r2(rng(lo25, 'D_ratio_alt')), r3(rng(lo25, 'planned_power'))), '']
o += ['### Part 3: the planned test (ρ_u known) under the five mechanisms, primary claim', '',
      '| Mechanism | Exact rule: type I error | Exact rule: power | Cells meeting the criterion | Score rule: type I error | Score rule: power | Cells meeting the criterion |', '|---|---:|---:|---:|---:|---:|---:|']
lab = {'1': '1. Planning model', '2': '2. Variable yields (CV 0.5 entered)', '3a': '3a. Informative yields, larger parts less accurate', '3b': '3b. Informative yields, larger parts more accurate', '4': '4. Both classes in every part (ρ_mix 0.20 entered)', '5': '5. Logit-normal clustering'}
for m in ('1', '2', '3a', '3b', '4', '5'):
    e_, s_ = exm([m]), sc([m])
    o.append('| %s | %s | %s | %d of %d | %s | %s | %d of %d |' % (lab[m], r3(rng(e_, 'planned_type1')), r3(rng(e_, 'planned_power')), yes(e_), len(e_), r3(rng(s_, 'planned_type1')), r3(rng(s_, 'planned_power')), yes(s_), len(s_)))
sec = [r for r in cells if r['claim'] == 'secondary']
o += ['', '- Ranges are over ρ_u = 0.02, 0.10 and 0.40. The Monte Carlo SE is at most %.4f for a type I error and %.4f for a power.' % (M['type1_max'], M['power_max']),
      '- Secondary claim (0.85 against 0.75; mechanisms 1 and 2): exact rule type I error %s and power %s; score rule %s and %s; %d of %d cells met the criterion.'
      % (r3(rng(sel(sec, plan='exact'), 'planned_type1')), r3(rng(sel(sec, plan='exact'), 'planned_power')), r3(rng(sel(sec, plan='score'), 'planned_type1')), r3(rng(sel(sec, plan='score'), 'planned_power')), yes(sec), len(sec)), '']
m125 = exm(['1', '2', '5'])
o += ['### Part 3, the extension: the correlation estimated from the study (exact-rule plan, primary claim)', '',
      '| Analysis, ρ_u estimated | Mechanisms 1, 2 and 5: type I error | power | 3a: type I error | power | 3b: type I error | power | 4: type I error | power |', '|---|---:|---:|---:|---:|---:|---:|---:|---:|']
for a_, nm in (('At', 'Cluster-robust Wald test, t critical value'), ('Alogit', 'Cluster-robust Wald test, logit scale'), ('B', 'Exact beta-binomial test with ρ̂'), ('D', 'Clustered score test with ρ̂')):
    o.append('| %s | %s | %s | %s | %s | %s | %s | %s | %s |' % (nm, r3(rng(m125, a_ + '_type1')), r3(rng(m125, a_ + '_power')), r3(rng(exm(['3a']), a_ + '_type1')), r3(rng(exm(['3a']), a_ + '_power')),
             r3(rng(exm(['3b']), a_ + '_type1')), r3(rng(exm(['3b']), a_ + '_power')), r3(rng(exm(['4']), a_ + '_type1')), r3(rng(exm(['4']), a_ + '_power'))))
o += ['| Parts ignored (negative control) | %s | not relevant | %s | | %s | | %s | |' % (r3(rng(m125, 'C_type1')), r3(rng(exm(['3a']), 'C_type1')), r3(rng(exm(['3b']), 'C_type1')), r3(rng(exm(['4']), 'C_type1'))), '']
BR = C['by_rule']
jext = J['extension_rho_u_above_0']
SW = H['sawtooth']
jr0 = J['by_rule']
o += ['- Ranges are over ρ_u = 0.02, 0.10 and 0.40 at the parts of the exact-rule plan. The score-rule plans, the secondary claim and the test with a normal critical value are in `results/k-tables.md`.',
      '- **Part 2 designs (two classes together, ρ_u above 0) analyzed the same way:** cluster-robust Wald test type I error %s and power %s; logit scale %s and %s; exact beta-binomial test with ρ̂ %s and %s; clustered score test with ρ̂ %s and %s.'
      % (r3(jext['At']['type1']), r3(jext['At']['power']), r3(jext['Alogit']['type1']), r3(jext['Alogit']['power']), r3(jext['B']['type1']), r3(jext['B']['power']), r3(jext['D']['type1']), r3(jext['D']['power'])), '']
if more:
    MP = H['more_parts']
    o += ['### Exploratory: more parts than planned (mechanisms 1 and 2, exact-rule plan; not part of the criterion)', '',
          'The first part count on the grid (the plan × 1.00, 1.15, 1.30, 1.50, 1.75, 2.00) at which each analysis reached a power of 0.80, with its type I error there. These are values for the stated scenarios only.', '',
          '| Mechanism | ρ_u | Parts planned | Robust Wald, logit scale: parts (power; type I error) | Exact beta-binomial with ρ̂: parts (power; type I error) | Clustered score test with ρ̂: parts (power; type I error) |', '|---|---:|---:|---|---|---|']
    for mm in ('1', '2'):
        for rr in ('0.02', '0.1', '0.4'):
            def c_(an):
                x = [r for r in more if r['mechanism'] == mm and float(r['rho_u']) == float(rr) and r['analysis'] == an][0]
                return 'not reached' if x['parts'] in ('', 'NA') else '%s (%.3f; %.3f)' % (x['parts'], F(x['power']), F(x['type1_there']))
            sp_ = [r for r in more if r['mechanism'] == mm and float(r['rho_u']) == float(rr)][0]['scope_parts']
            o.append('| %s | %.2f | %s | %s | %s | %s |' % (lab[mm], F(rr), sp_, c_('Alogit'), c_('B'), c_('D')))
    o += ['', '- The cluster-robust Wald test on the proportion scale kept a type I error of %s at every larger part count (%s at twice the planned parts): more parts do not remove its excess.' % (r3(MP['At_type1_at_larger']), r3(MP['At_type1_at_twice'])),
          '- Full table: `results/k-tables.md`; data: `results/k-more-parts.csv`.', '']
e_in, s_in = BR['exact'], BR['score']
o += ['## Findings (for the Results)', '',
      '1. **One claim, correlation known.** SCOPE\'s plan was never below the parts the exact clustered test needs and within %d parts of them; at ρ_u = 0.02 the design effect alone gave one part fewer (power %.3f), and SCOPE\'s check of the plan adds it. Simulation reproduced the exact values within %.1f Monte Carlo SE.' % (P1['max_abs_gap_parts'], min(P1['power_at_design_effect']), int(P1['max_abs_z'] * 10 + 0.999) / 10.0),
      '2. **Exact rule, correlation known.** In the %d primary cells inside SCOPE\'s model (the planning model, variable yields entered, both classes in every part with the class clustering entered, another clustering model) the planned exact clustered test had a type I error of %s and a power of %s; all %d met the criterion.'
      % (e_in['inside_cells'], r3(e_in['inside_type1']), r3(e_in['inside_power']), e_in['inside_supports']),
      '3. **Score rule, correlation known.** In the same %d cells the planned clustered score test had a type I error of %s and a power of %s; %d met the criterion. %s The count for independent units is a peak of the saw-toothed power curve of the rule: the score rule has %.3f at %d units (attained type I error %.4f) but %.3f at one unit fewer and a mean of %.3f within 12 units on either side (`results/k-sawtooth.csv`). For clustered units the design effect, which scales the variance, does not by itself restore the power; the check of the plan adds the parts that do%s.'
      % (s_in['inside_cells'], r3(s_in['inside_type1']), r3(s_in['inside_power']), s_in['inside_supports'],
         (('With variable yields (CV 0.5 entered) the clustered check does not run, and SCOPE sizes the score rule from its large-sample count (%s); the power was then %s (exact rule %s).' if not M2MISS566 else 'The cells that did not are those with variable yields (CV 0.5 entered), where the clustered check does not run and SCOPE sizes the score rule from its large-sample count (%s); the power was then %s (exact rule %s).') % (_ls566(), r3(rng(sc(['2']), 'planned_power')), r3(rng(exm(['2']), 'planned_power')))) if LS566
         else ('The cells that did not are those with variable yields (CV 0.5 entered): SCOPE checks a unit plan against the planned clustered test only when every part holds the same number of units, and with variable yields it keeps the design-effect plan and says so; the power was then %s (exact rule %s).' % (r3(rng(sc(['2']), 'planned_power')), r3(rng(exm(['2']), 'planned_power')))),
         SW['score']['power_at_planned'], SW['score']['planned_n'], SW['score']['size_at_planned'], SW['score']['power_one_below'], SW['score']['power_mean_within_12'],
         (', and where that check does not run the large-sample count of the score rule does' if (LS566 and not M2MISS566) else (', and where that check does not run SCOPE sizes the score rule from its large-sample count' if LS566 else ''))),
      '4. **Each endpoint\'s design effect.** With both classes in every part the variance of each estimate was %s times the value implied by D_e (ρ_u above 0), so the formula holds for the default class clustering and for classes mixed at random.' % r2([min(dr), max(dr)]),
      '5. **A random class count.** With classes mixed within parts the units of a class cannot be fixed, and SCOPE applies the rule at the expected count. At ρ_u = 0, where nothing else is approximated, the power was %s under the exact rule and %s under the score rule; the exact rule has %.3f at its planned %d units, %.3f at one unit fewer and a mean of %.3f within 12 units on either side.'
      % (r3(jr0['exact']['zero_power']), r3(jr0['score']['zero_power']), SW['exact']['power_at_planned'], SW['exact']['planned_n'], SW['exact']['power_one_below'], SW['exact']['power_mean_within_12']),
      '6. **Class clustering entered too low.** The power fell to %s when the true class clustering was 0.25 points above the entered value.' % r3(rng(jx, 'planned_power')),
      '7. **Informative yields** (not modeled by SCOPE). When larger parts were less accurate the planned test rejected a true null in %s of studies (exact rule) and %s (score rule).'
      % (pc(rng(exm(['3a']), 'planned_type1')), pc(rng(sc(['3a']), 'planned_type1'))),
      '8. **The correlation estimated (extension).** At the parts of the exact-rule plan, in mechanisms 1, 2 and 5, the cluster-robust Wald test reached a power of %s but rejected a true null in %s of studies; on the logit scale it kept %s with a power of %s; the exact beta-binomial test with ρ̂ had %s and %s. No analysis met both bounds in more than %d of the 36 primary cells.'
      % (r2(rng(m125, 'At_power')), pc(rng(m125, 'At_type1')), pc(rng(m125, 'Alogit_type1')), r2(rng(m125, 'Alogit_power')), pc(rng(m125, 'B_type1')), r2(rng(m125, 'B_power')), max(v['both'] for v in H['extension_both_bounds_primary'].values())), '']
jr = J['by_rule']
n0x = {d_['test']: d_ for d_ in J['independent_fixed_count']}
xs = H['exact_planned_tests']['score_rule']; xs = [r for r in xs if r['claim'] == 'primary']
# v93.36 (#566, follow-up): the designs whose plan was the design effect alone, measured outside this protocol (followup-566/: an imperfect
# reference, balanced accuracy, MCC, F1, the drift test of a Hybrid periodic check with Q = 0); the bullet is written when its two records exist
def _fu566():
    F = os.path.join(HERE, '..', 'followup-566'); pa, pb = os.path.join(F, 'power-after.csv'), os.path.join(F, 'power-before.csv')
    if not (os.path.exists(pa) and os.path.exists(pb)):
        return []
    A = list(csv.DictReader(open(pa, encoding='utf-8'))); B = list(csv.DictReader(open(pb, encoding='utf-8')))
    sel = lambda R, k: [r for r in R if r['cell'].startswith(k + '-')]
    rg = lambda R, k: '%.3f to %.3f' % (min(float(r['power']) for r in sel(R, k)), max(float(r['power']) for r in sel(R, k)))
    low = lambda R, ks: sum(1 for k in ks for r in sel(R, k) if r['short_beyond_mc'].strip().upper() == 'TRUE')
    cnt = lambda R, ks: sum(len(sel(R, k)) for k in ks)
    ch = ['aut-drift', 'hybq0-drift', 'mcc', 'f1']
    return [('- **Designs whose plan was the design effect alone or a large-sample count (exploratory, outside this protocol; `followup-566/`).** The planned analysis on the '
             'clustered units (each count at its effective size, ρ_u known) was simulated at the parts SCOPE plans, for ρ_u = 0.02, 0.10 and 0.40 and '
             'CV_u 0 and 0.5 (200,000 studies per cell for the drift tests, 100,000 for MCC and F1, 20,000 otherwise; below the target means more than three '
             'Monte Carlo standard errors under 0.80). Unchanged: an imperfect reference (the corrected sensitivity) %s, balanced accuracy %s. Before '
             'the follow-up of #566 the drift test of a periodic check had %s (Autonomous) and %s (Hybrid with Q = 0), MCC %s and F1 at the share of '
             'the observed table %s, below the target in %d of %d cells; after it (the AI-only arm checked as the Autonomous design is; with a varying '
             'number of units per part the plan also held to the exact clustered check at equal yields with the same design effect; MCC and F1 at '
             'their large-sample count and, with a varying number of units per part, at the planned share) %s, %s, %s and %s, below the target in '
             '%d of %d cells.'
             % (rg(A, 'imp'), rg(A, 'ba'), rg(B, 'aut-drift'), rg(B, 'hybq0-drift'), rg(B, 'mcc'), rg(B, 'f1'), low(B, ch), cnt(B, ch),
                rg(A, 'aut-drift'), rg(A, 'hybq0-drift'), rg(A, 'mcc'), rg(A, 'f1'), low(A, ch), cnt(A, ch)))]
FU566 = _fu566()
o += ['## Limitations of the plan, with their measured size', '',
      '- **Score rule and clustered units.** For independent units the score rule\'s %d units have an attained null rejection probability of %.4f and a power of %.3f. With one class per part and ρ_u known, the clustered score test at the parts SCOPE plans has an exact type I error of %s and an exact power of %s (ρ_u = 0.02, 0.10 and 0.40).'
      % (n0x['score']['n'], n0x['score']['size'], n0x['score']['power'], andl('%.4f' % (r['score_size'] + 1e-9) for r in xs), andl('%.3f' % (r['score_power'] + 1e-9) for r in xs)),
      ('- **Variable yields.** SCOPE checks a unit plan against the planned clustered test only when every part holds the same number of units. With variable yields (CV 0.5 entered) it sizes the score rule from its large-sample count (%s) and the exact rule by the design effect alone, and says so; the power was then %s under the score rule and %s under the exact rule.' % (_ls566(), r3(rng(sc(['2']), 'planned_power')), r3(rng(exm(['2']), 'planned_power')))) if LS566
      else ('- **Variable yields.** SCOPE checks a unit plan against the planned clustered test only when every part holds the same number of units. With variable yields (CV 0.5 entered) it keeps the design-effect plan and says so; the power was then %s under the score rule and %s under the exact rule.' % (r3(rng(sc(['2']), 'planned_power')), r3(rng(exm(['2']), 'planned_power')))),
      *FU566,
      '- **A random class count.** With classes mixed within parts the rule is applied at the expected number of units of a class. At ρ_u = 0 the power was %s under the exact rule (%.3f at a fixed %d units) and %s under the score rule (%.3f at a fixed %d).'
      % (r3(jr['exact']['zero_power']), n0x['exact']['power'], n0x['exact']['n'], r3(jr['score']['zero_power']), n0x['score']['power'], n0x['score']['n']),
      '- **Power for both endpoints.** SCOPE states the power per endpoint. The probability that sensitivity and specificity both succeed was %s in part 2 (ρ_u above 0).' % r3(rng(jpos, 'power_both_endpoints')),
      '- **Class clustering is an input.** The default of 0.25 is illustrative. A value 0.25 below the truth left the plan with a power of %s.' % r3(rng(jx, 'planned_power')),
      '- **Informative yields are not modeled.** When larger parts were less accurate, the planned test had a type I error of %s (exact rule) and every analysis that estimates the correlation exceeded 0.025 as well.' % r3(rng(exm(['3a']), 'planned_type1')),
      '- **The correlation is taken as known.** A study that estimates it faces the results of the extension above.',
      '- **Scope of the study.** Two equal classes, 25 units per part, sensitivity and specificity near 0.95 or 0.85, enriched sampling. Three or more classes, unequal class shares and natural sampling are covered by the calculator\'s own validation record (below), not by this study.', '']
o += ['## What the paper may and may not claim', '',
      '- **May claim.** With the within-part correlation known, the planned parts gave the planned clustered test a type I error of at most 0.025 (within Monte Carlo error) and a power of %s under the exact rule and %s under the score rule in every scenario inside SCOPE\'s model in which SCOPE checks the plan (every part holds the same number of units), for one class per part and for both classes in every part. The class-specific design effect reproduced the simulated variance within %s.'
      % (r3([min(e_in['inside_power'][0], jr['exact']['above0_power'][0]), max(e_in['inside_power'][1], jr['exact']['above0_power'][1])]),
         r3([min(rng(sc(['1', '4', '5']), 'planned_power')[0], jr['score']['above0_power'][0]), max(rng(sc(['1', '4', '5']), 'planned_power')[1], jr['score']['above0_power'][1])]), r2([min(dr), max(dr)])),
      '- **Must qualify.** %s With classes mixed within parts and independent units the units of a class are a random count; the power was then %s under the exact rule (%.3f at a fixed count) and %s under the score rule (%.3f at a fixed count). The power is per endpoint.'
      % ((('With variable yields the clustered check does not run; SCOPE then sizes the score rule from its large-sample count and the exact rule by the design effect alone, and says so; the power was then %s under the score rule and %s under the exact rule.' if LS566
           else 'With variable yields SCOPE keeps the design-effect plan and says so; the power was then %s under the score rule and %s under the exact rule.') % (r3(rng(sc(['2']), 'planned_power')), r3(rng(exm(['2']), 'planned_power')))),
         r3(jr['exact']['zero_power']), n0x['exact']['power'], r3(jr['score']['zero_power']), n0x['score']['power']),
      '- **May not claim.** That the planned parts suffice for an analysis that estimates the correlation, or under informative yields.',
      '- **Results wording.** "With the correlation within a part known, the planned number of parts gave the test for clustered units of the selected rule a type I error of at most 2.5%% and a power of %s, whether each part held one class or both. When the number of units varied from part to part, SCOPE %s, and the score rule then reached a power of %s. A study that estimates the correlation is outside what SCOPE plans: at the same number of parts a test with a cluster-robust variance had a power of %s but rejected a true null hypothesis in %s of studies, and on the logit scale it kept %s with a power of %s."'
      % (r2([min(e_in['inside_power'][0], jr['exact']['above0_power'][0], rng(sc(['1', '4', '5']), 'planned_power')[0], jr['score']['above0_power'][0]), max(e_in['inside_power'][1], jr['exact']['above0_power'][1], rng(sc(['1', '4', '5']), 'planned_power')[1], jr['score']['above0_power'][1])]),
         ('sized the score rule from its large-sample count' if LS566 else 'kept its first plan, as it states'), r2(rng(sc(['2']), 'planned_power')),
         r2(rng(m125, 'At_power')), pc(rng(m125, 'At_type1')), pc(rng(m125, 'Alogit_type1')), r2(rng(m125, 'Alogit_power'))),
      ('- **Discussion wording.** "The count for a claim on units inside a part is the number of parts needed when the correlation within a part is known and the test for clustered units of the selected rule is used%s. A study that will estimate that correlation should plan its own clustered analysis from pilot data, with a sensitivity analysis over the correlation and the class mix or a simulation of the analysis it has prespecified."' % ('; when the number of units varies from part to part, the exact rule should be selected' if M2MISS566 else '')), '']
rec = H.get('record_54_cells')
if rec:
    S = rec['summary']
    o += ['## The calculator\'s own validation record (not re-run here)', '',
          'The calculator repository holds, in its `test-data/` folder, a validation record of the class-specific design effect (a JSON file, SHA-256 `%s`; R script inside the record; %s studies per cell; extracted to `results/k-record-54-cells.csv`). It covers %d cells: two and three classes, enriched and natural sampling, 5, 25 and 26 units per part, class clustering 0, 0.3 and 1, and plans under the exact rule only. Its own summary reports:'
          % (rec['sha256'], format(rec['studies_per_cell'], ','), S['cells']), '',
          '- empirical over model design effect %.3f to %.3f (mean %.3f; %d endpoints);' % (S['design_effect_empirical_over_model']['min'], S['design_effect_empirical_over_model']['max'], S['design_effect_empirical_over_model']['mean'], S['design_effect_empirical_over_model']['endpoints']),
          '- two classes with ρ_u above 0 (%d cells): power of the binding endpoints %.3f to %.3f for the exact clustered test and %.3f to %.3f for the clustered score test; type I error at most %.3f and %.3f;'
          % (S['two_classes_rho_u_above_0']['cells'], S['two_classes_rho_u_above_0']['power_exact_binding_endpoints'][0], S['two_classes_rho_u_above_0']['power_exact_binding_endpoints'][1],
             S['two_classes_rho_u_above_0']['power_score_binding_endpoints'][0], S['two_classes_rho_u_above_0']['power_score_binding_endpoints'][1], S['two_classes_rho_u_above_0']['size_exact_max'], S['two_classes_rho_u_above_0']['size_score_max']),
          '- two classes with ρ_u = 0 (%d cells): power %.3f to %.3f (exact test) and %.3f to %.3f (score test), the random class count described above;'
          % (S['two_classes_rho_u_0']['cells'], S['two_classes_rho_u_0']['power_exact_binding_endpoints'][0], S['two_classes_rho_u_0']['power_exact_binding_endpoints'][1], S['two_classes_rho_u_0']['power_score_binding_endpoints'][0], S['two_classes_rho_u_0']['power_score_binding_endpoints'][1]),
          '- three classes (%d cells): power %.3f to %.3f for every endpoint, because SCOPE applies an upper bound there.' % (S['three_classes']['cells'], S['three_classes']['power_score_all_endpoints'][0], S['three_classes']['power_score_all_endpoints'][1]), '',
          'This study used the same kind of generator with its own seeds, the default class clustering of 0.25, plans under both rules and 20,000 studies per cell; its results agree with the record where the two overlap.', '']
o += ['## Deviations from the protocol', '',
      ('- The expectation written in the protocol, that the plan would hold in mechanisms 1, 2, 4 and 5 and in part 2 at ρ_u above 0, was met under both rules; with variable yields (mechanism 2) the sixth build sizes the score rule from its large-sample count (#566), the change for which this run was made under the deviation of the protocol. The criterion and the analyses were not changed.' if (LS566 and not M2MISS566)
       else ('- The expectation written in the protocol, that the plan would hold in mechanisms 1, 2, 4 and 5 and in part 2 at ρ_u above 0, was met under the exact rule; under the score rule it was met except with variable yields (mechanism 2), where SCOPE sizes the score rule from its large-sample count (#566). The criterion and the analyses were not changed.' if LS566
       else '- The expectation written in the protocol, that the plan would hold in mechanisms 1, 2, 4 and 5 and in part 2 at ρ_u above 0, was met under the exact rule; under the score rule it was met except with variable yields (mechanism 2), where SCOPE does not check the plan. The criterion and the analyses were not changed.')),
      '- The search of part 1 extends the convolution by one part at a time instead of recomputing it for every part count; the results are identical.',
      '- The simulations were started twice and stopped before any result had been written, to shorten the computation (the skipped convolutions described in the protocol, and the change of the search above). Seeds are fixed per cell, so the results do not depend on this.',
      '- The exploratory analysis of more parts runs the analyses that estimate the correlation and the negative control; the planned tests were not repeated there.',
      '- The Rao & Scott 1992 paper was not at hand; the variance form was confirmed against `sandwich` and `geepack`.',
      '- The compiled `bbtail.so` is not kept; `scripts/run_all.sh` compiles it.', '']
o += ['## Files', '',
      '`protocol.md`, `summary.md`, `R-session.txt`, `R-session-joint.txt`, `R-session-more-parts.txt`, `scripts/` (`scope_values.js`, `bbtail.c`, `k_sim.R`, `k_summary.R`, `make_sup_tables.py`, `make_summary_md.py`, `run_all.sh`), '
      '`results/` (`scope-values.json`, `scope-values.csv`, `methods-text.txt`, `k-checks.txt`, `k-exact-known-rho.csv`, `k-main.csv`, `k-mechanisms.csv`, `k-joint.csv`, `k-more-parts.csv`, `summary.csv`, `k-cells.csv`, `k-joint-cells.csv`, `k-more-parts-first.csv`, `k-headline.json`, `k-sawtooth.csv`, `k-tables.md`, `k-table-manuscript.md`, `k-record-54-cells.csv`), `logs/`. '
      'Part 1: `../../scripts/v9332_units_sim.R`, `../../results/v9332-units-within-parts.csv`, `../../results/v9332-units-naive.csv`, `../../tables/fragments/plan-table-S11.md`.', '']
open(os.path.join(HERE, '..', 'summary.md'), 'w', encoding='utf-8').write('\n'.join(o) + '\n')
print('summary.md written (%d lines)' % len(o))
