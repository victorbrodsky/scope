#!/usr/bin/env python3
"""Build training-pathways.csv (aim 1) and phase-contrasts.csv (aim 4) from what the page returned.
Inputs: results/defaults-readable.json (the readable build, every pathway), results/defaults-minified.json (the minified build,
        when present), results/phase-contrasts.json.  Every number is the page's; the formula strings are the documented model."""
import csv, glob, json, math, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
R = lambda f: os.path.join(HERE, 'results', f)
PH = {'training-wsi': 'Training from scratch, whole-slide classification', 'training-cnn': 'Training from scratch, CNN on image patches',
      'fine-tuning-imagenet': 'Fine-tuning, ImageNet-pretrained network', 'fine-tuning-foundation': 'Fine-tuning, pathology foundation model'}
OUT = {'single': 'single-label', 'multi': 'multi-label', 'ordinal': 'ordinal', 'cont-segmented': 'continuous, binned', 'cont-correlation': 'continuous, whole range', 'prognostic-time-to-event': 'prognostic (time to event)'}
CORE = r"\left(\dfrac{\alpha_{LC}}{1-%s}\right)^{1/%s}\dfrac{\tau\,M_{\mathrm{cap}}}{f_{\mathrm{aug}}}"
F = {
 'single': r"n_{\mathrm{class}}=\max\!\left(n_{LC,\min},\," + CORE % (r"A_{\mathrm{target}}", r"\beta_{LC}") + r"\right)\mathrm{DEFF};\quad n^{*}_{\mathrm{class}}=\max\!\left(n_{\mathrm{floor}},\,n_{\mathrm{class}}\,f_{\mathrm{patch}}\right);\quad N=K\lceil n^{*}_{\mathrm{class}}\rceil\ \text{(enriched)},\ N=\lceil\lceil n^{*}_{\mathrm{class}}\rceil/p_{\min}\rceil\ \text{(natural)}",
 'multi': r"n_{\mathrm{label}}=\max\!\left(n_{LC,\min},\," + CORE % (r"A_{\mathrm{target}}", r"\beta_{LC}") + r"\right)\mathrm{DEFF};\quad n^{*}_{\mathrm{label}}=\max\!\left(n_{\mathrm{floor}},\,n_{\mathrm{label}}\,f_{\mathrm{patch}}\right);\quad N=\lceil K\lceil n^{*}_{\mathrm{label}}\rceil/\bar{L}\rceil\ \text{(enriched)},\ N=\lceil\lceil n^{*}_{\mathrm{label}}\rceil/p_{\min}\rceil\ \text{(natural)}",
 'ordinal': r"n_{LC}=\max\!\left(k\,n_{LC,\min},\," + CORE % (r"\kappa_{w}", r"\beta_{LC}") + r"\right)\mathrm{DEFF};\quad n^{*}_{j}=\max\!\left(n_{\mathrm{floor}},\,\max(n_{LC,\min},\,n_{LC}\,s_{j})\,f_{\mathrm{patch}}\right),\ s_{j}=1/k\ \text{(enriched) or}\ p_{j}\ \text{(natural)};\quad N=k\lceil n^{*}\rceil\ \text{(enriched)},\ N=\lceil\max_{j}\lceil n^{*}_{j}\rceil/p_{j}\rceil\ \text{(natural)}",
 'cont-segmented': r"n_{LC}=\max\!\left(K\,n_{LC,\min},\," + CORE % (r"A_{\mathrm{target}}", r"\beta_{LC}") + r"\right)\mathrm{DEFF};\quad n^{*}_{j}=\max\!\left(n_{\mathrm{floor}},\,\max(n_{LC,\min},\,n_{LC}\,s_{j})\,f_{\mathrm{patch}}\right),\ s_{j}=1/K\ \text{(enriched) or}\ p_{j}\ \text{(natural)};\quad N=K\lceil n^{*}\rceil\ \text{(enriched)},\ N=\lceil\max_{j}\lceil n^{*}_{j}\rceil/p_{j}\rceil\ \text{(natural)}",
 'cont-correlation': r"N=\left\lceil\max\!\left(n_{LC,\min},\," + CORE % (r"A_{\mathrm{target}}", r"\beta_{LC}") + r",\,n_{\mathrm{Riley}}\right)\mathrm{DEFF}\right\rceil",
 'prognostic-time-to-event': r"n_{LC}=" + CORE % (r"C_{\mathrm{target}}", r"(\beta_{LC}\,s_{\mathrm{prog}})") + r";\quad n_{EPV}=\dfrac{\mathrm{EPV}_{\min}\,K_{\mathrm{pred}}}{\pi_{T,\mathrm{train}}\,(1-\bar{c})};\quad n_{\mathrm{train}}=\max(n_{LC},\,n_{EPV},\,n_{\mathrm{Riley}})\,\mathrm{DEFF};\quad N=\sum_{g}\lceil n_{\mathrm{train}}\,a_{g}\rceil",
}
UNIT = {'single': 'parts', 'multi': 'parts', 'ordinal': 'parts', 'cont-segmented': 'parts', 'cont-correlation': 'parts', 'prognostic-time-to-event': 'patients'}


