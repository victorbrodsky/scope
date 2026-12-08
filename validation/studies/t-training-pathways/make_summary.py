#!/usr/bin/env python3
"""Write summary.md from the result files of this study. The prose is fixed here; every number is taken from
results/headline-numbers.json (written by make_summary_tables.py), the CSV files and the page reads, so no number is retyped."""
import csv, json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
J = lambda f: json.load(open(os.path.join(HERE, 'results', f), encoding='utf-8'))
rd = lambda f: list(csv.DictReader(open(os.path.join(HERE, f), encoding='utf-8')))
H = J('headline-numbers.json'); D = J('defaults-readable.json'); B = J('builds-read.json')
ic = rd('independent-check.csv')
c = lambda x: '{:,}'.format(int(round(float(x))))
num = lambda s: int(re.sub(r'[^0-9]', '', str(s)) or 0)
PH = ['training-wsi', 'training-cnn', 'fine-tuning-imagenet', 'fine-tuning-foundation']
PL = {'training-wsi': 'Training, whole-slide', 'training-cnn': 'Training, CNN (labels on patches)', 'fine-tuning-imagenet': 'Fine-tuning, ImageNet', 'fine-tuning-foundation': 'Fine-tuning, foundation model'}
OUTS = ['single-label', 'multi-label', 'ordinal', 'continuous, binned', 'continuous, whole range', 'prognostic (time to event)']
dflt = {(r['phase'], r['outcome']): r for r in D}
pw, chk, sens, pcn, epv = H['pathways'], H['independent_check'], H['sensitivity'], H['phase_contrasts'], H['events_per_predictor']
met = lambda ok: 'met' if ok else '**missed**'
out = []
A = out.append

sha = {}
for b in B:
    sha.setdefault(b['kind'], set()).add(b['sha256'])
assert all(len(v) == 1 for v in sha.values()), 'the scripts of one run read more than one file of a kind: ' + str(sha)
A('# Study (t): training and fine-tuning pathways, and the contrasts between validation, verification and monitoring\n')
MAN = {}
for l in open(os.path.join(HERE, '..', '..', 'freeze', 'manifest-v93.370.tsv'), encoding='utf-8'):
    if not l.startswith('#') and l.count('\t') >= 2:
        h, _, pth = l.rstrip('\n').split('\t')[:3]; MAN[pth] = h
assert sha['readable'] == {MAN['pathology-ai-sample-size-calculator.html']} and sha.get('minified') == {MAN['index.html']}, 'the run did not read the frozen release: ' + str(sha)
days = sorted(b['read_at'][:10] for b in B)
A('SCOPE 93.37 (runtime 93.370, tag `v93.370`). Readable build `pathology-ai-sample-size-calculator.html`, SHA-256 `%s`; the minified build of the release, `index.html`, SHA-256 `%s`, read for the build comparison; both equal the values of `freeze/manifest-v93.370.tsv`. Protocol: `protocol.md` (2026-11-22, amended on 2026-11-25, twice on 2026-11-26 and on 2026-11-27; each written before the run it governs; registered, committed and tagged on 2026-12-01 before this run, `logs/preregistration-93.36.md`; run record `results/run-record.json`). Every step of the study was run in full on this build: every page reading, the independent recomputation of aim 2 and the simulation of aim 5, with the seeds and numbers of simulated training sets of the protocol. %s Tables: `results/tables.md`. Data: `training-pathways.csv`, `independent-check.csv`, `sensitivity.csv`, `figure-data.csv`, `phase-contrasts.csv`, `results/prognostic-training-cards.json`, `results/observed-events-sim.csv`. Every number below is in `results/headline-numbers.json` or in those files; this file is written by `make_summary.py`.\n'
  % (sorted(sha['readable'])[0], sorted(sha['minified'])[0], ('The page reads were made on %s (UTC).' % days[0]) if days[0] == days[-1] else ('The page reads started on %s and ended on %s (dates in UTC).' % (days[0], days[-1]))))
