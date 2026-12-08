#!/usr/bin/env python3
"""Format the measured results as Markdown tables (results/tables.md) and collect every number the summary and the table captions
state (results/headline-numbers.json). Reads only this folder's CSV / JSON files; no number is typed here: statements about the page
that carry a number are checked against the page reads and the script stops when one no longer holds.
The first six tables keep their order (the supplement's table fragments are cut from tables 1, 4 and 6); further tables follow."""
import csv, json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
rd = lambda f: list(csv.DictReader(open(os.path.join(HERE, f), encoding='utf-8')))
fmt = lambda x: '{:,}'.format(int(round(float(x)))) if str(x) not in ('', 'None') else ''
num = lambda s: int(re.sub(r'[^0-9]', '', str(s)) or 0)
PH = ['training-wsi', 'training-cnn', 'fine-tuning-imagenet', 'fine-tuning-foundation']
PL = {'training-wsi': 'Training, whole-slide', 'training-cnn': 'Training, CNN on patches', 'fine-tuning-imagenet': 'Fine-tuning, ImageNet', 'fine-tuning-foundation': 'Fine-tuning, foundation model'}
out, H = [], {}


def need(cond, what):
    if not cond:
        raise SystemExit('A statement of the tables no longer holds on the page reads: ' + what)


tp = rd('training-pathways.csv')
dflt = {(r['phase'], r['outcome']): r for r in json.load(open(os.path.join(HERE, 'results', 'defaults-readable.json'), encoding='utf-8'))}
row = lambda ph, o: [x for x in tp if x['phase'] == ph and x['output'] == o][0]
# ---- manuscript-ready supplementary table: pathways, defaults, sources ---------------------------------------------------------
cnn = row('training-cnn', 'single-label'); a_c, b_c = float(cnn['alpha_LC']), float(cnn['beta_LC'])
acc = lambda n: 100 * (1 - a_c * n ** (-b_c))            # accuracy the CNN constants give at n images per class
SRC = {
 'training-wsi': 'SCOPE illustrative constants. The setting follows Campanella 2019 (weakly supervised whole-slide classification), who trained ImageNet-initialized networks on 100 to 8,000 prostate slides and reported the error at each size without fitting a curve.',
 'training-cnn': 'SCOPE constants back-calculated to approximately reproduce two predictions SCOPE quotes from Cho 2015 (CT images of six anatomical classes, six training-set sizes from 5 to 200): about 98%% accuracy at 1,000 and 99.5%% at 4,092 images per class. The constants give %.1f%% and %.1f%%. Cho 2015 does not report the constants.' % (acc(1000), acc(4092)),
 'fine-tuning-imagenet': 'The whole-slide constants, because the study that motivates them already used ImageNet-initialized networks; the pretraining multiplier defaults to 1.0 (no reduction) and is lowered only on local evidence.',
 'fine-tuning-foundation': 'SCOPE illustrative flatter constants. Chen 2024 (the UNI model) reports data-efficient fine-tuning but no learning-curve constants.'}
# the statements above paraphrase the methods paragraph of each phase: check the phrases they rest on
M = lambda ph: dflt[(ph, 'single')]['methods']
need('100 to 8,000 slides and fits no curve' in M('training-wsi'), 'whole-slide methods: Campanella 2019 trained on 100 to 8,000 slides and fits no curve')
need('Cho' in M('training-cnn') and '4,092' in M('training-cnn') and '1,000' in M('training-cnn'), 'CNN methods: the two Cho 2015 predictions (1,000 and 4,092 images per class)')
need('ImageNet' in M('fine-tuning-imagenet'), 'ImageNet methods name ImageNet')
need('Chen 2024' in M('fine-tuning-foundation') or 'UNI' in M('fine-tuning-foundation'), 'foundation methods cite Chen 2024 (UNI)')
r_cnn = dflt[('training-cnn', 'single')]
UNITC = {ph: 'slides (one label per part)' for ph in PH}
need(all((dflt[(ph, 'single')].get('tile') or {}).get('labels') == ('tile' if ph == 'training-cnn' else 'part') for ph in PH), 'default training labels: patches for the CNN phase, one label per part otherwise')
UNITC['training-cnn'] = 'images (labels on patches, %s per part, patch correlation %s: factor %.4f)' % (fmt(r_cnn['tilesPerPart']), r_cnn['rhoPatch'], float(r_cnn['fTile']))
outs = ['single-label', 'multi-label', 'ordinal', 'continuous, binned', 'continuous, whole range', 'prognostic (time to event)']
shortb = lambda b: 'curve' if b == 'learning curve' else 'minimum' if b.startswith('learning-curve minimum') else 'events floor'
out.append('## Supplementary table (c). Training and fine-tuning pathways: the model, its default inputs, the Total at the defaults and what each cited source supports\n')
out.append('| Phase | Learning-curve constants (alpha_LC, beta_LC) | What the curve counts by default | Pretraining multiplier | Minimum per class (whole-range model) | Total at the page defaults: single-label, multi-label, ordinal, binned, whole range, prognostic (what sets it) | What the cited source supports, as SCOPE states it |')
out.append('|---|---|---|---|---|---|---|')
for ph in PH:
    r0 = row(ph, 'single-label'); rc = row(ph, 'continuous, whole range')
    tot = '; '.join('%s (%s)' % (fmt(row(ph, o)['total_default']), shortb(row(ph, o)['what_sets_the_total'])) for o in outs)
    out.append('| %s | %s, %s | %s | %s | %s (%s) | %s | %s |' % (PL[ph], r0['alpha_LC'], r0['beta_LC'], UNITC[ph], r0['tau'] if ph.startswith('fine') else 'does not apply (no pretrained model)', r0['n_LC_min'], rc['n_LC_min'], tot, SRC[ph]))
out.append('')
d0 = dflt[('training-wsi', 'single')]; dp = dflt[('training-wsi', 'prognostic-time-to-event')]; do_ = dflt[('training-wsi', 'ordinal')]
need(all(dflt[(ph, o)]['nClasses'] == (3 if o == 'ordinal' else 2) for ph in PH for o in ('single', 'multi', 'ordinal', 'cont-segmented')), 'defaults: two classes, labels or bins, three ordinal levels')
need(all(r['sampling'] == 'enriched' for r in dflt.values()), 'defaults: enriched sampling')
out.append('*Footnote.* Totals are parts (patients for the prognostic model) at the page defaults: two classes, labels, bins or three ordinal levels, enriched sampling, target accuracy %s (weighted kappa %s for the ordinal model, concordance index %s for the prognostic model), model-capacity multiplier %s, augmentation factor %s, design effect %s, parts floor %s; prognostic: %s candidate parameters, %s events per parameter counted in events observed by the horizon after censoring (censoring %s), three risk strata. "curve": the learning curve sets the Total; "minimum": the learning-curve minimum sets it; "events floor": the events-per-parameter floor sets it. In every phase the methods paragraph calls the result a projected training-set size and states that a curve fitted to the study\'s own pilot data should replace the constants (Figueroa 2012, whose three-parameter curve also has a minimum achievable error; SCOPE\'s two-parameter curve sets that error to zero). Source: `training-pathways.csv`, `results/defaults-readable.json`.\n'
           % ('%.2f' % d0['Atarget'], '%.2f' % do_['kappa_w'], '%.2f' % dp['C_target'], d0['modelCapacity'], d0['augFactor'], d0['DEFF'], d0['diagnosticUnitsFloor'], dp['K_predictors'], dp['EPV_min'], '%.2f' % dp['C_censor']))
need(all('projected training-set size' in (r.get('methods') or '') for r in dflt.values()), 'every training methods paragraph says "projected training-set size"')
need(all('Figueroa 2012' in (r.get('methods') or '') for r in dflt.values()), 'every training methods paragraph cites Figueroa 2012 for a pilot-fitted curve')
out.append('### Default Totals by phase and output (readable build)\n')
out.append('| Phase | ' + ' | '.join(outs) + ' |\n|---|' + '---:|' * len(outs))
for ph in PH:
    out.append('| ' + PL[ph] + ' | ' + ' | '.join('%s (%s)' % (fmt(row(ph, o)['total_default']), shortb(row(ph, o)['what_sets_the_total'])) for o in outs) + ' |')