def core(target, a, b, tau, mcap, faug):
    return (a / max(0.001, 1 - target)) ** (1 / b) * tau * mcap / max(1, faug)


d = json.load(open(R('defaults-readable.json')))
minified = {}
if os.path.exists(R('defaults-minified.json')):
    for r in json.load(open(R('defaults-minified.json'))):
        minified[(r['phase'], r['outcome'])] = r
rows = []
for r in d:
    o, ph = r['outcome'], r['phase']
    fine = ph.startswith('fine-tuning'); tau = r['pretrainMult'] if fine else 1
    K = r['nClasses']; lcmin = r['lcFloorApplied'] if r.get('lcFloorApplied') is not None else r['lcFloor']
    f = r['fTile'] if r.get('fTile') is not None else 1
    if o == 'prognostic-time-to-event':
        s = r['prognosticLCScale']; c = core(r['C_target'], r['lc_alpha'], r['lc_beta'] * s, tau, r['modelCapacity'], r['augFactor'])
        binds = 'events-per-parameter floor (EPV_min x K_pred / (pi_T,train (1 - c_bar)), events observed after censoring)' if (r.get('prog') or {}).get('binding') == 'peduzzi-EPV-floor' else 'learning curve'
        tgt = 'C_target = %s' % r['C_target']; lcmin_txt = 'not applied'; other = 'EPV_min = %s; K_pred = %s; s_prog = %s; censoring C = %s (c_bar = %s); n_LC = %s; n_EPV = %s' % (r['EPV_min'], r['K_predictors'], s, r.get('C_censor'), (r.get('prog') or {}).get('cBar'), (r.get('prog') or {}).get('nLC'), (r.get('prog') or {}).get('nEPV'))
    else:
        tg = r['kappa_w'] if o == 'ordinal' else r['Atarget']; c = core(tg, r['lc_alpha'], r['lc_beta'], tau, r['modelCapacity'], r['augFactor'])
        tgt = ('kappa_w = %s' % tg) if o == 'ordinal' else ('A_target = %s' % tg)
        mult = K if o in ('ordinal', 'cont-segmented') else 1
        binds = 'learning curve' if c > lcmin * mult else 'learning-curve minimum n_LC,min (%s%s)' % (lcmin, ' per level' if o == 'ordinal' else ' per bin' if o == 'cont-segmented' else ' in total' if o == 'cont-correlation' else ' per class' if o == 'single' else ' per label')
        lcmin_txt = str(lcmin); other = ('K = %s classes' % K if o == 'single' else 'K = %s labels, labels per part = %s' % (K, r['labelsPerPart']) if o == 'multi' else 'k = %s levels' % K if o == 'ordinal' else 'K = %s bins' % K if o == 'cont-segmented' else 'one whole set')
    rd = minified.get((ph, o))
    card = r.get('lcCard') or {}; tg_ = r.get('target') or {}
    rows.append({'phase': ph, 'phase_label': PH[ph], 'output': OUT[o], 'formula_latex': F[o], 'target': tgt, 'alpha_LC': r['lc_alpha'], 'beta_LC': r['lc_beta'], 'tau': tau if fine else '1 (not read)',
                 'M_cap': r['modelCapacity'], 'f_aug': r['augFactor'], 'DEFF': r['DEFF'], 'parts_per_patient': r['partsPerPatient'], 'n_LC_min': lcmin_txt,
                 'n_floor_parts_per_class': '' if o in ('prognostic-time-to-event',) else r['diagnosticUnitsFloor'],
                 'training_labels': '' if o in ('cont-correlation', 'prognostic-time-to-event') else ('one label per part' if (r.get('tile') or {}).get('labels') == 'part' else 'labels on patches'),
                 'patches_per_part': '' if o in ('cont-correlation', 'prognostic-time-to-event') else r['tilesPerPart'], 'rho_patch': '' if o in ('cont-correlation', 'prognostic-time-to-event') else r['rhoPatch'],
                 'f_patch': '' if o in ('cont-correlation', 'prognostic-time-to-event') else f, 'other_inputs': other, 'curve_count_before_minimum': round(c, 3), 'unit': UNIT[o],
                 'per_unit_requirement_unrounded': r['nPerClass'], 'what_sets_the_total': binds, 'total_default': int(re.sub(r'[^0-9]', '', r['card']) or 0), 'published_nTotal': repr(r['nTotal']),
                 'total_default_minified': (int(re.sub(r'[^0-9]', '', rd['card']) or 0) if rd else ''), 'published_nTotal_minified': (repr(rd['nTotal']) if rd else ''),
                 'builds_identical': ('' if not rd else 'yes' if (rd['nTotal'] == r['nTotal'] and rd['card'] == r['card'] and rd['status'] == r['status']) else 'NO'), 'status': r['status'],
                 'timing_read': r.get('timing', ''), 'timing_choice_shown': 'yes' if r.get('timingShown') else 'no', 'margin_unit_field_shown': 'yes' if r.get('marginUnitShown') else 'no',
                 'target_field_label': tg_.get('label', '') if tg_.get('shown') else '(the accuracy target field is not shown)',
                 'methods_calls_it_a_projection': 'yes' if 'projected training-set size' in (r.get('methods') or '') else 'NO',
                 'learning_curve_card': (card.get('text') or '')[:260] if card.get('shown') else '(not shown)',
                 'build_sha256': r.get('buildSha256', ''), 'minified_sha256': (rd.get('buildSha256', '') if rd else '')})