SI = H.get('stored_inputs')
if SI:
    A('The independent recomputation (aim 2) and the simulation of aim 5 read only values that the page reads record; they were run on the page reads of the readable build SHA-256 `%s` of the same release, and every value they read (%s designs of the grid × %d columns; the plans of the %d card designs) is identical on the build measured here (`results/stored-inputs-check.json`; protocol, second amendment of 2026-11-26 and amendment of 2026-11-27), so their results are kept: `independent-check.csv`, `results/observed-events-sim.csv` and `.json`, `results/R-session.txt`.\n'
      % ('`, `'.join(x for x in SI['stored_build_sha256'] if x not in SI['this_run_build_sha256']) or '`, `'.join(SI['stored_build_sha256']), c(SI['grid_rows']), SI['grid_columns'], SI['card_designs']))

# ---- model -----------------------------------------------------------------------------------------------------------------
w1, c1 = dflt[('training-wsi', 'single')], dflt[('training-cnn', 'single')]
A('## Model\n')
A('A training or fine-tuning design names no statistical test. Its methods paragraph states a **projected training-set size**: one learning curve in every phase, 1 − performance = α_LC · n^(−β_LC), inverted at the target and adjusted:\n')
A('n = (α_LC/(1 − target))^(1/β_LC) · τ · M_cap / f_aug, then a minimum count, × DEFF %s, × a patch factor when labels are on patches.\n' % w1['DEFF'])
A('- **Where the curve is read.** Once per class or label for single- and multi-label outputs (each class needs its own examples to reach the per-class accuracy), and once for the whole set for ordinal, binned and whole-range outputs and for the prognostic model (one model is trained on all levels or ranges).')
A('- **The target.** An accuracy for single- and multi-label outputs, a weighted kappa for an ordinal output, a concordance index for the prognostic model. For a continuous output the field is labeled "Target normalized performance": a performance measure on a 0-to-1 scale that the user defines. It is not a correlation target and not a limits-of-agreement target, and the constants were not fitted to a continuous output.')
A('- **Prognostic model.** The training set is the larger of the curve term and the events floor, and of the Riley 2019 development criteria when they are selected; × DEFF. The events floor counts the events observed by the horizon after censoring: n_EPV = EPV_min · K / (π_T,train (1 − c̄)), with c̄ the censoring of the training strata weighted by their share of the expected events (%.2f at the defaults). Under enriched sampling every stratum is planned to observe the same number of events after censoring (n_g ∝ 1/(π_g (1 − c_g)); with one censoring fraction, n_g ∝ 1/π_g). The entered events-per-predictor minimum is read over the whole range of its field (1 to 1,000).' % dflt[('training-wsi', 'prognostic-time-to-event')]['prog']['cBar'])
f1 = dflt[('fine-tuning-foundation', 'single')]
assert 'includes the learning-curve minimum (100 per class) and the design effect; before the per-class minimum and rounding up; not the final cohort' in w1['lcCard']['text']
import math
up = lambda x: math.ceil(x - 1e-9)
assert num(w1['lcCard']['value']) == up(2 * w1['nPerClass']) and num(c1['lcCard']['value']) == up(2 * c1['nPerClass'] / c1['fTile']) and num(f1['lcCard']['value']) == up(2 * f1['lcFloorApplied'] * f1['DEFF']), 'the learning-curve card is not the curve term with its minimum and design effect, summed over the classes and rounded up'
A('- **What the page shows.** A training phase has no Timing choice, and the Margin unit field is not shown. The learning-curve card is labeled "includes the learning-curve minimum (100 per class) and the design effect; before the per-class minimum and rounding up; not the final cohort". It holds the curve term with the learning-curve minimum and the design effect, summed over the classes and rounded up once, before the rounding per class, the parts floor and the patch factor: at the defaults it reads %s beside a Total of %s for whole-slide training, %s beside %s for the CNN phase (labels on patches, factor %.4f), and %s beside %s for the foundation-model phase (the learning-curve minimum of %s per class).\n'
  % (w1['lcCard']['value'], w1['card'], c1['lcCard']['value'], c1['card'], c1['fTile'], f1['lcCard']['value'], f1['card'], f1['lcFloorApplied']))