n_curve = sum(1 for r in tp if r['what_sets_the_total'] == 'learning curve'); n_min = sum(1 for r in tp if r['what_sets_the_total'].startswith('learning-curve minimum')); n_ev = len(tp) - n_curve - n_min
out.append('\nWhat sets the Total at the defaults: the learning curve in %d of %d pathways, the learning-curve minimum in %d, the events-per-parameter floor in %d.\n' % (n_curve, len(tp), n_min, n_ev))
conf = [r for r in tp if r['builds_identical'] != '']
out.append('Minified build read for %d pathways; identical status, published Total (full precision) and card in %d.\n' % (len(conf), sum(1 for r in conf if r['builds_identical'] == 'yes')))
H['pathways'] = {'n': len(tp), 'status_ok': sum(1 for r in tp if r['status'] == 'ok'), 'set_by_curve': n_curve, 'set_by_minimum': n_min, 'set_by_events_floor': n_ev,
                 'minified_read': len(conf), 'minified_identical': sum(1 for r in conf if r['builds_identical'] == 'yes'),
                 'timing_choice_shown': sum(1 for r in tp if r['timing_choice_shown'] == 'yes'), 'timing_not_initial': sum(1 for r in tp if r['timing_read'] != 'initial'),
                 'margin_unit_shown': sum(1 for r in tp if r['margin_unit_field_shown'] == 'yes'), 'methods_say_projection': sum(1 for r in tp if r['methods_calls_it_a_projection'] == 'yes'),
                 'continuous_pathways': sum(1 for r in tp if r['output'].startswith('continuous')), 'continuous_target_normalized_performance': sum(1 for r in tp if r['output'].startswith('continuous') and r['target_field_label'].startswith('Target normalized performance')),
                 'classification_target_accuracy': sum(1 for r in tp if r['output'] in ('single-label', 'multi-label') and r['target_field_label'].startswith('Target accuracy')),
                 'build_sha256': sorted(set(r['build_sha256'] for r in tp)), 'minified_sha256': sorted(set(r['minified_sha256'] for r in tp if r['minified_sha256']))}
H['default_totals'] = {ph: {o: num(row(ph, o)['total_default']) for o in outs} for ph in PH}

ic = rd('independent-check.csv')
# second amendment of 2026-11-26: the independent recomputation and the aim-5 simulation are kept from the reads they were run on only when
# every value they read is identical on this run's page reads (check_stored_inputs.py)
SI = os.path.join(HERE, 'results', 'stored-inputs-check.json')
if os.path.exists(SI):
    si = json.load(open(SI, encoding='utf-8'))
    need(si['identical'], 'the values read by the independent recomputation and the aim-5 simulation equal the stored reads they were run on (results/stored-inputs-check.json)')
    need(sorted(r['id'] for r in ic) == sorted(r['id'] for r in rd('results/grid-scope.csv')), 'the independent check covers every design of the grid')
    H['stored_inputs'] = {'stored_reads': si['stored_reads'], 'grid_rows': si['grid']['rows'], 'grid_columns': si['grid']['columns_compared'], 'card_designs': si['cards']['designs'],
                          'stored_build_sha256': sorted(set(si['grid']['build_sha256_stored'] + si['cards']['build_sha256_stored'])), 'this_run_build_sha256': sorted(set(si['grid']['build_sha256_this_run'] + si['cards']['build_sha256_this_run']))}
tolok = lambda r: r['within_tolerance'] == 'TRUE'
out.append('### Independent check\n')
out.append('| Block | Designs | Total identical | Unrounded requirement within 1e-9 |\n|---|---:|---:|---:|')
for b in sorted(set(r['block'] for r in ic)):
    rows = [r for r in ic if r['block'] == b]
    out.append('| %s | %d | %d | %d |' % (b, len(rows), sum(r['total_identical'] == 'TRUE' for r in rows), sum(float(r['rel_diff_unrounded']) < 1e-9 for r in rows)))
out.append('| **All** | **%d** | **%d** | **%d** |' % (len(ic), sum(r['total_identical'] == 'TRUE' for r in ic), sum(float(r['rel_diff_unrounded']) < 1e-9 for r in ic)))
out.append('\nLargest relative difference before rounding: %.3g. Statuses: %s.\n' % (max(float(r['rel_diff_unrounded']) for r in ic), ', '.join(sorted(set(r['scope_status'] for r in ic)))))
H['independent_check'] = {'designs': len(ic), 'total_identical': sum(r['total_identical'] == 'TRUE' for r in ic), 'unrounded_within_1e-9': sum(float(r['rel_diff_unrounded']) < 1e-9 for r in ic),
                          'within_tolerance': sum(tolok(r) for r in ic), 'largest_relative_difference': max(float(r['rel_diff_unrounded']) for r in ic),
                          'statuses': {s: sum(1 for r in ic if r['scope_status'] == s) for s in sorted(set(r['scope_status'] for r in ic))},
                          'by_block': {b: [sum(tolok(r) for r in ic if r['block'] == b), sum(1 for r in ic if r['block'] == b)] for b in sorted(set(r['block'] for r in ic))},
                          'target_accuracy_range_block_A': [min(float(r['target']) for r in ic if r['block'].startswith('A')), max(float(r['target']) for r in ic if r['block'].startswith('A'))],
                          'mismatches': [{k: r[k] for k in ('id', 'block', 'phase', 'outcome', 'note', 'scope_total', 'independent_total')} for r in ic if not tolok(r)]}

se = rd('sensitivity.csv'); pi = json.load(open(os.path.join(HERE, 'results', 'planning-interval-defaults.json')))
def val(ph, varied, value=None):
    for r in se:
        if r['phase'] == ph and r['varied'] == varied and (value is None or abs(float(r['value']) - value) < 1e-9):
            return r
    return None
def cell(r, base):
    if r is None: return ''
    t = float(r['total']); return '%s (%+.0f%%)' % (fmt(t), 100 * (t / base - 1))
out.append('## Supplementary table (d). Sensitivity of the training Total to the learning-curve constants, the target and the modifiers (single-label, two classes, page defaults; Total in parts, change from the default in parentheses)\n')
hdr = ['Quantity varied'] + [PL[p] for p in PH]
out.append('| ' + ' | '.join(hdr) + ' |\n|---|' + '---:|' * 4)
base = {p: float(val(p, 'none')['total']) for p in PH}
out.append('| Default Total | ' + ' | '.join(fmt(base[p]) for p in PH) + ' |')
d0s = {p: val(p, 'none') for p in PH}
out.append('| Default constants (alpha_LC, beta_LC) | ' + ' | '.join('%s, %s' % (d0s[p]['lc_alpha'], d0s[p]['lc_beta']) for p in PH) + ' |')
out.append('| 95% planning interval at the defaults (500 draws) | ' + ' | '.join(('%s to %s' % (fmt(x['direct']['lo']), fmt(x['direct']['hi']))) for x in pi) + ' |')
PRIOR = {'DEFF': 'design effect', 'lc_alpha': 'alpha_LC', 'lc_beta': 'beta_LC', 'augFactor': 'augmentation factor', 'rhoPatch': 'patch correlation', 'pretrainMult': 'pretraining multiplier', 'modelCapacity': 'model capacity'}
out.append('| Inputs drawn for that interval | ' + ' | '.join(', '.join(PRIOR.get(q['field'], q['field']) for q in x['direct']['prior']) or 'none' for x in pi) + ' |')
SROWS = [('alpha_LC 20% lower', 'alpha_LC x 0.8', None), ('alpha_LC 20% higher', 'alpha_LC x 1.2', None), ('beta_LC 20% lower', 'beta_LC x 0.8', None), ('beta_LC 20% higher', 'beta_LC x 1.2', None),
         ('Target accuracy 0.90', 'A_target', 0.90), ('Target accuracy 0.95 (default)', 'A_target', 0.95), ('Target accuracy 0.97', 'A_target', 0.97), ('Target accuracy 0.99', 'A_target', 0.99),
         ('One label per part', 'one label per part', None), ('Labels on patches, rho_patch 0.10', 'labels on patches, rho_patch', 0.1), ('Labels on patches, rho_patch 0.50', 'labels on patches, rho_patch', 0.5),
         ('Labels on patches, rho_patch 0.84 (default value)', 'labels on patches, rho_patch', 0.84), ('Labels on patches, rho_patch 0.90', 'labels on patches, rho_patch', 0.9),
         ('Augmentation factor 1 (none)', 'f_aug', 1), ('Augmentation factor 2', 'f_aug', 2), ('Augmentation factor 4 (default)', 'f_aug', 4), ('Augmentation factor 8', 'f_aug', 8), ('Augmentation factor 20', 'f_aug', 20),
         ('Pretraining multiplier 0.25', 'tau', 0.25), ('Pretraining multiplier 0.50', 'tau', 0.5), ('Pretraining multiplier 1.00 (default)', 'tau', 1.0),
         ('Model capacity 1.0', 'M_cap', 1.0), ('Model capacity 3.0', 'M_cap', 3.0)]