cols = list(rows[0].keys())
with open(os.path.join(HERE, 'training-pathways.csv'), 'w', newline='', encoding='utf-8') as fh:
    w = csv.DictWriter(fh, fieldnames=cols); w.writeheader(); w.writerows(rows)
print('training-pathways.csv', len(rows), 'rows; minified build read for', sum(1 for r in rows if r['builds_identical'] != ''), 'pathways;',
      'mismatch between builds:', [(r['phase'], r['output']) for r in rows if r['builds_identical'] == 'NO'])

# ---- phase contrasts ----------------------------------------------------------------------------------------------------------
if os.path.exists(R('phase-contrasts.json')):
    c = json.load(open(R('phase-contrasts.json')))
    base = {}
    out = []
    WATCH = ['J', 'alpha', 'power', 'delta', 'W', 'driftDelta', 'driftDeltaBias', 'epsSe', 'epsSp', 'pCalib', 'dropRate', 'DEFF', 'diagnosticUnitsFloor', 'positiveDiagnosticUnitFloor', 'negativeDiagnosticUnitFloor',
             'diagnosticUnitsTotalCohortFloor', 'mu_d', 'OERatioPrecision', 'calibSlopePrecision', 'cstatPrecision', 'reportedCiLevel', 'maxMonitoringInterval', 'targetArl0', 'nPredictorsProg', 'EPV_min']
    for r in c:
        q = r['requested']; key = (q['mode'], q['design'], q['style'])
        if q['label'] == 'validation':
            base[key] = r
    for r in c:
        q = r['requested']; b = base.get((q['mode'], q['design'], q['style'])) or {}
        fb, fr = b.get('fields', {}), r.get('fields', {})
        changed = ['%s: %s -> %s' % (k, fb.get(k), fr.get(k)) for k in sorted(set(fb) & set(fr)) if fb.get(k) != fr.get(k)]
        gone = sorted(k for k in fb if k not in fr); new = ['%s = %s' % (k, fr[k]) for k in sorted(fr) if k not in fb]
        rb, rr = b.get('radios', {}), r.get('radios', {})
        rch = ['%s: %s -> %s' % (k, rb.get(k), rr.get(k)) for k in sorted(set(rb) | set(rr)) if rb.get(k) != rr.get(k) and k not in ('phase', 'timing')]
        reached = (r.get('set', {}).get('phase') == 'ok' and r.get('set', {}).get('timing') == 'ok' and r['phase'] == q['phase'] and r['timing'] == q['timing'] and (r.get('mode') or 'autonomous') == q['mode'])   # a disabled style is coerced by the page; its own style is reported
        out.append({'mode': q['mode'], 'design': q['design'], 'style_requested': q['style'], 'style_on_page': r.get('style'), 'phase_or_timing': q['label'], 'reader_power_method': (r.get('readerPowerMethod') or '') if q['mode'] != 'autonomous' else '', 'reachable': ('yes' if (r.get('set', {}).get('style') == 'ok' and q['style'] not in ((r.get('disabled') or {}).get('style') or [])) else 'yes, under the style the page switches to (the requested style is disabled for this design)') if reached else 'no (%s)' % '; '.join('%s %s' % kv for kv in r.get('set', {}).items() if kv[1] != 'ok' and kv[0] != 'style'),
                    'status': r['result'].get('status', ''), 'total': r.get('total', '') if reached else '', 'total_unit': (r.get('unit') or '')[:160] if reached else '',
                    'watched_inputs': '; '.join('%s = %s' % (k, fr[k]) for k in WATCH if k in fr) if reached else '',
                    'inputs_changed_vs_validation': '; '.join(changed) if reached else '', 'inputs_no_longer_shown': '; '.join(gone) if reached else '', 'inputs_newly_shown': '; '.join(new) if reached else '',
                    'radios_changed_vs_validation': '; '.join(rch) if reached else '', 'criteria': '; '.join('%s %s %s' % (x['name'], round(x['value'], 1) if isinstance(x['value'], (int, float)) else x['value'], x.get('unit') or '') for x in (r.get('criteria') or [])) if reached else '',
                    'binding': r['result'].get('bindingCriterion', '') if reached else '', 'cards': json.dumps(r.get('cards') or {}, ensure_ascii=False)[:900] if reached else '',
                    'methods_start': (r.get('methods') or '')[:700] if reached else '', 'notes': (r.get('notes') or '')[:900] if reached else '',
                    'page_errors': len(r.get('errors') or []), 'build_sha256': r.get('buildSha256', '')})
    with open(os.path.join(HERE, 'phase-contrasts.csv'), 'w', newline='', encoding='utf-8') as fh:
        w = csv.DictWriter(fh, fieldnames=list(out[0].keys())); w.writeheader(); w.writerows(out)
    print('phase-contrasts.csv', len(out), 'rows')