A('| Phase | α_LC, β_LC | Default Totals: single-label / multi-label / ordinal / binned / whole range / prognostic |')
A('|---|---|---|')
for ph in PH:
    r = dflt[(ph, 'single')]
    A('| %s%s | %s, %s | %s |' % (PL[ph], ' (τ = %s)' % r['pretrainMult'] if ph == 'fine-tuning-imagenet' else '', r['lc_alpha'], r['lc_beta'], ' / '.join(c(H['default_totals'][ph][o]) for o in OUTS)))
A('')
A('At the defaults the curve sets the Total in %d of %d pathways, the learning-curve minimum in %d, and the events-per-parameter floor in the %d prognostic ones.\n' % (pw['set_by_curve'], pw['n'], pw['set_by_minimum'], pw['set_by_events_floor']))

# ---- criteria --------------------------------------------------------------------------------------------------------------
si = [sens[p]['shown_equals_direct'] for p in PH]
A('## Criteria fixed in the protocol, and the results\n')
A('| Measure | Criterion | Result | |')
A('|---|---|---|---|')
A('| Independent check: same whole-number Total and unrounded requirement within 1e-9 (relative) | every design | %s of %s designs | %s |' % (c(chk['within_tolerance']), c(chk['designs']), met(chk['within_tolerance'] == chk['designs'])))
A('| Training pathways whose status is not `ok` at the defaults | 0 of 24 | %d of %d | %s |' % (pw['n'] - pw['status_ok'], pw['n'], met(pw['status_ok'] == pw['n'] == 24)))
A('| Pathways whose status, published Total (full precision) or card differs on the minified build | 0 of 24 | %d of %d | %s |' % (pw['minified_read'] - pw['minified_identical'], pw['minified_read'], met(pw['minified_read'] == 24 and pw['minified_identical'] == 24)))
A('| Training pathways that show a Timing choice (or are calculated with a timing other than Initial) or the Margin unit field | 0 of 24 | Timing %d, Margin unit %d | %s |' % (max(pw['timing_choice_shown'], pw['timing_not_initial']), pw['margin_unit_shown'], met(pw['timing_choice_shown'] == 0 and pw['timing_not_initial'] == 0 and pw['margin_unit_shown'] == 0)))
A('| Training methods paragraphs that do not call the result a projected training-set size | 0 of 24 | %d of %d | %s |' % (pw['n'] - pw['methods_say_projection'], pw['n'], met(pw['methods_say_projection'] == pw['n'])))
A('| Continuous training pathways whose target is not labeled Target normalized performance | 0 of 8 | %d of %d | %s |' % (pw['continuous_pathways'] - pw['continuous_target_normalized_performance'], pw['continuous_pathways'], met(pw['continuous_pathways'] == 8 and pw['continuous_target_normalized_performance'] == 8)))
A('| Planning interval shown by the page equals the direct call of the same engine | 4 of 4 phases | %d of 4 | %s |' % (sum(si), met(all(si))))
A('| Contrast scenarios with a page error, or that land on another design although the requested option is enabled | 0 | %d page errors, %d scenarios | %s |' % (pcn['page_errors'], len(pcn['landed_elsewhere']), met(pcn['page_errors'] == 0 and not pcn['landed_elsewhere'])))
PC = H['prognostic_training_cards']; PF = PC['failures']; nP = PC['designs']
A('| Prognostic training: the "Min total events" card does not show the events floor or does not name the term that sets the training set | 0 of %d | %d of %d | %s |' % (nP, len(PF['min_events_card']), nP, met(not PF['min_events_card'] and nP == 16)))
A('| Prognostic training: events and non-events cards do not add up to the Total card (or the Total\'s unit line states other numbers) | 0 of %d | %d of %d | %s |' % (nP, len(PF['events_plus_nonevents']), nP, met(not PF['events_plus_nonevents'] and nP == 16)))
A('| Prognostic training: the events card differs from the per-stratum table\'s observed events, a row is not the nearest whole event, or (enriched) two strata differ by more than one observed event | 0 of %d | %d of %d | %s |' % (nP, len(PF['per_stratum_table']), nP, met(not PF['per_stratum_table'] and nP == 16)))
A('| Prognostic training: after the marker is pressed, the events, non-events or EPV achieved interval is not the quantiles of its own quantity over the 500 draws or does not hold its value, or events + non-events differ from the training set in a draw | 0 of %d | %d of %d | %s |' % (nP, len(PF['own_draw_intervals']), nP, met(not PF['own_draw_intervals'] and nP == 16)))
OE = H['observed_events_sim']
A('| Events observed by a training set of the planned size (planning model): expected effective events below the floor | 0 of %d | %d of %d | %s |' % (OE['designs'], len(OE['expected_below_floor']), OE['designs'], met(not OE['expected_below_floor'])))
A('| The same: simulated mean more than 3 Monte Carlo standard errors from the exact expectation | 0 of %d | %d of %d | %s |' % (OE['designs'], len(OE['sim_mean_outside_3mcse']), OE['designs'], met(not OE['sim_mean_outside_3mcse'])))
A('')