for lab, varied, v in SROWS:
    out.append('| ' + lab + ' | ' + ' | '.join(cell(val(p, varied, v), base[p]) for p in PH) + ' |')
out.append('')
out.append('Shown interval (marker pressed) against the direct call of the same engine: ' + '; '.join('%s: shown %s, direct %s to %s' % (x['phase'], (x['shown'].get('text') or str(x['shown'])).strip()[:60], fmt(x['direct']['lo']), fmt(x['direct']['hi'])) for x in pi) + '\n')
out.append('Prior of each drawn input: ' + '; '.join('%s: %s' % (x['phase'], ', '.join('%s %s (scale %s%s)' % (q['field'], q['distribution'], q['scale'], ', pilot n %s' % q['pilotN'] if q.get('pilotN') else '') for q in x['direct']['prior'])) for x in pi) + '\n')
tot = lambda p, varied, v=None: num(val(p, varied, v)['total'])
H['sensitivity'] = {p: {'default': tot(p, 'none'), 'beta_minus_20pct': tot(p, 'beta_LC x 0.8'), 'beta_plus_20pct': tot(p, 'beta_LC x 1.2'), 'alpha_minus_20pct': tot(p, 'alpha_LC x 0.8'), 'alpha_plus_20pct': tot(p, 'alpha_LC x 1.2'),
                        'target_0.90': tot(p, 'A_target', 0.90), 'target_0.95': tot(p, 'A_target', 0.95), 'target_0.97': tot(p, 'A_target', 0.97), 'target_0.99': tot(p, 'A_target', 0.99),
                        'no_augmentation': tot(p, 'f_aug', 1), 'labels_on_patches_rho_0.10': tot(p, 'labels on patches, rho_patch', 0.1), 'one_label_per_part': tot(p, 'one label per part'),
                        'planning_interval_direct': [x['direct']['lo'], x['direct']['hi']], 'planning_interval_shown': [x['shown'].get('lo'), x['shown'].get('hi')], 'planning_interval_shown_text': (x['shown'].get('text') or '').strip(),
                        'planning_interval_draws': x['direct']['K'], 'shown_equals_direct': bool(x['shown'].get('clicked')) and x['shown'].get('lo') == x['direct']['lo'] and x['shown'].get('hi') == x['direct']['hi'],
                        'inputs_drawn': [q['field'] for q in x['direct']['prior']]}
                    for p, x in zip(PH, pi)}
need([x['phase'] for x in pi] == PH, 'planning-interval file lists the four phases in order')
fd = rd('figure-data.csv')
out.append('### Figure data (Total and 95% planning interval against the target accuracy)\n')
out.append('| Target accuracy | ' + ' | '.join(PL[p] for p in PH) + ' |\n|---:|' + '---:|' * 4)
for A in sorted(set(float(r['target_accuracy']) for r in fd)):
    cells = []
    for p in PH:
        r = [x for x in fd if x['phase'] == p and abs(float(x['target_accuracy']) - A) < 1e-9][0]
        cells.append('%s (%s to %s)' % (fmt(r['total']), fmt(r['interval_lower']), fmt(r['interval_upper'])))
    out.append('| %.2f | ' % A + ' | '.join(cells) + ' |')
out.append('')
# the largest target at which the learning-curve minimum still sets the foundation-model Total
fmin = [float(r['target_accuracy']) for r in fd if r['phase'] == 'fine-tuning-foundation' and r['binding'] == 'learning-curve minimum']
H['foundation_minimum_binds_up_to_target'] = max(fmin) if fmin else None

pc = rd('phase-contrasts.csv'); pcj = json.load(open(os.path.join(HERE, 'results', 'phase-contrasts.json'), encoding='utf-8'))
J = {(x['requested']['mode'], x['requested']['design'], x['requested']['style'], x['requested']['label']): x for x in pcj}
lab = ['validation', 'verification of a SaMD', 'verification of an IVD', 'periodic check', 'continuous monitoring']
def totals(mode, dsg, sty):
    rows = {r['phase_or_timing']: r for r in pc if r['mode'] == mode and r['design'] == dsg and r['style_requested'] == sty}
    return rows, [(rows[l]['total'] if rows[l]['reachable'].startswith('yes') else 'not offered') for l in lab]