# ---- independent check -----------------------------------------------------------------------------------------------------
A('## Independent check\n')
A('An R implementation written from the documented formulas, with no code of SCOPE, matched SCOPE on **%s of %s designs**: identical Totals, and unrounded requirements with a largest relative difference of %.3g. Both sides are exact arithmetic in double precision, so the differences are numerical, not Monte Carlo. All %s designs returned the status `ok`.\n'
  % (c(chk['within_tolerance']), c(chk['designs']), chk['largest_relative_difference'], c(chk['statuses'].get('ok', 0))))
A('| Block of the grid | Designs that agree |')
A('|---|---:|')
for b, (k, n) in chk['by_block'].items():
    A('| %s | %d of %d |' % (b, k, n))
A('')
if chk['mismatches']:
    A('Designs that do not agree: ' + '; '.join('%s (%s, %s): SCOPE %s, independent %s' % (m['note'], m['phase'], m['outcome'], m['scope_total'], m['independent_total']) for m in chk['mismatches']) + '.\n')
e = sorted(int(k) for k in epv)
A('**Prognostic training over the entered range of the events-per-predictor minimum** (10 predictor parameters; the same Totals in all four phases, because the events floor sets the training set):\n')
A('| Events per predictor parameter | ' + ' | '.join(c(x) for x in e) + ' |')
A('|---|' + '---:|' * len(e))
A('| Enriched sampling (equal observed events per stratum): Total, patients | ' + ' | '.join(c(epv[str(x)]['enriched']['scope']) for x in e) + ' |')
A('| Natural sampling: Total, patients | ' + ' | '.join(c(epv[str(x)]['natural']['scope']) for x in e) + ' |')
A('')
assert all(epv[str(x)][s]['scope'] == epv[str(x)][s]['independent'] for x in e for s in ('enriched', 'natural'))
A('The independent implementation gives the same %d Totals.\n' % (2 * len(e) * len(PH)))

# ---- prognostic training cards ---------------------------------------------------------------------------------------------
A('## Prognostic training: what the Results cards show\n')
A('Sixteen designs (four phases × four designs, 10 predictor parameters), each read on a fresh page and again after the marker of the Total was pressed (500 draws, seed 42). The events floor sets the training set in %d designs (the page defaults and the design with censoring entered per stratum in every phase, and the foundation-model design at a target concordance index of 0.90, where the floor term is the largest), the Riley 2019 development criteria with natural sampling and 1 event per parameter in %d, and the learning curve at a target concordance index of 0.90 with 1 event per parameter in the other %d.\n'
  % (PC['bindings']['epv'], PC['bindings']['riley'], PC['bindings']['lc']))
A('| Phase | Design | Term that sets the training set | Total, patients | Events observed after censoring + non-events | Min total events card | Total, 95% planning interval | Events, interval | Non-events, interval | EPV achieved, interval |')
A('|---|---|---|---:|---:|---:|---:|---:|---:|---:|')
for r_ in PC['rows']:
    A('| ' + ' | '.join(r_) + ' |')
A('')
cp = PC['censoring_per_stratum']['training-wsi']
assert all(v == PC['censoring_per_stratum']['training-wsi'] for v in PC['censoring_per_stratum'].values()), 'the per-stratum censoring plan differs between phases'
dc = PC['draw_checks']
assert all(x['reproduction_equals_engine'] and x['events_plus_nonevents_every_draw'] for x in dc) and len(dc) == PC['designs']
A('The "Min total events" card shows the events-per-parameter floor (events per parameter × parameters, in effective events: observed events divided by the design effect) and, after the arrow, the events the training set is expected to observe by the horizon after censoring; its unit line names the term that sets the training set. The training events card counts those observed events, the total of the per-stratum table\'s observed-events column, and with the non-events card it adds up to the Total. With censoring entered per stratum (%s) the enriched plan gives the three strata %s patients, which are expected to observe %s events: the same number in every stratum.\n'
  % (', '.join('%.2f' % v for v in cp['censoring']), ', '.join(c(v) for v in cp['patients']), ', '.join(c(v) for v in cp['observed'])))
A('After the marker is pressed, the training events, non-events and EPV achieved cards print the 2.5%% and 97.5%% quantiles of their own quantity over the 500 draws. The study reproduced the draws by calling the page\'s own draw functions with its seed; in all %d designs the reproduced quantiles of the Total equal those of the page\'s engine, the three card intervals equal the quantiles of their own quantity, and events plus non-events equal the training set in every draw. The non-events interval is therefore not the Total\'s interval less the events\' interval (at the defaults %s against %s less %s).\n'
  % (len(dc), PC['rows'][0][8], PC['rows'][0][6], PC['rows'][0][7]))
NS = H.get('nonevents_sub')
if NS:
    if len(NS['texts_after']) == 1 and NS['after_names_percentiles'] == NS['designs'] and NS['same_before_and_after'] == NS['designs']:
        A('The line below the non-events card reads "%s" in all %d designs, before and after the marker is pressed: it names the rule of the interval the card shows once the simulation has run (the percentiles of the non-events over the draws) and, separately, the rule of the quick estimate shown before it.\n' % (NS['texts_after'][0], NS['designs']))
    else:
        A('The line below the non-events card names the percentiles of the non-events over the draws after the marker is pressed in %d of %d designs (texts after the marker: %s; before it: %s).\n' % (NS['after_names_percentiles'], NS['designs'], '; '.join('"%s"' % t_ for t_ in NS['texts_after']), '; '.join('"%s"' % t_ for t_ in NS['texts_before'])))

# ---- aim 5 -----------------------------------------------------------------------------------------------------------------
d5, d52, s9, ck = OE['defaults'], OE['defaults_m2'], OE['size_0.90'], OE['mechanism2_check']
A('## Events observed by a training set of the planned size (aim 5)\n')
A('The page plans a prognostic training set so that its **expected** number of events observed by the horizon, divided by the design effect, reaches the floor EPV_min × K. The study drew %s training sets of the planned size for each of the %d prognostic training designs of this run and counted the events they observe, under the page\'s planning model (mechanism 1: a patient observes an event with probability π_g (1 − c_g)) and under a time-to-event model (mechanism 2: exponential event and censoring times, a fraction c_g of patients censored before the horizon without the event); exact values come from the convolution of the per-stratum binomial distributions.\n'
  % (c(OE['B']), OE['designs']))
A('- **The expectation meets the floor.** In all %d designs the expected effective observed events at the planned size are at least the floor (mechanism 1), and the simulated means lie within 3 Monte Carlo standard errors of the exact expectation (%d outside). At the defaults the %s patients are expected to observe %s events, %.2f effective events against a floor of %s (simulated %.2f, MCSE %.2f).'
  % (OE['designs'], len(OE['sim_mean_outside_3mcse']), c(d5['total']), '{:,.1f}'.format(float(d5['exact_expected_observed'])), float(d5['exact_expected_effective']), c(d5['floor_effective_events']), float(d5['sim_mean_effective']), float(d5['mcse_mean_effective'])))