f_ = lambda mode, dsg, sty, l: J[(mode, dsg, sty, l)]['fields']
c_ = lambda mode, dsg, sty, l: {c['name']: c['value'] for c in (J[(mode, dsg, sty, l)].get('criteria') or [])}
H['phase_contrasts'] = {}
if any(r['mode'] == 'autonomous' for r in pc):
    A = 'autonomous'; S = 'single-label Se/Sp'; B = 'continuous, binned'; P = 'prognostic'
    fl = lambda d_, k: float(d_.get(k) if d_.get(k) not in (None, '') else 'nan')
    rad = lambda sty, dsg, l: J[(A, dsg, sty, l)]['radios']
    v, ver, ivd, per, con = [f_(A, S, 'cap-imperfect', l) for l in lab]
    need(fl(v, 'epsSe') == 0.05 and fl(v, 'epsSp') == 0.05 and fl(ver, 'epsSe') == 0 and fl(ver, 'epsSp') == 0 and fl(v, 'pCalib') == 0.10 and fl(ver, 'pCalib') == 0, 'Se/Sp estimation: verification starts the reference-error rates at 0 (0.05 in validation) and reserves no calibration set (0.10 in validation)')
    need((v['positiveDiagnosticUnitFloor'], v['negativeDiagnosticUnitFloor'], v['diagnosticUnitsTotalCohortFloor']) == ('30', '30', '60') and (ivd['positiveDiagnosticUnitFloor'], ivd['negativeDiagnosticUnitFloor'], ivd['diagnosticUnitsTotalCohortFloor']) == ('50', '50', '100'), 'Se/Sp: minimums 30/30/60, IVD 50/50/100')
    need(fl(per, 'driftDelta') == 0.05 and fl(per, 'power') == 0.80 and rad('cap-imperfect', S, 'periodic check').get('seSpAnalysisInterval') == 'exact' and rad('cap-imperfect', S, 'periodic check').get('periodicObjective') == 'detect', 'Se/Sp estimation periodic check: an exact test that detects a drop of 0.05 with power 0.80')
    rc = rad('cap-imperfect', S, 'continuous monitoring')
    need(fl(con, 'arl0Target') == 730 and rc.get('continuousObjective') == 'validate' and rc.get('continuousMethod') == 'cusum', 'Se/Sp estimation continuous: objective Validate, CUSUM, in-control run length 730')
    vf, verf, ivdf, perf, conf_ = [f_(A, S, 'fda', l) for l in lab]
    need(fl(vf, 'delta') == 0.05 and fl(verf, 'delta') == 0.07 and fl(vf, 'power') == 0.90 and fl(verf, 'power') == 0.80 and fl(vf, 'pCalib') == 0.10 and fl(verf, 'pCalib') == 0, 'Se/Sp testing: verification margin 0.07 (0.05), power 0.80 (0.90), no calibration reservation')
    need((ivdf['positiveDiagnosticUnitFloor'], ivdf['negativeDiagnosticUnitFloor'], ivdf['diagnosticUnitsTotalCohortFloor']) == ('50', '50', '100'), 'Se/Sp testing IVD: minimums 50/50/100')
    perfda = J[(A, S, 'fda', 'periodic check')]['result']
    need(fl(perf, 'power') == 0.90 and fl(perf, 'driftDelta') == 0.05 and fl(perf, 'pCalib') == 0 and rad('fda', S, 'periodic check').get('seSpAnalysisInterval') == 'exact', 'Se/Sp testing periodic: drop 0.05, power 0.90, exact rule, no reservation')
    per_class = int(round(float(perfda['nPerClass'])))
    bv, bver, bivd, bper, bcon = [f_(A, B, 'cap-imperfect', l) for l in lab]
    need(fl(bv, 'diagnosticUnitsTotalCohortFloor') == 60 and fl(bver, 'diagnosticUnitsTotalCohortFloor') == 40 and fl(bv, 'pCalib') == 0.10 and fl(bver, 'pCalib') == 0, 'binned estimation: study-total minimum 60 in validation, 40 in verification; no calibration reservation in verification')
    need(fl(bper, 'driftDeltaBias') == 1 and fl(bper, 'power') == 0.80, 'binned estimation periodic: shift of the mean difference 1 unit, power 0.80')
    bvf, bverf, bivdf, bperf, bconf = [f_(A, B, 'fda', l) for l in lab]
    need(fl(bvf, 'power') == 0.90 and fl(bverf, 'power') == 0.80 and fl(bperf, 'power') == 0.90 and fl(bperf, 'driftDeltaBias') == 1 and fl(bverf, 'delta') == 1 and fl(bverf, 'mu_d') == 0, 'binned testing: powers 0.90 / 0.80 / 0.90, verification tolerance 1 unit at an anticipated bias of 0, a bias drift of 1 unit')
    mver = J[(A, B, 'fda', 'verification of a SaMD')]['methods']
    need('two one-sided' in mver.lower() or 'TOST' in mver, 'binned testing verification is planned as two one-sided tests')
    need('limits of agreement' in J[(A, B, 'fda', 'validation')]['methods'].lower(), 'binned testing validation is a limits-of-agreement design')
    pv = c_(A, P, 'cap-imperfect', 'validation'); pvf = c_(A, P, 'fda', 'validation'); pver = c_(A, P, 'cap-imperfect', 'verification of a SaMD')
    need(J[(A, P, 'cap-imperfect', 'validation')]['style'] == 'cap-gold', 'prognostic: the imperfect-reference style is disabled; the page uses CAP-style with a gold reference')
    need(not J[(A, P, 'fda', 'verification of an IVD')]['set']['phase'] == 'ok' and not J[(A, P, 'fda', 'periodic check')]['set']['timing'] == 'ok', 'prognostic: IVD verification and periodic checks are not offered')
    H['phase_contrasts']['prognostic_criteria'] = {'validation_estimation': pv, 'validation_testing': pvf, 'verification': pver,
                                                   'binding_validation_estimation': J[(A, P, 'cap-imperfect', 'validation')]['result'].get('bindingCriterion'), 'binding_validation_testing': J[(A, P, 'fda', 'validation')]['result'].get('bindingCriterion'),
                                                   'binding_verification': J[(A, P, 'cap-imperfect', 'verification of a SaMD')]['result'].get('bindingCriterion')}
    pfv, pfver = f_(A, P, 'cap-imperfect', 'validation'), f_(A, P, 'cap-imperfect', 'verification of a SaMD')
    H['phase_contrasts']['prognostic_fields_changed'] = {k: [pfv.get(k), pfver.get(k)] for k in sorted(set(pfv) | set(pfver)) if pfv.get(k) != pfver.get(k)}
    rv, rvf, rver, rverf = [J[(A, P, s_, l)]['result'] for s_, l in (('cap-imperfect', 'validation'), ('fda', 'validation'), ('cap-imperfect', 'verification of a SaMD'), ('fda', 'verification of a SaMD'))]
    need(rv.get('bindingCriterion') == 'calib-slope' and rvf.get('bindingCriterion') == 'calib-slope', 'prognostic validation: the calibration slope sets the pooled requirement in both styles')
    need(rver.get('bindingCriterion') == 'epv' and rverf.get('bindingCriterion') == 'epv', 'prognostic verification: the user-specified events floor sets the count')
    need(set(pver) == {'epv', 'oe-ratio', 'verif-floor'} and {'calib-slope', 'cstat', 'nb'} <= set(pv), 'prognostic verification keeps the events floor, O/E and the verification minimum, and drops calibration slope, C-statistic and net benefit')
    need(rv['n_events_min'] == rvf['n_events_min'], 'prognostic validation: the pooled events requirement is the same in both styles')
    need(pvf.get('ni', 0) > 0 and pv.get('ni', 0) == 0, 'prognostic: the paired time-dependent AUC test applies in the FDA-style validation only')
    need(pfver.get('n_verify_min') == '%d' % round(pver['verif-floor']), 'prognostic verification minimum of events equals the field')
    PROG_WHAT = {
     'cap-imperfect': 'The imperfect-reference style is disabled for prognostic designs; the page switches to CAP-style with a gold reference. Verification of an IVD and periodic checks are not offered. Verification drops the calibration-slope, C-statistic and net-benefit criteria, widens the O/E half-width from %s to %s and adds a minimum of %d events and %d non-events; the user-specified events floor (%d events) sets the verification count. In validation the calibration slope sets the pooled requirement (%d events).'
        % (pfv['OERatioPrecision'], pfver['OERatioPrecision'], round(pver['verif-floor']), round(pver['verif-floor']), round(pver['epv']), rv['n_events_min']),
     'fda': 'As above. The calibration slope sets the pooled validation requirement (%d events) in both styles; the FDA-style validation adds the paired test of the time-dependent AUC against a comparator, pooled and in each stratum, which raises the Total.' % rvf['n_events_min']}
    WHAT = {
     (S, 'cap-imperfect'): 'Verification: the reference-error rates start at 0 instead of 0.05 and no calibration set is reserved (0.10 in validation). IVD: minimums of 50 positive, 50 negative and 100 in total (CLSI EP12-A2, 2008; the 2023 edition asks for at least 20 samples in all) instead of 30, 30 and 60; not binding here. Periodic check: an exact test that detects a drop of 0.05 with power 0.80. Continuous: the window is the validation size (objective Validate) with a CUSUM chart calibrated to an in-control run length of 730.',
     (S, 'fda'): 'Verification: margin 0.07 instead of 0.05, power 0.80 instead of 0.90, no calibration reservation. IVD: the CLSI EP12-A2 minimums, not binding here. Periodic check: %d per class detect a drop of 0.05 with power 0.90 (exact rule), no reservation. Continuous: the validation size and a chart.' % per_class,
     (B, 'cap-imperfect'): 'Verification: no calibration reservation; study-total minimum 40 (CLSI EP09c) instead of 60. Periodic check: detects a shift of the mean difference of 1 unit with power 0.80. Continuous: the validation size and a chart.',
     (B, 'fda'): 'Validation: limits of agreement within the tolerance (power 0.90). Verification: a different claim, the mean difference within plus or minus 1 unit by two one-sided tests at an anticipated bias of 0 (power 0.80), which needs more cases. Periodic check: a bias drift of 1 unit, power 0.90.',
     (P, 'cap-imperfect'): None, (P, 'fda'): None}
    out.append('## Supplementary table (b). The same design in validation, verification and monitoring: Totals at the page defaults and what changes\n')
    out.append('| Design (Autonomous, page defaults) | Statistical style on the page | Validation | Verification of a SaMD | Verification of an IVD | Periodic check (per check) | Continuous monitoring (window) | What changes, read from the page |')
    out.append('|---|---|---:|---:|---:|---:|---:|---|')
    H['phase_contrasts']['autonomous'] = {}
    for (dsg, sty), what in WHAT.items():
        rows, cells = totals(A, dsg, sty)
        if what is None:
            what = PROG_WHAT[sty]
        out.append('| %s | %s | %s | %s |' % (dsg, rows['validation']['style_on_page'], ' | '.join(cells), what))
        H['phase_contrasts']['autonomous']['%s | %s' % (dsg, rows['validation']['style_on_page'])] = dict(zip(lab, cells))
    out.append('')
    out.append('*Footnote.* Totals are parts (patients for the prognostic design) to collect, with 5% dropout; two classes or bins, enriched sampling; prognostic: three risk strata. "Not offered": the page disables the option for this design. SaMD, software as a medical device; IVD, in vitro diagnostic; Se, sensitivity; Sp, specificity; O/E, observed-to-expected ratio; CUSUM, cumulative sum. Source: `phase-contrasts.csv`, `results/phase-contrasts.json`.\n')
out.append('### Validation, verification and monitoring (detail)\n')
out.append('| Role of the AI | Design | Style on page | Phase or timing | Reachable | Status | Total | Inputs changed against validation | Inputs newly shown | Radios changed |\n|---|---|---|---|---|---|---:|---|---|---|')
for r in pc:
    out.append('| %s | %s | %s | %s | %s | %s | %s | %s | %s | %s |' % (r['mode'], r['design'], r['style_on_page'], r['phase_or_timing'], r['reachable'], r['status'], r['total'], r['inputs_changed_vs_validation'][:260], r['inputs_newly_shown'][:200], r['radios_changed_vs_validation'][:160]))
out.append('')
H['phase_contrasts']['scenarios'] = len(pc); H['phase_contrasts']['page_errors'] = sum(int(r['page_errors'] or 0) for r in pc)
# a scenario lands elsewhere when a click was refused for another reason than a disabled option, or when every click was accepted and
# the page nevertheless calculates another role, output, style, phase or timing than the one requested
landed = []
for x in pcj:
    q, st = x['requested'], x['set']
    if any(v not in ('ok', 'disabled') for v in st.values()):
        landed.append([q['mode'], q['design'], q['style'], q['label'], 'click refused: %s' % st])
    elif all(v == 'ok' for v in st.values()) and not (x['phase'] == q['phase'] and x['timing'] == q['timing'] and (x['style'] == q['style'] or q['style'] in ((x.get('disabled') or {}).get('style') or [])) and (x.get('mode') or 'autonomous') == q['mode'] and x['outcome'] == q['outcome']):
        landed.append([q['mode'], q['design'], q['style'], q['label'], 'page shows %s / %s / %s / %s' % (x.get('mode'), x['style'], x['phase'], x['timing'])])
H['phase_contrasts']['landed_elsewhere'] = landed
H['phase_contrasts']['not_offered'] = [[q['mode'], q['design'], q['style'], q['label'], ', '.join(['%s %s' % kv for kv in x['set'].items() if kv[1] != 'ok'] + (['style disabled'] if x['set'].get('style') == 'ok' and q['style'] in ((x.get('disabled') or {}).get('style') or []) else []))]
                                       for x in pcj for q in [x['requested']] if any(v != 'ok' for v in x['set'].values()) or q['style'] in ((x.get('disabled') or {}).get('style') or [])]
H['phase_contrasts']['status_not_ok'] = [[r['mode'], r['design'], r['style_on_page'], r['phase_or_timing'], r['status']] for r in pc if r['reachable'].startswith('yes') and r['status'] != 'ok']
H['phase_contrasts']['build_sha256'] = sorted(set(r['build_sha256'] for r in pc))

# ---- further tables (after the six above) -----------------------------------------------------------------------------------
F = [r for r in ic if r['block'].startswith('F')]
if F:
    out.append('### Prognostic training over the entered range of the events-per-predictor minimum (10 predictor parameters, page defaults otherwise)\n')
    out.append('| Events per predictor parameter | Events floor (events) | Enriched sampling: Total, SCOPE | independent implementation | Natural sampling: Total, SCOPE | independent implementation | Phases with these Totals |\n|---:|---:|---:|---:|---:|---:|---:|')
    H['events_per_predictor'] = {}
    for e in sorted(set(int(float(r['events_per_predictor'])) for r in F)):
        cells = []
        for smp in ('enriched', 'natural'):
            rr = [r for r in F if int(float(r['events_per_predictor'])) == e and r['sampling'] == smp]
            ts, ti = sorted(set(num(r['scope_total']) for r in rr)), sorted(set(num(r['independent_total']) for r in rr))
            need(len(ts) == 1 and len(ti) == 1, 'the four phases give one Total at %d events per predictor parameter under %s sampling' % (e, smp))
            cells += [fmt(ts[0]), fmt(ti[0])]; H['events_per_predictor'].setdefault(str(e), {})[smp] = {'scope': ts[0], 'independent': ti[0], 'phases': len(rr)}
        k = sorted(set(int(float(r['predictor_parameters'])) for r in F)); need(k == [10], 'block F uses 10 predictor parameters')
        out.append('| %s | %s | %s | %d of %d |' % (fmt(e), fmt(e * k[0]), ' | '.join(cells), len([r for r in F if int(float(r['events_per_predictor'])) == e and r['sampling'] == 'enriched']), len(PH)))
    out.append('')
    out.append('The events floor sets the training set in every row, so the Total does not depend on the phase; it is proportional to the entered minimum up to the rounding of the per-stratum counts. Source: `independent-check.csv`, block F.\n')