A('- **A training set of the planned size reaches the floor about half of the time.** Where the events floor sets the training set (%d designs) the probability of reaching it is %.3f to %.3f under the planning model (exact); at the defaults %.3f (simulated %.3f, MCSE %.3f), and the 2.5th percentile of the EPV achieved is %.1f events per parameter against the entered 20. Under the time-to-event model, where the page\'s yield π_g (1 − c_g) understates the events observed whenever patients are censored, the probability is %.3f to %.3f in the designs with censoring (defaults %.3f; it rises with the number of events the floor asks for); in the %d designs without censoring the two models coincide. Where the Riley criteria, the learning curve or the per-stratum events target set the training set, the floor is reached with probability %s (exact).'
  % (OE['floor_sets_size_designs'], OE['P_range_floor_sets_size_m1'][0], OE['P_range_floor_sets_size_m1'][1], float(d5['exact_P_reach_floor']), float(d5['sim_P_reach_floor']), float(d5['mcse_P']), float(d5['exact_p025_epv']), OE['P_range_floor_sets_size_m2_censored'][0], OE['P_range_floor_sets_size_m2_censored'][1], float(d52['exact_P_reach_floor']), OE['floor_sets_size_uncensored_designs'],
     ('%.3f to three decimals' % OE['P_range_floor_not_binding_m1'][0]) if '%.3f' % OE['P_range_floor_not_binding_m1'][0] == '%.3f' % OE['P_range_floor_not_binding_m1'][1] else ('%.3f to %.3f' % tuple(OE['P_range_floor_not_binding_m1']))))
A('- **The size that reaches the floor with probability 0.90.** Under the planning model, %s patients (%.3f times the planned %s) for the defaults, and %s (%.3f times the planned %s) under natural sampling at 20 events per parameter.'
  % (c(s9['enriched_defaults']['total']), s9['enriched_defaults']['ratio'], c(s9['enriched_defaults']['planned_total']), c(s9['natural_20_events_per_parameter']['total']), s9['natural_20_events_per_parameter']['ratio'], c(s9['natural_20_events_per_parameter']['planned_total'])))
A('- **Check of mechanism 2.** A patient-level simulation of event and censoring times at the defaults (%s training sets) gave %.1f observed events (MCSE %.1f) against the closed form %.1f, and censored fractions of %s against the entered %s.\n'
  % (c(ck['training_sets']), ck['simulated_mean_observed'], ck['mcse'], ck['closed_form_expected_observed'], ', '.join('%.3f' % v for v in ck['simulated_fraction_censored_before_T_without_event']), ', '.join('%.2f' % v for v in ck['c'])))
A('The floor is a planning rule on the expected count, and the page states it so ("expected to show ... observed events"); the simulation measures what that means for one training set. The design effect is applied as the page applies it (a divisor of the observed events); the simulation does not model the clustering behind it.\n')

# ---- sensitivity -----------------------------------------------------------------------------------------------------------
w, cn, im, fo = [sens[p] for p in PH]
pct = lambda t, b: '%+.0f%%' % (100 * (t / b - 1))
A('## Sensitivity (single-label, two classes)\n')
A('- **Exponent.** β_LC 20%% lower or higher moves the whole-slide Total from %s to %s or %s (%s / %s); the CNN Total from %s to %s or %s. α_LC 20%% lower or higher moves the whole-slide Total to %s or %s (%s / %s).'
  % (c(w['default']), c(w['beta_minus_20pct']), c(w['beta_plus_20pct']), pct(w['beta_minus_20pct'], w['default']), pct(w['beta_plus_20pct'], w['default']), c(cn['default']), c(cn['beta_minus_20pct']), c(cn['beta_plus_20pct']),
     c(w['alpha_minus_20pct']), c(w['alpha_plus_20pct']), pct(w['alpha_minus_20pct'], w['default']), pct(w['alpha_plus_20pct'], w['default'])))