RD = [r for r in pc if r['mode'] != 'autonomous']
if RD:
    S = 'single-label Se/Sp'
    fl = lambda d_, k: float(d_.get(k) if d_.get(k) not in (None, '') else 'nan')
    FR = lambda mode, sty: [J[(mode, S, sty, l)]['fields'] for l in lab]
    RR = lambda mode, sty: [J[(mode, S, sty, l)]['radios'] for l in lab]
    TT = lambda mode, sty: [num(J[(mode, S, sty, l)]['total']) for l in lab]
    need(all(x['style'] == x['requested']['style'] and all(v == 'ok' for v in x['set'].values()) for x in pcj if x['requested']['mode'] != 'autonomous'), 'reader designs: both statistical styles and all five phases or timings are offered')
    need(all(x.get('readerPowerMethod') == 'exact' and x['radios'].get('readerInference') == 'random' and x['radios'].get('mrmcDesign') == 'fully-crossed' and x['fields'].get('n_readers') == '6' for x in pcj if x['requested']['mode'] != 'autonomous'), 'reader designs: six random readers, fully crossed, exact reader power')
    # Assistive
    av, aver, aivd, aper, acon = FR('assistive', 'cap-imperfect'); avf, averf, aivdf, aperf, aconf = FR('assistive', 'fda')
    ta, taf = TT('assistive', 'cap-imperfect'), TT('assistive', 'fda')
    need(fl(av, 'alpha') == 0.05 and fl(av, 'power') == 0.80 and fl(avf, 'alpha') == 0.025 and fl(avf, 'power') == 0.90 and fl(averf, 'power') == 0.80 and fl(aver, 'power') == 0.80, 'Assistive: estimation route level 0.05 (two-sided) and power 0.80; testing route one-sided 0.025 and power 0.90, 0.80 in verification')
    need(fl(av, 'epsSe') == 0.05 and fl(aver, 'epsSe') == 0 and fl(aivd, 'epsSe') == 0 and fl(avf, 'epsSe') == 0 and 'pCalib' not in av, 'Assistive: reference-error rates 0.05 in the estimation-route validation and 0 in verification; no calibration field')
    need(aper.get('readerDriftDelta') == '' and aperf.get('readerDriftDelta') == '' and fl(aper, 'delta_se') == 0.05 and ta[3] == ta[0] and taf[3] == taf[0], 'Assistive periodic check: the reader drift margin is left blank (the planned advantage of 0.05) and the count equals the validation')
    need(all('the planned advantage' in J[(m_, S, s_, 'periodic check')]['methods'] and 'Δdrift,R = 0.05' in J[(m_, S, s_, 'periodic check')]['methods'] for m_ in ('assistive', 'hybrid') for s_ in ('cap-imperfect', 'fda')), 'reader periodic checks: the methods paragraph sizes the check to detect a fall of the planned reader advantage (0.05)')
    need('two-sided α = 0.05, i.e. one-sided 0.025' in J[('assistive', S, 'fda', 'validation')]['methods'] and 'two-sided α = 0.05' in J[('assistive', S, 'cap-imperfect', 'validation')]['methods'], 'Assistive: the reader test is at a two-sided level of 0.05 in both routes (one-sided 0.025 in the testing route)')
    need(ta[4] == ta[0] and taf[4] == taf[0] and RR('assistive', 'cap-imperfect')[4].get('continuousObjective') == 'validate' and fl(acon, 'arl0Target') == 730, 'Assistive continuous: the validation size, objective Validate, run length 730')
    need(ta[1] == ta[2] == taf[1] == taf[2], 'Assistive verification: one count for SaMD and IVD and for both styles')
    # Hybrid
    hv, hver, hivd, hper, hcon = FR('hybrid', 'cap-imperfect'); hvf, hverf, hivdf, hperf, hconf = FR('hybrid', 'fda')
    th, thf = TT('hybrid', 'cap-imperfect'), TT('hybrid', 'fda')
    need('Q = 0.5 on every row' in J[('hybrid', S, 'cap-imperfect', 'validation')]['methods'], 'Hybrid: half of the cases are routed to readers on every row')
    need(fl(hv, 'epsSe') == 0.05 and fl(hver, 'epsSe') == 0 and fl(hv, 'pCalib') == 0.10 and fl(hver, 'pCalib') == 0 and fl(hper, 'pCalib') == 0, 'Hybrid estimation route: verification starts the reference-error rates at 0 and reserves no calibration set; a periodic check reserves none')
    need(fl(hper, 'driftDelta') == 0.05 and hper.get('readerDriftDelta') == '' and RR('hybrid', 'cap-imperfect')[3].get('seSpAnalysisInterval') == 'exact' and RR('hybrid', 'cap-imperfect')[3].get('periodicObjective') == 'detect', 'Hybrid periodic check: the AI-only part detects a drop of 0.05 by the exact rule; the reader drift margin is left at the planned advantage')
    need(fl(hvf, 'delta') == 0.05 and fl(hverf, 'delta') == 0.07 and fl(hvf, 'power') == 0.90 and fl(hverf, 'power') == 0.80 and fl(hverf, 'pCalib') == 0 and fl(hperf, 'pCalib') == 0 and fl(hperf, 'driftDelta') == 0.05, 'Hybrid testing route: verification margin 0.07, power 0.80, no calibration reservation; periodic drop 0.05')
    need(th[4] == th[0] and thf[4] == thf[0] and th[1] == th[2] == thf[1] == thf[2] and thf[3] == thf[0] and th[3] > th[0], 'Hybrid: continuous = validation; one verification count; testing-route periodic = validation; estimation-route periodic above validation')
    READER_WHAT = {
     ('assistive', 'cap-imperfect'): 'Six readers, two-sided level 0.05, power 0.80. Verification: the reference-error rates start at 0 instead of 0.05; a reader study reserves no calibration set. Periodic check: the reader study is repeated, with the drift margin of the readers left at the planned advantage (0.05), so the count is that of the validation. Continuous: the validation size as the window, with a chart calibrated to an in-control run length of 730.',
     ('assistive', 'fda'): 'One-sided level 0.025 (the same reader test, at a two-sided level of 0.05), power 0.90. Verification: power 0.80 instead of 0.90, which gives the count of the estimation route (the same test, power and reference-error rates). Periodic check and continuous: as in the estimation route, at the testing-route validation size.',
     ('hybrid', 'cap-imperfect'): 'Half of the cases are routed to the readers. Verification: the reference-error rates start at 0 and no calibration set is reserved. Periodic check: the AI-only part detects a drop of 0.05 by an exact test and the reader part keeps the planned advantage as its drift margin; no calibration reservation. Continuous: the validation size and a chart.',
     ('hybrid', 'fda'): 'Verification: margin 0.07 instead of 0.05, power 0.80 instead of 0.90, no calibration reservation. Periodic check: a drop of 0.05 by the exact rule, no reservation; the count equals that of the validation. Continuous: the validation size and a chart.'}
    out.append('### Reader designs (single-label sensitivity and specificity): the same five phases and timings with the AI assisting a reader and in a Hybrid workflow\n')
    out.append('| Role of the AI | Statistical style on the page | Reader-power method | Validation | Verification of a SaMD | Verification of an IVD | Periodic check (per check) | Continuous monitoring (window) | What changes, read from the page |\n|---|---|---|---:|---:|---:|---:|---:|---|')
    H['phase_contrasts']['reader'] = {}; H['phase_contrasts']['reader_what'] = {}
    for mode in ('assistive', 'hybrid'):
        for sty in ('cap-imperfect', 'fda'):
            rows, cells = totals(mode, S, sty)
            rpm = sorted(set(r['reader_power_method'] for r in rows.values() if r['reader_power_method']))
            out.append('| %s | %s | %s | %s | %s |' % (mode.capitalize(), rows['validation']['style_on_page'], ', '.join(rpm), ' | '.join(cells), READER_WHAT[(mode, sty)]))
            H['phase_contrasts']['reader']['%s | %s' % (mode, rows['validation']['style_on_page'])] = dict(zip(lab, cells))
            H['phase_contrasts']['reader_what']['%s | %s' % (mode, rows['validation']['style_on_page'])] = READER_WHAT[(mode, sty)]
    out.append('')
    out.append('Totals are cases to collect at the page defaults: six random readers who read every case with and without the AI, the exact power of the planned reader test, 5% dropout. Both statistical styles and all five phases or timings are offered for these designs. Source: `phase-contrasts.csv`.\n')
    # notes of the summary on the phases, each statement checked above or here
    au = H['phase_contrasts'].get('autonomous', {})
    eq = [k for k, v in au.items() if v['verification of a SaMD'] == v['verification of an IVD']]
    need(len(eq) == len([k for k, v in au.items() if v['verification of an IVD'] != 'not offered']), 'SaMD and IVD verification give the same Total wherever both are offered')
    bt = au['continuous, binned | fda']
    need(num(bt['verification of a SaMD']) > num(bt['validation']), 'binned testing-route verification is larger than its validation')
    H['phase_contrasts_notes'] = ('SaMD and IVD verification give the same Total wherever both are offered: they differ only in minimum counts that do not bind at these defaults. '
        'In the testing route a binned verification (%s) is larger than its validation (%s) because it is a different claim (two one-sided tests of the mean difference). '
        'A verification of a reader design needs the same count under both styles (%s cases with the AI assisting a reader, %s in the Hybrid workflow), because both then use power 0.80 and reference-error rates of 0. '
        'A periodic check of the Assistive design repeats the reader study with the readers\' drift margin left at the planned advantage, so it needs the validation count; a Hybrid check also re-tests the AI-only part for a drop of 0.05.'
        % (bt['verification of a SaMD'], bt['validation'], '{:,}'.format(ta[1]), '{:,}'.format(th[1])))
# ---- prognostic training: the Results cards (aim 1, amendments of 2026-11-25 and 2026-11-26) ------------------------------------
PCF = os.path.join(HERE, 'results', 'prognostic-training-cards.json')
if os.path.exists(PCF):
    import math
    pcd = json.load(open(PCF, encoding='utf-8'))
    ints = lambda s_: [int(x.replace(',', '')) for x in re.findall(r'\d[\d,]*', str(s_ or ''))]
    decs = lambda s_: re.findall(r'\d[\d,]*(?:\.\d+)?', str(s_ or ''))
    def card(cards, start):
        m = [c for c in (cards or []) if (c.get('label') or '').upper().startswith(start)]
        return m[0] if m else None
    def lim_txt(c):                  # the two limits of a card's interval as printed ("95% UI: = 1,462 – 3,212"), as strings; None when not two numbers
        t = re.sub(r'^.*?UI:', '', (c or {}).get('interval') or '')
        n = decs(t); return (n[0].replace(',', ''), n[1].replace(',', '')) if len(n) == 2 else None
    def lim(c):
        t = lim_txt(c); return (int(float(t[0])), int(float(t[1]))) if t else None
    def q_inv(vals, p_):             # the page's quantile rule: the inverse empirical distribution function, sorted[ceil(p n) - 1]
        v = sorted(vals); return v[max(0, min(len(v) - 1, math.ceil(p_ * len(v)) - 1))]
    TERM = {'epv': 'the events floor', 'riley': 'the Riley 2019 development minimum', 'lc': 'the learning-curve requirement'}
    DES = {'defaults': 'page defaults (enriched)', 'riley': 'natural, Riley 2019 criteria on, 1 event per parameter', 'curve': 'natural, 1 event per parameter, C target 0.90',
           'cper': 'page defaults, censoring per stratum 0.05 / 0.10 / 0.30 (enriched)'}
    rows_, fails = [], {'min_events_card': [], 'events_plus_nonevents': [], 'per_stratum_table': [], 'own_draw_intervals': []}
    cper_obs, draw_checks = {}, []
    for x in pcd:
        b, a, dr = x['before'], x.get('after') or {}, x.get('draws') or {}
        tag = '%s, %s' % (PL[x['phase']], x['design'])
        mc, ev, ne, tt = card(b['cards'], 'MIN TOTAL EVENTS'), card(b['cards'], 'TRAINING EVENTS (POSITIVES)'), card(b['cards'], 'TRAINING NON-EVENTS'), card(b['cards'], 'TRAINING PATIENTS')
        need(all([mc, ev, ne, tt]) and b['status'] == 'ok' and not x['errors'], 'prognostic training cards shown and status ok: ' + tag)
        if x['design'] == 'cper':
            need(b['strata']['cMode'] == 'per-stratum' and [round(v, 4) for v in b['plan']['censUsed']] == [0.05, 0.1, 0.3], 'censoring entered per stratum was applied: ' + tag)
        inp, bind = b['inputs'], b['n_train_binding']
        # (a) the "Min total events" card: the events floor, and a unit line naming the term that sets the training set
        floor_ = int(round(inp['EPV_min'] * inp['K_predictors'])); mv = ints(mc['value'])
        nraw = math.ceil(b['n_train_raw'] - 1e-9)
        want = ('the events-per-variable floor (EPV_min × K), which sets the training set' if bind == 'epv' else
                'the events-per-variable floor (EPV_min × K); %s (%s patients before the design effect) sets the training set' % ({'riley': 'the Riley 2019 development minimum', 'lc': 'the learning-curve requirement'}[bind], '{:,}'.format(nraw)))
        if not (mv and mv[0] == floor_ and mc['unit'] == want): fails['min_events_card'].append(tag)
        # (b) events + non-events = Total, and the unit line of the Total states the same numbers
        E, N, T = ints(ev['value'])[0], ints(ne['value'])[0], ints(tt['value'])[0]
        un = re.search(r'positives \(([\d,]+)\) \+ non-events \(([\d,]+)\) = ([\d,]+)', tt.get('unit') or '')
        if not (E + N == T and un and [int(g.replace(',', '')) for g in un.groups()] == [E, N, T]): fails['events_plus_nonevents'].append(tag)
        # (c) the per-stratum table: its total of observed events (after censoring) is the events card; each row is the nearest whole event
        #     to patients x pi_g x (1 - c_g) with the values the page read; under enriched sampling the strata observe the same events
        tb = b.get('table') or {}; hd = tb.get('head') or []
        oi = [i for i, h in enumerate(hd) if h.upper().startswith('OBSERVED EVENTS')]; ni_ = [i for i, h in enumerate(hd) if h.upper().startswith('PATIENTS TO ENROLL')]
        sp = (b['prog'] or {}).get('strataPlan') or {}; pl = b.get('plan') or {}
        body = [r for r in (tb.get('rows') or []) if len(r) == len(hd)]
        strata = [r for r in body if not r[0].lower().startswith('total')]; totr = [r for r in body if r[0].lower().startswith('total')]
        need(all(ints(r[ni_[0]])[0] == n_ for r, n_ in zip(strata, sp.get('patients') or [])) if (ni_ and sp.get('patients')) else True, 'per-stratum table: the patients of each row are the published plan: ' + tag)
        ok_t = bool(oi and ni_ and totr) and ints(totr[0][oi[0]])[0] == E and sum(ints(r[oi[0]])[0] for r in strata) == E
        pis, cs = b['strata']['pi'], pl.get('censUsed') or []
        raw = [ints(r[ni_[0]])[0] * pi_ * (1 - c_) for r, pi_, c_ in zip(strata, pis, cs)] if (ok_t and len(pis) == len(strata) == len(cs)) else None
        ok_t = ok_t and raw is not None and all(ints(r[oi[0]])[0] == int(math.floor(v + 0.5)) for r, v in zip(strata, raw))
        if ok_t and inp['sampling'] == 'enriched':
            ok_t = (max(raw) - min(raw)) <= 1.0
        if not ok_t: fails['per_stratum_table'].append(tag)
        if x['design'] == 'cper' and raw:
            cper_obs[x['phase']] = {'patients': [ints(r[ni_[0]])[0] for r in strata], 'observed': [ints(r[oi[0]])[0] for r in strata], 'observed_unrounded': raw, 'censoring': cs, 'total': T}
        # (d) after the marker of the Total: the events, non-events and EPV achieved cards print the quantiles of their own quantity over the
        #     500 draws (reproduced with the page's own draw functions; accepted only if its Total quantiles equal the page's engine), each
        #     interval holds its value, and events + non-events = the draw's training set in every draw
        ac = a.get('cards') or []
        ok_d = bool(x.get('markerPressed') and dr and dr.get('rows'))
        if ok_d:
            fin = [r_ for r_ in dr['rows'] if r_[0] == 'finite']
            eng = dr['engine']
            rep_ok = len(fin) == len(dr['rows']) == dr['K'] == 500 and q_inv([r_[1] for r_ in fin], 0.025) == eng['lo'] and q_inv([r_[1] for r_ in fin], 0.975) == eng['hi']
            ident = all(r_[2] is not None and r_[2] + r_[3] == r_[4] for r_ in fin)
            chk = {}
            for lab_, col, fmt_ in (('TRAINING EVENTS (POSITIVES)', 2, 0), ('TRAINING NON-EVENTS', 3, 0), ('EPV ACHIEVED', 5, 1)):
                c_ = card(ac, lab_); lt_ = lim_txt(c_); vals = [r_[col] for r_ in fin]
                ql, qh = q_inv(vals, 0.025), q_inv(vals, 0.975)
                want_ = (('%.1f' % ql, '%.1f' % qh) if fmt_ else (str(int(round(ql))), str(int(round(qh)))))
                v_ = float(decs((c_ or {}).get('value'))[0].replace(',', '')) if c_ and decs(c_.get('value')) else None
                chk[lab_] = {'printed': lt_, 'own_quantiles': [ql, qh], 'equal': lt_ == want_, 'holds_value': bool(lt_ and v_ is not None and float(lt_[0]) <= v_ <= float(lt_[1]))}
            ok_d = rep_ok and ident and all(v['equal'] and v['holds_value'] for v in chk.values())
            draw_checks.append({'design': tag, 'reproduction_equals_engine': rep_ok, 'events_plus_nonevents_every_draw': ident, 'cards': chk})
        if not ok_d: fails['own_draw_intervals'].append(tag)
        lt, le, ln, lp = lim(card(ac, 'TRAINING PATIENTS')), lim(card(ac, 'TRAINING EVENTS (POSITIVES)')), lim(card(ac, 'TRAINING NON-EVENTS')), lim_txt(card(ac, 'EPV ACHIEVED'))
        rows_.append([PL[x['phase']], DES[x['design']], TERM[bind], fmt(T), '%s + %s' % (fmt(E), fmt(N)), mc['value'], ('%s to %s' % (fmt(lt[0]), fmt(lt[1]))) if lt else '',
                      ('%s to %s' % (fmt(le[0]), fmt(le[1]))) if le else '', ('%s to %s' % (fmt(ln[0]), fmt(ln[1]))) if ln else '', ('%s to %s' % lp) if lp else ''])
    out.append('### Prognostic training: the Results cards (10 predictor parameters)\n')
    out.append('| Phase | Design | Term that sets the training set | Total, patients | Events observed after censoring + non-events | Min total events card (floor ⇝ events observed after censoring) | Total, 95% planning interval | Events, interval | Non-events, interval | EPV achieved, interval |\n|---|---|---|---:|---:|---:|---:|---:|---:|---:|')
    for r_ in rows_:
        out.append('| ' + ' | '.join(r_) + ' |')
    out.append('')
    out.append('Intervals as the cards print them after the marker of the Total was pressed (500 draws, seed 42). Checks (each over %d designs): "Min total events" card shows the events floor and names the term that sets the training set, %d failures; events + non-events = Total with the same numbers in the unit line of the Total, %d; per-stratum table (observed events after censoring, nearest whole event, total = events card, equal observed events per stratum under enriched sampling), %d; the events, non-events and EPV achieved intervals are the quantiles of their own quantity over the reproduced draws and hold their values, and events + non-events = the training set in every draw, %d. Source: `results/prognostic-training-cards.json`.\n'
               % (len(pcd), len(fails['min_events_card']), len(fails['events_plus_nonevents']), len(fails['per_stratum_table']), len(fails['own_draw_intervals'])))
    # the line below the non-events card, before and after the marker is pressed: which rule of the card's interval it names (after the
    # marker the card shows the percentiles of the non-events over the draws; before it, the quick estimate, the Total's limits less the events)
    subs_b = [((card((x.get('before') or {}).get('cards'), 'TRAINING NON-EVENTS') or {}).get('sub') or '') for x in pcd]
    subs_a = [((card((x.get('after') or {}).get('cards'), 'TRAINING NON-EVENTS') or {}).get('sub') or '') for x in pcd]
    r_pct = 'interval: its percentiles over the planning draws'
    r_tle = "the Total's limits less the events"
    H['nonevents_sub'] = {'designs': len(pcd), 'texts_before': sorted(set(subs_b)), 'texts_after': sorted(set(subs_a)),
                          'after_names_percentiles': sum(1 for t_ in subs_a if r_pct in t_), 'before_names_percentiles': sum(1 for t_ in subs_b if r_pct in t_),
                          'after_names_total_less_events': sum(1 for t_ in subs_a if r_tle in t_), 'same_before_and_after': sum(1 for u_, v_ in zip(subs_b, subs_a) if u_ == v_)}
    H['prognostic_training_cards'] = {'designs': len(pcd), 'failures': fails, 'bindings': {b_: sum(1 for x in pcd if x['before']['n_train_binding'] == b_) for b_ in ('epv', 'riley', 'lc')},
                                      'rows': rows_, 'censoring_per_stratum': cper_obs, 'draw_checks': draw_checks, 'build_sha256': sorted(set(x['buildSha256'] for x in pcd))}