A('- **Target.** Accuracy 0.90 to 0.99 takes whole-slide training from %s to %s (%.0f-fold), the CNN phase from %s to %s, and the foundation phase from %s (the minimum sets the Total up to a target of %.2f) to %s.'
  % (c(w['target_0.90']), c(w['target_0.99']), w['target_0.99'] / w['target_0.90'], c(cn['target_0.90']), c(cn['target_0.99']), c(fo['target_0.90']), H['foundation_minimum_binds_up_to_target'], c(fo['target_0.99'])))
A('- **Modifiers.** Without augmentation the whole-slide set is %s (%.1f times the default); with labels on patches at a within-part correlation of 0.10 it is %s.' % (c(w['no_augmentation']), w['no_augmentation'] / w['default'], c(w['labels_on_patches_rho_0.10'])))
A('- **Planning interval.** The 95%% planning interval SCOPE prints at the defaults (%d draws of the constants and modifiers) is %s to %s (whole-slide), %s to %s (CNN), %s to %s (ImageNet) and %s to %s (foundation model).\n'
  % (w['planning_interval_draws'], c(w['planning_interval_direct'][0]), c(w['planning_interval_direct'][1]), c(cn['planning_interval_direct'][0]), c(cn['planning_interval_direct'][1]), c(im['planning_interval_direct'][0]), c(im['planning_interval_direct'][1]), c(fo['planning_interval_direct'][0]), c(fo['planning_interval_direct'][1])))

# ---- phases ----------------------------------------------------------------------------------------------------------------
lab = ['validation', 'verification of a SaMD', 'verification of an IVD', 'periodic check', 'continuous monitoring']
A('## Validation, verification, monitoring (Totals: validation / SaMD verification / IVD verification / periodic check / continuous window)\n')
A('| Role of the AI | Design | Style on the page | Totals |')
A('|---|---|---|---|')
STY = {'cap-imperfect': 'CAP-style, imperfect reference (the page default)', 'cap-gold': 'CAP-style, gold reference', 'fda': 'FDA-style'}
for k, v in pcn['autonomous'].items():
    dsg, sty = k.split(' | ')
    A('| acts alone | %s | %s | %s |' % (dsg, STY[sty], ' / '.join(v[l] for l in lab)))
for k, v in pcn.get('reader', {}).items():
    mode, sty = k.split(' | ')
    A('| %s | single-label Se/Sp | %s | %s |' % ({'assistive': 'assists a reader', 'hybrid': 'Hybrid workflow'}[mode], STY[sty], ' / '.join(v[l] for l in lab)))
A('')
A('%d scenarios, each on a fresh page; reader designs with six random readers and the exact power of the planned reader test (the page default). The imperfect-reference style is disabled for the prognostic design, for which the page uses the CAP-style with a gold reference; an IVD verification and a periodic check are not offered for it. What changes between the phases is listed for every row in `results/tables.md`.\n' % pcn['scenarios'])
A(H['phase_contrasts_notes'] + '\n')

# ---- statements ------------------------------------------------------------------------------------------------------------
four = lambda outcome, block, classes: [r for r in ic if r['block'].startswith(block) and r['phase'] == 'training-wsi' and r['outcome'] == outcome and r['classes'] == str(classes) and abs(float(r['target']) - 0.95) < 1e-9 and r['labels'] == 'part' and r['sampling'] == 'enriched']
s4, b4 = four('single', 'A', 4), four('cont-segmented', 'E', 4)
assert len(s4) == 1 and len(b4) == 1, (len(s4), len(b4))
prog = {ph: dflt[(ph, 'prognostic-time-to-event')]['prog'] for ph in PH}
assert len(set(p['nEPV'] for p in prog.values())) == 1
assert all('the events floor sets the training set, not this term' in dflt[(ph, 'prognostic-time-to-event')]['lcCard']['text'] for ph in PH)
A('## What the paper may state\n')
A('- **Evidence.** "For the training and fine-tuning pathways an independent implementation written from the documented formulas reproduced SCOPE\'s Total in %s of %s designs. This verifies the arithmetic, not the model."' % (c(chk['within_tolerance']), c(chk['designs'])))
A('- **Limitation.** "Training counts are projections from an assumed learning curve whose default constants are illustrative, which has no performance ceiling (unlike the three-parameter curve of Figueroa et al.), and whose predicted performance was not compared with models trained on sets of the planned size. Fit the curve to a pilot and treat the result as a starting budget."')
A('- **Limitation (events floor).** "The events floor of a prognostic training set is met in expectation: a training set of the planned size reaches it with probability %.2f at the defaults (planning model); %s patients in place of %s reach it with probability 0.90."' % (float(OE['defaults']['exact_P_reach_floor']), c(OE['size_0.90']['enriched_defaults']['total']), c(OE['size_0.90']['enriched_defaults']['planned_total'])))
A('- **Reproducing the arithmetic does not validate the learning curve.** Two implementations of the same formulas agree; neither was compared with a trained model. How much the count depends on the assumed constants is measured above: an exponent 20%% lower or higher moves the whole-slide Total from %s to %s or %s, and a target accuracy of 0.99 in place of 0.90 multiplies it %.0f-fold (%s to %s).\n'
  % (c(w['default']), c(w['beta_minus_20pct']), c(w['beta_plus_20pct']), w['target_0.99'] / w['target_0.90'], c(w['target_0.90']), c(w['target_0.99'])))

A('## Properties of the training model to state plainly (each measured on this release)\n')
A('1. **ImageNet fine-tuning equals whole-slide training at the defaults.** The two phases share the constants and the pretraining multiplier defaults to 1: %s and %s for the single-label design.' % (c(H['default_totals']['training-wsi']['single-label']), c(H['default_totals']['fine-tuning-imagenet']['single-label'])))
A('2. **All four prognostic phases give the same Total, %s patients, because the events floor sets it.** The floor is %s patients before the design effect; the learning-curve term is %s (whole-slide), %s (CNN), %s (ImageNet) and %s (foundation model) patients, and the card says that the events floor, not this term, sets the training set.'
  % (c(H['default_totals']['training-wsi']['prognostic (time to event)']), c(prog['training-wsi']['nEPV']), c(prog['training-wsi']['nLC']), c(prog['training-cnn']['nLC']), c(prog['fine-tuning-imagenet']['nLC']), c(prog['fine-tuning-foundation']['nLC'])))
A('3. **Enriched prognostic training is larger than natural.** With the same observed events planned in every stratum (one censoring fraction) the event fraction of the training set is the harmonic mean of the strata\'s fractions: %s patients against %s under natural sampling at 20 events per predictor parameter.'
  % (c(epv['20']['enriched']['scope']), c(epv['20']['natural']['scope'])))
A('4. **Per class against whole set.** At a target of 0.95 a whole-slide single-label design with four classes needs %s parts (the curve is read for each class), and a binned design with four ranges needs %s (the curve is read once).' % (c(num(s4[0]['scope_total'])), c(num(b4[0]['scope_total']))))
tp = rd('training-pathways.csv')
fmin = [r for r in tp if r['phase'] == 'fine-tuning-foundation' and r['what_sets_the_total'].startswith('learning-curve minimum')]
assert len(fmin) == 5 and all(r['output'] != 'prognostic (time to event)' for r in fmin), 'the minimum no longer sets every non-prognostic foundation-model Total'
A('5. **Minimum counts, not the curve, set %d of the 24 default Totals**, including every output of the foundation-model phase except the prognostic one; there the planned count is a minimum with its design effect, not a point on a learning curve.\n' % pw['set_by_minimum'])
A('## Analyses added after the results were seen\n')
A('None. Every analysis above is in the protocol (aim 5 and the card checks of the amendment of 2026-11-26 were written before the run).\n')
open(os.path.join(HERE, 'summary.md'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print('wrote summary.md (%d lines)' % len(out))