# ---- aim 5: the events a training set of the planned size observes (amendment of 2026-11-26) ---------------------------------------
SIMF = os.path.join(HERE, 'results', 'observed-events-sim.csv')
if os.path.exists(SIMF):
    sm = rd('results/observed-events-sim.csv'); sj = json.load(open(os.path.join(HERE, 'results', 'observed-events-sim.json'), encoding='utf-8'))
    m1 = [r for r in sm if r['mechanism'] == '1']; m2 = [r for r in sm if r['mechanism'] == '2']
    fl_ = lambda r, k: float(r[k])
    need(len(m1) == len(m2) == sj['designs'], 'aim 5: one row per design and mechanism')
    bad_e = [r['id'] for r in m1 if r['expected_meets_floor'] != 'TRUE']; bad_s = [r['id'] for r in m1 if r['sim_mean_within_3mcse'] != 'TRUE']
    bad_s2 = [r['id'] for r in m2 if r['sim_mean_within_3mcse'] != 'TRUE']
    by_id2 = {r['id']: r for r in m2}
    flo = [r for r in m1 if r['set_by'] == 'epv']
    P = lambda r: '%.3f; %.3f (%.3f)' % (fl_(r, 'exact_P_reach_floor'), fl_(r, 'sim_P_reach_floor'), fl_(r, 'mcse_P'))
    out.append('### Aim 5. The events that a training set of the planned size observes, against the events floor\n')
    out.append('| Design | Sampling | Set by | Total, patients | Floor: effective events (observed events needed) | Expected observed events (exact) | Expected effective events: exact; simulated (MCSE) | P(reach the floor), mechanism 1: exact; simulated (MCSE) | P(reach the floor), mechanism 2: exact; simulated (MCSE) | 2.5th percentile of EPV achieved, mechanism 1 |\n|---|---|---|---:|---:|---:|---:|---:|---:|---:|')
    show = [r for r in m1 if r['phase'] == 'training-wsi' and (r['source'] == 'cards' or r['design'] in ('F', 'G'))]
    for r in show:
        r2 = by_id2[r['id']]
        dsg = DES.get(r['design'], None) if r['source'] == 'cards' else re.sub(r'^[A-G] [^:]*: ', '', r['note'])
        if r['source'] == 'grid' and r['design'] == 'F': dsg = '%s events per parameter' % fmt(r['events_per_parameter'])
        out.append('| %s | %s | %s | %s | %s (%s) | %s | %s; %s (%.2f) | %s | %s | %s |' % (dsg, r['sampling'], TERM.get(r['set_by'], r['set_by']), fmt(r['total']), fmt(r['floor_effective_events']), fmt(r['threshold_observed_events']),
            '{:,.1f}'.format(fl_(r, 'exact_expected_observed')), '{:,.2f}'.format(fl_(r, 'exact_expected_effective')), '{:,.2f}'.format(fl_(r, 'sim_mean_effective')), fl_(r, 'mcse_mean_effective'), P(r), P(r2), '{:,.1f}'.format(fl_(r, 'exact_p025_epv'))))
    out.append('')
    s9 = sj['size_for_probability_0.90']; ck = sj['mechanism2_patient_level_check']
    out.append('Rows: the whole-slide training phase (the other phases give the same plans wherever the events floor or the Riley criteria set them; every design of every phase is in `results/observed-events-sim.csv`). Mechanism 1: the page\'s planning model, each patient observes an event by the horizon with probability π_g (1 − c_g); mechanism 2: exponential event and censoring times, the censoring rate set so that a fraction c_g of patients is censored before the horizon without the event. %s simulated training sets per design and mechanism; MCSE, Monte Carlo standard error; exact values by convolution of the per-stratum binomial distributions (numerical tolerance). Where the events floor sets the training set the probability of reaching it is %.3f to %.3f under mechanism 1 and %.3f to %.3f under mechanism 2 (exact, %d designs; with no censoring the two mechanisms coincide). Under mechanism 1, %s patients (%.3f times the plan) reach the floor with probability %.3f for the page defaults, and %s (%.3f times) under natural sampling at 20 events per parameter. Patient-level check of mechanism 2 at the defaults (%s training sets): %.1f observed events against the closed form %.1f (MCSE %.1f). Criteria (mechanism 1, %d designs): expected effective events below the floor, %d; simulated mean more than 3 MCSE from the exact expectation, %d (mechanism 2: %d). Source: `results/observed-events-sim.csv`, `results/observed-events-sim.json`.\n'
               % (fmt(sj['B']), min(fl_(r, 'exact_P_reach_floor') for r in flo), max(fl_(r, 'exact_P_reach_floor') for r in flo), min(fl_(by_id2[r['id']], 'exact_P_reach_floor') for r in flo), max(fl_(by_id2[r['id']], 'exact_P_reach_floor') for r in flo), len(flo),
                  fmt(s9['enriched_defaults']['total']), s9['enriched_defaults']['ratio'], s9['enriched_defaults']['P'], fmt(s9['natural_20_events_per_parameter']['total']), s9['natural_20_events_per_parameter']['ratio'],
                  fmt(ck['training_sets']), ck['simulated_mean_observed'], ck['closed_form_expected_observed'], ck['mcse'], len(m1), len(bad_e), len(bad_s), len(bad_s2)))
    dflt1 = [r for r in m1 if r['source'] == 'cards' and r['design'] == 'defaults' and r['phase'] == 'training-wsi'][0]
    H['observed_events_sim'] = {'designs': len(m1), 'B': sj['B'], 'expected_below_floor': bad_e, 'sim_mean_outside_3mcse': bad_s, 'sim_mean_outside_3mcse_mechanism2': bad_s2,
        'floor_sets_size_designs': len(flo), 'P_range_floor_sets_size_m1': [min(fl_(r, 'exact_P_reach_floor') for r in flo), max(fl_(r, 'exact_P_reach_floor') for r in flo)],
        'P_range_floor_sets_size_m2': [min(fl_(by_id2[r['id']], 'exact_P_reach_floor') for r in flo), max(fl_(by_id2[r['id']], 'exact_P_reach_floor') for r in flo)],
        'P_range_floor_sets_size_m2_censored': [min(fl_(by_id2[r['id']], 'exact_P_reach_floor') for r in flo if max(float(v) for v in r['censoring'].split(';')) > 0), max(fl_(by_id2[r['id']], 'exact_P_reach_floor') for r in flo if max(float(v) for v in r['censoring'].split(';')) > 0)],
        'floor_sets_size_uncensored_designs': sum(1 for r in flo if max(float(v) for v in r['censoring'].split(';')) == 0),
        'P_range_floor_not_binding_m1': [min([fl_(r, 'exact_P_reach_floor') for r in m1 if r['set_by'] != 'epv'] or [float('nan')]), max([fl_(r, 'exact_P_reach_floor') for r in m1 if r['set_by'] != 'epv'] or [float('nan')])],
        'defaults': {k: dflt1[k] for k in ('total', 'floor_effective_events', 'threshold_observed_events', 'exact_expected_observed', 'exact_expected_effective', 'sim_mean_effective', 'mcse_mean_effective', 'exact_P_reach_floor', 'sim_P_reach_floor', 'mcse_P', 'exact_p025_epv', 'sim_p025_epv')},
        'defaults_m2': {k: by_id2[dflt1['id']][k] for k in ('exact_expected_observed', 'exact_expected_effective', 'exact_P_reach_floor', 'sim_P_reach_floor', 'mcse_P', 'exact_p025_epv')},
        'size_0.90': s9, 'mechanism2_check': ck}
open(os.path.join(HERE, 'results', 'tables.md'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
json.dump(H, open(os.path.join(HERE, 'results', 'headline-numbers.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print('wrote results/tables.md and results/headline-numbers.json')
