#!/usr/bin/env python3
"""Validation study (c2): evaluate the prespecified criterion and write the summary files.

   python3 validation/studies/c2-kappa-robustness/scripts/make_summary.py <results folder>

<results folder> is results/ (the registered run) or results-dev/ (a development run). Reads cells.csv, tables.csv and
scope-values.json of that folder, study c's results/cells.csv (control cells against study c) and designs.json; writes per-cell.csv,
per-departure.csv, summary.csv (the common column layout of the validation studies), summary.json, and the summary page: summary.md in
the study folder for the registered run, summary-dev.md inside results-dev/ for a development run. The criterion is that of
protocol.md; nothing is fitted or tuned here.
"""
import csv, json, math, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
STUDY = os.path.dirname(HERE)
PUB = os.path.dirname(os.path.dirname(STUDY))
CDIR = os.path.join(PUB, 'validation', 'c-weighted-kappa')
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(STUDY, 'results-dev'))
DEV = os.path.basename(OUT) != 'results'
ALPHA = 0.025
MARGIN_T1 = 0.12 * ALPHA        # 0.003 (protocol: the convention of study e)
MARGIN_PW = 0.010
BRADLEY = (0.5 * ALPHA, 1.5 * ALPHA)
ORDER = ['P0', 'S1', 'S2', 'S3', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6']
COMB = ['C1', 'C2', 'C3', 'C4']
REFSET = {'P0', 'D2', 'D3', 'D4'}   # the reference set of the planned test: tables at the planned shares under which SCOPE simulates the critical value
LABEL = {'P0': 'planning table (control)', 'S1': "rarest grade's share halved", 'S2': "rarest grade's share doubled",
         'S3': 'other share profile (equal and skewed exchanged)', 'D1': 'disagreements one grade apart only',
         'D2': 'disagreements at every distance, as chance would place them (diagonal mixture)', 'D3': 'disagreements two or more grades apart only',
         'D4': 'threshold (latent-normal) table', 'D5': 'systematic over-grading (80% of disagreements)', 'D6': 'systematic under-grading (80% of disagreements)',
         'C1': "rarest grade's share doubled, with the other planning table", 'C2': "rarest grade's share doubled, with disagreements two or more grades apart only",
         'C3': 'other share profile, with the other planning table', 'C4': 'other share profile, with disagreements two or more grades apart only'}
BUILT = {'P0': "SCOPE's planning table at the planned shares", 'S1': 'planning table; rarest planned share halved, the others scaled up',
         'S2': 'planning table; rarest planned share doubled, the others scaled down', 'S3': 'planning table; equal shares for a skewed plan, skewed for an equal one',
         'D1': 'planned shares; every disagreement one grade apart, as chance would place it', 'D2': 'planned shares; diagonal mixture (designs planned on the threshold table)',
         'D3': 'planned shares; every disagreement two or more grades apart, as chance would place it', 'D4': 'planned shares; threshold table (designs planned on the diagonal mixture)',
         'D5': 'threshold table with the AI score shifted up; 80% of disagreements with the AI grade higher', 'D6': 'threshold table with the AI score shifted down; 80% of disagreements with the AI grade lower',
         'C1': 'S2 shares; the other planning table', 'C2': 'S2 shares; every disagreement two or more grades apart', 'C3': 'S3 shares; the other planning table', 'C4': 'S3 shares; every disagreement two or more grades apart'}
f = float


def rd(p):
    return list(csv.DictReader(open(p, encoding='utf-8')))


def wr(p, rows, cols):
    with open(p, 'w', encoding='utf-8', newline='') as fh:
        w = csv.DictWriter(fh, fieldnames=cols, quoting=csv.QUOTE_NONNUMERIC, extrasaction='ignore')
        w.writeheader()
        for r in rows:
            w.writerow({k: ('NA' if r.get(k) is None else r.get(k)) for k in cols})


def wilson(x, n, z=1.959963984540054):
    p = x / n; d = 1 + z * z / n; c = (p + z * z / (2 * n)) / d; h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return c - h, c + h


des = json.load(open(os.path.join(CDIR, 'scripts', 'designs.json'), encoding='utf-8'))
D = {d['id']: d for d in des['designs']}
IDS = [d['id'] for d in des['designs']]
sv = json.load(open(os.path.join(OUT, 'scope-values.json'), encoding='utf-8'))
SV = {s['id']: s for s in sv['designs']}
allcells = rd(os.path.join(OUT, 'cells.csv'))
alltables = rd(os.path.join(OUT, 'tables.csv'))
cells = [r for r in allcells if r['aim'] == 'primary']; tables = [r for r in alltables if r['aim'] == 'primary']
cc = rd(os.path.join(CDIR, 'results', 'cells.csv')) if os.path.exists(os.path.join(CDIR, 'results', 'cells.csv')) else []
cfile = json.load(open(os.path.join(CDIR, 'results', 'scope-values.json'), encoding='utf-8')) if os.path.exists(os.path.join(CDIR, 'results', 'scope-values.json')) else {}
same_build_c = cfile.get('buildSha256') == sv['buildSha256']
C = {(r['design_id'], r['pattern'], r['cell']): r for r in cells}
reps = {int(f(r['reps'])) for r in cells}
assert len(reps) == 1, reps
REPS = reps.pop()


def cell_of(t):
    return 'null' if t == 'null' else 'alternative'


def shares_txt(d):
    return 'equal' if d['shares'].endswith('_equal') else ', '.join('%.2f' % x for x in des['shares'][d['shares']])


per = []
for t in tables:
    d = D[t['design_id']]; key = (t['design_id'], t['pattern'], t['cell']); r = C.get(key)
    row = {'design_id': d['id'], 'style': d['style'], 'grades': d['K'], 'weights': d['weights'], 'shares': shares_txt(d), 'table': d['model'], 'eps_grade': d['eps'],
           'pattern': t['pattern'], 'pattern_label': LABEL[t['pattern']], 'cell': t['cell'], 'kappa_true': f(t['kappa_target']), 'status': t['status'], 'note': t['note'],
           'n': SV[d['id']]['res']['n'], 'critical_value': SV[d['id']]['res']['crit'], 'target_power': d['power'], 'reps': REPS}
    if t['status'] == 'ok':
        assert r is not None, key
        x, m = f(r['rej_A']), f(r['mcse_A'])
        lo, hi = wilson(int(f(r['count_A'])), REPS)
        row.update(rate=x, mcse=m, lo95=lo, hi95=hi, textbook_rate=f(r['rej_B']), textbook_mcse=f(r['mcse_B']), no_rejection_possible=f(r['no_rejection_possible']),
                   mean_kappa_hat=f(r['mean_kappa_hat']), sd_kappa_hat=f(r['sd_kappa_hat']), ai_shares=t['ai_shares'], ref_shares=t['ref_shares'], agreement=f(t['agreement']),
                   share_one_apart=f(t['share_one_apart']), share_two_plus=f(t['share_two_plus']), share_ai_higher=f(t['share_ai_higher']),
                   v_true=f(t['v_true']), v_model_same_shares=f(t['v_model_same_shares']), v_ratio=f(t['v_ratio']), v_model_planned=f(t['v_model_planned']),
                   v_ratio_planned=f(t['v_ratio_planned']), in_reference_set=t['pattern'] in REFSET,
                   seed=int(f(r['seed'])), par1=t['par1'], par2=t['par2'])
        if t['cell'] == 'null':
            row['quantity'] = 'type1'; row['stated'] = ALPHA
            lim = ALPHA + 3 * m + (0 if t['pattern'] == 'P0' else MARGIN_T1)
            row['criterion_limit'] = lim; row['criterion_met'] = x <= lim
            row['bradley_liberal'] = BRADLEY[0] <= x <= BRADLEY[1]
        else:
            row['quantity'] = 'power'; row['stated'] = d['power']
            lim = d['power'] - 3 * m - (0 if t['pattern'] == 'P0' else MARGIN_PW)
            row['criterion_limit'] = lim; row['criterion_met'] = x >= lim
            row['power_minus_target'] = x - d['power']
    else:
        row.update(quantity='type1' if t['cell'] == 'null' else 'power', criterion_met=None)
    per.append(row)
# change from the control cell of the same design and value of kappa_w; control cells against study c
P = {(r['design_id'], r['pattern'], r['cell']): r for r in per}
for r in per:
    c0 = P[(r['design_id'], 'P0', r['cell'])]
    if r['status'] == 'ok':
        r['control_rate'] = c0['rate']; r['change_from_control'] = r['rate'] - c0['rate']; r['change_mcse'] = math.hypot(r['mcse'], c0['mcse'])
        r['change_from_control_in_se'] = (r['change_from_control'] / r['change_mcse']) if r['pattern'] != 'P0' else 0.0
    if r['pattern'] == 'P0' and cc:
        x = [z for z in cc if z['design_id'] == r['design_id'] and z['sampling'] == 'multinomial' and abs(f(z['kappa_true']) - r['kappa_true']) < 1e-9]
        if len(x) == 1:
            r['study_c_rate'] = f(x[0]['rej_A']); r['study_c_mcse'] = f(x[0]['mcse_A']); r['study_c_n'] = int(f(x[0]['n']))
            r['minus_study_c'] = r['rate'] - r['study_c_rate']; r['minus_study_c_in_se'] = r['minus_study_c'] / math.hypot(r['mcse'], r['study_c_mcse'])
            r['study_c_same_count_and_c'] = r['study_c_n'] == r['n'] and abs(f(x[0]['crit']) - r['critical_value']) < 1e-12
per.sort(key=lambda r: (IDS.index(r['design_id']), ORDER.index(r['pattern']), r['cell']))
PCOLS = ['design_id', 'style', 'grades', 'weights', 'shares', 'table', 'eps_grade', 'pattern', 'pattern_label', 'in_reference_set', 'cell', 'quantity', 'kappa_true', 'status', 'note', 'n', 'critical_value',
         'target_power', 'reps', 'seed', 'rate', 'mcse', 'lo95', 'hi95', 'stated', 'criterion_limit', 'criterion_met', 'bradley_liberal', 'power_minus_target', 'control_rate',
         'change_from_control', 'change_mcse', 'change_from_control_in_se', 'study_c_rate', 'study_c_mcse', 'minus_study_c', 'minus_study_c_in_se', 'study_c_same_count_and_c',
         'textbook_rate', 'textbook_mcse', 'no_rejection_possible', 'mean_kappa_hat', 'sd_kappa_hat', 'ai_shares', 'ref_shares', 'agreement', 'share_one_apart', 'share_two_plus',
         'share_ai_higher', 'v_true', 'v_model_same_shares', 'v_ratio', 'v_model_planned', 'v_ratio_planned', 'par1', 'par2']
wr(os.path.join(OUT, 'per-cell.csv'), per, PCOLS)


def rng(v):
    return (min(v), max(v)) if v else (None, None)


dep = []
for pat in ORDER:
    rows = [r for r in per if r['pattern'] == pat]
    nul = [r for r in rows if r['cell'] == 'null' and r['status'] == 'ok']; alt = [r for r in rows if r['cell'] == 'alternative' and r['status'] == 'ok']
    nc = [r for r in rows if r['status'] != 'ok']
    t1 = [r['rate'] for r in nul]; pw = [r['power_minus_target'] for r in alt]
    worst_t1 = max(nul, key=lambda r: r['rate']) if nul else None; worst_pw = min(alt, key=lambda r: r['power_minus_target']) if alt else None
    dep.append({'pattern': pat, 'label': LABEL[pat], 'built': BUILT[pat], 'in_reference_set': pat in REFSET, 'designs_null': len(nul), 'designs_alternative': len(alt),
                'designs_with_pattern': len({r['design_id'] for r in rows}),
                'not_constructible': '; '.join('%s %s' % (r['design_id'], r['cell']) for r in nc),
                'type1_min': rng(t1)[0], 'type1_max': rng(t1)[1], 'type1_kept': sum(bool(r['criterion_met']) for r in nul),
                'type1_bradley': sum(bool(r['bradley_liberal']) for r in nul), 'type1_worst_design': worst_t1['design_id'] if worst_t1 else None,
                'type1_change_min': rng([r['change_from_control'] for r in nul])[0], 'type1_change_max': rng([r['change_from_control'] for r in nul])[1],
                'power_minus_target_min': rng(pw)[0], 'power_minus_target_max': rng(pw)[1], 'power_kept': sum(bool(r['criterion_met']) for r in alt),
                'power_worst_design': worst_pw['design_id'] if worst_pw else None, 'power_worst_target': worst_pw['target_power'] if worst_pw else None,
                'power_worst_rate': worst_pw['rate'] if worst_pw else None,
                'power_change_min': rng([r['change_from_control'] for r in alt])[0], 'power_change_max': rng([r['change_from_control'] for r in alt])[1],
                'textbook_type1_min': rng([r['textbook_rate'] for r in nul])[0], 'textbook_type1_max': rng([r['textbook_rate'] for r in nul])[1],
                'power_min': rng([r['rate'] for r in alt])[0], 'power_max': rng([r['rate'] for r in alt])[1],
                'v_ratio_alt_min': rng([r['v_ratio'] for r in alt])[0], 'v_ratio_alt_max': rng([r['v_ratio'] for r in alt])[1],
                'v_ratio_planned_alt_min': rng([r['v_ratio_planned'] for r in alt])[0], 'v_ratio_planned_alt_max': rng([r['v_ratio_planned'] for r in alt])[1],
                'no_rejection_possible_max': max([r['no_rejection_possible'] for r in nul + alt] or [0])})
DCOLS = list(dep[0].keys())
wr(os.path.join(OUT, 'per-departure.csv'), dep, DCOLS)


# ---------- secondary aims: two departures at once, and the drift check (a drop from the validated weighted kappa) ----------
def secondary(aim):
    TT = {(t['design_id'], t['pattern'], t['cell']): t for t in alltables if t['aim'] == aim}
    out = []
    for c in [r for r in allcells if r['aim'] == aim]:
        t = TT[(c['design_id'], c['pattern'], c['cell'])]; d = D[c['design_id']]
        x, m = f(c['rate'] if 'rate' in c else c['rej_A']), f(c['mcse_A'])
        row = {'aim': aim, 'design_id': c['design_id'], 'pattern': c['pattern'], 'pattern_label': LABEL[c['pattern']], 'in_reference_set': c['pattern'] in REFSET, 'cell': c['cell'],
               'quantity': 'type1' if c['cell'] == 'null' else 'power', 'kappa_true': f(c['kappa_true']), 'kappa_null': f(c['kappa_null']), 'direction': c['direction'], 'n': int(f(c['n'])),
               'critical_value': f(c['crit']), 'reps': int(f(c['reps'])), 'seed': int(f(c['seed'])), 'rate': x, 'mcse': m, 'textbook_rate': f(c['rej_B']), 'v_ratio': f(t['v_ratio']),
               'v_ratio_planned': f(t['v_ratio_planned']),
               'target_power': d['power']}
        if c['cell'] == 'null':
            lim = ALPHA + 3 * m + (0 if c['pattern'] == 'P0' else MARGIN_T1); row.update(criterion_limit=lim, criterion_met=x <= lim, bradley_liberal=BRADLEY[0] <= x <= BRADLEY[1])
        else:
            lim = d['power'] - 3 * m - (0 if c['pattern'] == 'P0' else MARGIN_PW); row.update(criterion_limit=lim, criterion_met=x >= lim, power_minus_target=x - d['power'])
        out.append(row)
    nc = [t for t in alltables if t['aim'] == aim and t['status'] != 'ok']
    return out, nc


comb, comb_nc = secondary('combined')
drift, drift_nc = secondary('drift')
SCOLS = ['aim', 'design_id', 'pattern', 'pattern_label', 'in_reference_set', 'cell', 'quantity', 'kappa_true', 'kappa_null', 'direction', 'n', 'critical_value', 'reps', 'seed', 'rate', 'mcse',
         'criterion_limit', 'criterion_met', 'bradley_liberal', 'power_minus_target', 'target_power', 'textbook_rate', 'v_ratio', 'v_ratio_planned']
wr(os.path.join(OUT, 'secondary-cells.csv'), comb + drift, SCOLS)

# the common column layout of the validation studies (outside the planning model: not part of Figure 4 or Table 3)
summ = []
for r in per:
    if r['status'] != 'ok':
        continue
    d = D[r['design_id']]
    desc = '%s; %d grades; %s weights; shares %s; %s table%s; kappa_w %.2f against kappa_0 %.2f; target power %.2f; n = %d; true table: %s' % (
        'FDA-style, one-sided alpha 0.025' if d['style'] == 'fda' else 'CAP-style, two-sided alpha 0.05', d['K'], d['weights'], r['shares'],
        'latent-normal' if d['model'] == 'latent' else 'diagonal-mixture', ('; reference one grade off with probability %g' % d['eps']) if d['eps'] else '',
        d['kw'], d['k0'], d['power'], r['n'], r['pattern_label'])
    note = ('control: study c criterion' if r['pattern'] == 'P0' else 'departure from the planning table: robustness criterion with margin %s' % ('0.003' if r['quantity'] == 'type1' else '0.010'))
    note += '; change from the control %+.4f (combined MCSE %.4f)' % (r['change_from_control'], r['change_mcse']) if r['pattern'] != 'P0' else ''
    note += '; textbook test %.4f' % r['textbook_rate']
    summ.append({'study': 'c2', 'family': 'weighted kappa (ordinal), departure from the planning table', 'design_id': '%s:%s' % (r['design_id'], r['pattern']), 'description': desc,
                 'quantity': r['quantity'], 'scope_value': r['stated'], 'simulated': r['rate'], 'mcse': r['mcse'], 'n_sim': REPS,
                 'criterion_met': 'TRUE' if r['criterion_met'] else 'FALSE', 'note': note})
for r in comb + drift:
    summ.append({'study': 'c2', 'family': 'weighted kappa (ordinal), %s' % ('two departures at once' if r['aim'] == 'combined' else 'drift check (a drop from the validated value)'),
                 'design_id': '%s:%s:%s' % (r['design_id'], r['aim'], r['pattern']), 'description': '%s; true table: %s; n = %d; critical value %.4f' % (r['direction'], r['pattern_label'], r['n'], r['critical_value']),
                 'quantity': r['quantity'], 'scope_value': ALPHA if r['quantity'] == 'type1' else r['target_power'], 'simulated': r['rate'], 'mcse': r['mcse'], 'n_sim': REPS,
                 'criterion_met': 'TRUE' if r['criterion_met'] else 'FALSE', 'note': 'secondary aim; textbook test %.4f' % r['textbook_rate']})
wr(os.path.join(OUT, 'summary.csv'), summ, ['study', 'family', 'design_id', 'description', 'quantity', 'scope_value', 'simulated', 'mcse', 'n_sim', 'criterion_met', 'note'])

# headline numbers (summary.json): read by paper_text.py
depc = [r for r in per if r['pattern'] != 'P0' and r['status'] == 'ok']
dn = [r for r in depc if r['cell'] == 'null']; da = [r for r in depc if r['cell'] == 'alternative']
ctrl = [r for r in per if r['pattern'] == 'P0']
cn = [r for r in ctrl if r['cell'] == 'null']; ca = [r for r in ctrl if r['cell'] == 'alternative']
misses = [r for r in depc if not r['criterion_met']]
per_design = {i: len({r['pattern'] for r in per if r['design_id'] == i and r['pattern'] != 'P0'}) for i in IDS}
assert len(set(per_design.values())) == 1, per_design
J = {'development_run': DEV, 'reps': REPS, 'build_sha256': sv['buildSha256'], 'designs': len(IDS), 'departures': per_design[IDS[0]], 'departure_kinds': len(ORDER) - 1,
     'cells_departure': len(depc), 'cells_not_constructible': sum(1 for r in per if r['status'] != 'ok'), 'cells_control': len(ctrl), 'cells_secondary': len(comb) + len(drift),
     'type1': {'min': min(r['rate'] for r in dn), 'max': max(r['rate'] for r in dn), 'kept': sum(bool(r['criterion_met']) for r in dn), 'cells': len(dn),
               'bradley': sum(bool(r['bradley_liberal']) for r in dn), 'worst': max(dn, key=lambda r: r['rate'])['pattern'], 'worst_design': max(dn, key=lambda r: r['rate'])['design_id'],
               'mcse_max': max(r['mcse'] for r in dn)},
     'power': {'minus_target_min': min(r['power_minus_target'] for r in da), 'minus_target_max': max(r['power_minus_target'] for r in da), 'kept': sum(bool(r['criterion_met']) for r in da),
               'cells': len(da), 'worst': min(da, key=lambda r: r['power_minus_target'])['pattern'], 'worst_design': min(da, key=lambda r: r['power_minus_target'])['design_id'],
               'min_rate': min(r['rate'] for r in da), 'max_rate': max(r['rate'] for r in da), 'mcse_max': max(r['mcse'] for r in da)},
     'textbook_type1': {'min': min(r['textbook_rate'] for r in dn), 'max': max(r['textbook_rate'] for r in dn)},
     'control': {'type1_min': min(r['rate'] for r in cn), 'type1_max': max(r['rate'] for r in cn), 'type1_met': sum(bool(r['criterion_met']) for r in cn),
                 'power_minus_target_min': min(r['power_minus_target'] for r in ca), 'power_minus_target_max': max(r['power_minus_target'] for r in ca), 'power_met': sum(bool(r['criterion_met']) for r in ca), 'cells': len(ctrl),
                 'study_c_compared': sum(1 for r in ctrl if 'minus_study_c' in r), 'study_c_within_3se': sum(1 for r in ctrl if 'minus_study_c' in r and abs(r['minus_study_c_in_se']) <= 3),
                 'study_c_largest_se': max([abs(r['minus_study_c_in_se']) for r in ctrl if 'minus_study_c' in r] or [None]) if any('minus_study_c' in r for r in ctrl) else None,
                 'study_c_same_build': same_build_c},
     'by_departure': {x['pattern']: x for x in dep},
     'type1_reference_set': {'min': min([r['rate'] for r in dn if r['in_reference_set']] or [None]), 'max': max([r['rate'] for r in dn if r['in_reference_set']] or [None]),
                             'kept': sum(bool(r['criterion_met']) for r in dn if r['in_reference_set']), 'cells': sum(1 for r in dn if r['in_reference_set'])},
     'type1_outside_reference_set': {'min': min(r['rate'] for r in dn if not r['in_reference_set']), 'max': max(r['rate'] for r in dn if not r['in_reference_set']),
                                     'kept': sum(bool(r['criterion_met']) for r in dn if not r['in_reference_set']), 'cells': sum(1 for r in dn if not r['in_reference_set'])},
     'power_worst_pattern_rate': min(r['rate'] for r in da), 'v_ratio_alt': {'min': min(r['v_ratio'] for r in da), 'max': max(r['v_ratio'] for r in da)},
     'v_ratio_planned_alt': {'min': min(r['v_ratio_planned'] for r in da), 'max': max(r['v_ratio_planned'] for r in da)},
     'combined': {'type1_min': min(r['rate'] for r in comb if r['cell'] == 'null'), 'type1_max': max(r['rate'] for r in comb if r['cell'] == 'null'),
                  'type1_kept': sum(bool(r['criterion_met']) for r in comb if r['cell'] == 'null'), 'type1_cells': sum(1 for r in comb if r['cell'] == 'null'),
                  'power_min': min(r['rate'] for r in comb if r['cell'] == 'alternative'), 'power_max': max(r['rate'] for r in comb if r['cell'] == 'alternative'),
                  'not_constructible': len(comb_nc)},
     'drift': {'type1_min': min(r['rate'] for r in drift if r['cell'] == 'null'), 'type1_max': max(r['rate'] for r in drift if r['cell'] == 'null'),
               'type1_kept': sum(bool(r['criterion_met']) for r in drift if r['cell'] == 'null'), 'type1_cells': sum(1 for r in drift if r['cell'] == 'null'),
               'power_min': min(r['rate'] for r in drift if r['cell'] == 'alternative'), 'power_max': max(r['rate'] for r in drift if r['cell'] == 'alternative'),
               'power_kept': sum(bool(r['criterion_met']) for r in drift if r['cell'] == 'alternative'), 'n_min': min(r['n'] for r in drift), 'n_max': max(r['n'] for r in drift),
               'not_constructible': len(drift_nc)},
     'misses': [{'design_id': r['design_id'], 'pattern': r['pattern'], 'quantity': r['quantity'], 'rate': r['rate'], 'limit': r['criterion_limit'], 'mcse': r['mcse']} for r in misses]}
json.dump(J, open(os.path.join(OUT, 'summary.json'), 'w', encoding='utf-8'), indent=1)

# ---------- the summary page ----------
f3 = lambda x: '%.3f' % x
f4 = lambda x: '%.4f' % x
pp = lambda x: '%+.1f' % (100 * x)
rg = lambda a, b, fn=f3: fn(a) if fn(a) == fn(b) else '%s to %s' % (fn(a), fn(b))
run = {}
rr = os.path.join(OUT, 'run-record.json' if not DEV else 'run-record-dev.json')
if os.path.exists(rr):
    run = json.load(open(rr, encoding='utf-8'))
md = []
if DEV:
    md += ['# DEVELOPMENT RUN: not results', '',
           '**This page was written by a development run of study c2 (%s simulated studies per cell, seed base 69300000, the seeds of no registered run).** Its numbers test the code and time the run; they are not results, are not compared with the final run and are not reported in the paper. The registered run writes `results/` and `summary.md`.' % format(REPS, ','), '']
md += ['# Validation study (c2): the weighted-kappa plan when the grade shares or the pattern of disagreement differ from the planning table', '',
       'SCOPE %s (the frozen release), Autonomous mode, Ordinal output, validation. Protocol: `protocol.md` (ADEMP; %s). Page reading: the readable build `%s`, SHA-256 `%s`, by study c\'s reader; %s.' % (
           SV[IDS[0]]['version'], 'registered before this run, run record `results/run-record.json`' if not DEV else 'development run, not registered',
           sv.get('buildFile', ''), sv['buildSha256'],
           'study c\'s reading of the same build gave the same count, critical value and reference tables in every design' if same_build_c else 'study c\'s reading is of another build, so it was not compared'),
       '%s simulated studies per cell; %d designs; 1 control and %d departures per design; %d departure cells and %d control cells simulated, %d cells not constructible.%s' % (
           format(REPS, ','), len(IDS), len(ORDER) - 2, len(depc), len(ctrl), J['cells_not_constructible'],
           (' Run %s to %s (UTC).' % (run.get('started_utc'), run.get('finished_utc'))) if run else ''), '']
rt = os.path.join(OUT, 'run-times.json')
if os.path.exists(rt):
    t = json.load(open(rt, encoding='utf-8'))
    md += ['Run time (`%s`): page reading %d s, tables and implementation checks %d s, simulation %d s on %d cores (%.1f minutes in all); load average at the end of the simulation %s.' % (
        os.path.basename(rt), t['seconds']['page_reading'], t['seconds']['tables_and_checks'], t['seconds']['simulation'], t['cores'], t['seconds']['total'] / 60,
        ', '.join('%.1f' % x for x in t.get('load_average_at_end_of_simulation', []))), '']
md += ['## By departure (the supplementary table)', '',
       '| Departure from the planning table | In the reference set | Designs (null / planned value) | Planned test: type I error | Kept its level | Bradley band | Change from the planning table, type I error | Planned test: power minus target (percentage points) | Kept its power | Change from the planning table, power (percentage points) | Textbook test: type I error | True variance over the planning model\'s at the same shares / at the planned shares (planned value) |',
       '|:---|:---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
for x in dep:
    if x['designs_null'] == 0 and x['designs_alternative'] == 0:
        continue
    t1 = rg(x['type1_min'], x['type1_max'], f4) if x['designs_null'] else 'none'
    md.append('| %s | %s | %d / %d | %s | %s | %s | %s | %s | %s | %s | %s | %s |' % (
        x['label'], 'yes' if x['in_reference_set'] else 'no', x['designs_null'], x['designs_alternative'], t1,
        '%d of %d' % (x['type1_kept'], x['designs_null']) if x['designs_null'] else '',
        '%d of %d' % (x['type1_bradley'], x['designs_null']) if x['designs_null'] else '',
        '' if x['pattern'] == 'P0' or not x['designs_null'] else rg(x['type1_change_min'], x['type1_change_max'], lambda v: '%+.4f' % v),
        rg(x['power_minus_target_min'], x['power_minus_target_max'], pp), '%d of %d' % (x['power_kept'], x['designs_alternative']),
        '' if x['pattern'] == 'P0' else rg(x['power_change_min'], x['power_change_max'], pp),
        rg(x['textbook_type1_min'], x['textbook_type1_max']) if x['designs_null'] else '', rg(x['v_ratio_alt_min'], x['v_ratio_alt_max'], lambda v: '%.2f' % v) + ' / ' + rg(x['v_ratio_planned_alt_min'], x['v_ratio_planned_alt_max'], lambda v: '%.2f' % v) if x['designs_alternative'] else ''))
md += ['', '- Kept its level: type I error at most 0.025 + 3 MCSE + 0.003 (control: + 0); kept its power: power at least the target - 3 MCSE - 0.010 (control: - 0). Bradley band: 0.0125 to 0.0375 (descriptive).',
       '- Change from the planning table: the cell minus the control cell of the same design and weighted kappa (independent seeds; combined MCSE about %s for a type I error and up to %s for a power).' % (
           f4(math.hypot(J['type1']['mcse_max'], J['type1']['mcse_max'])), f4(math.hypot(J['power']['mcse_max'], J['power']['mcse_max']))),
       '- Not constructible: ' + ('; '.join('%s (%s)' % (x['label'], x['not_constructible']) for x in dep if x['not_constructible']) or 'none') + '.', '']
# matrices: design x departure
for q, title, fn in (('type1', 'Type I error of the planned test (null cells)', f4), ('power', 'Power of the planned test minus its target, percentage points (alternative cells)', None)):
    md += ['## %s' % title, '', '| Design | ' + ' | '.join(ORDER) + ' |', '|:---|' + '---:|' * len(ORDER)]
    for i in IDS:
        cellsr = []
        for pat in ORDER:
            r = P.get((i, pat, 'null' if q == 'type1' else 'alternative'))
            if r is None:
                cellsr.append('')
            elif r['status'] != 'ok':
                cellsr.append('n.c.')
            else:
                v = fn(r['rate']) if q == 'type1' else pp(r['power_minus_target'])
                cellsr.append(v + ('' if r['criterion_met'] else ' (missed)'))
        md.append('| %s | %s |' % (i, ' | '.join(cellsr)))
    md += ['', 'Columns: ' + '; '.join('%s %s' % (k, LABEL[k]) for k in ORDER) + '. n.c.: not constructible. An empty cell: the departure is the design\'s own planning table.', '']
md += ['## Findings', '']
md.append('1. **Control (the planning table).** Type I error %s (study c\'s criterion met in %d of %d), power minus target %s percentage points (met in %d of %d).%s' % (
    rg(J['control']['type1_min'], J['control']['type1_max'], f4), J['control']['type1_met'], len(cn), rg(J['control']['power_minus_target_min'], J['control']['power_minus_target_max'], pp), J['control']['power_met'], len(ca),
    (' Against study c\'s cells (other seeds): %d of %d within 3 combined Monte Carlo standard errors (largest %.1f).' % (J['control']['study_c_within_3se'], J['control']['study_c_compared'], J['control']['study_c_largest_se'])) if J['control']['study_c_compared'] else ''))
md.append('2. **Type I error under the departures.** %s over %d null cells; the level was kept in %d of %d and the Bradley band held in %d of %d; the largest, %s, was under the departure "%s" (design %s).' % (
    rg(J['type1']['min'], J['type1']['max'], f4), J['type1']['cells'], J['type1']['kept'], J['type1']['cells'], J['type1']['bradley'], J['type1']['cells'], f4(J['type1']['max']),
    LABEL[J['type1']['worst']], J['type1']['worst_design']))
md.append('3. **Power under the departures.** Power minus target %s to %s percentage points over %d alternative cells; the power was kept in %d of %d; the lowest was %s for a target of %.2f (%s, design %s).' % (
    pp(J['power']['minus_target_min']), pp(J['power']['minus_target_max']), J['power']['cells'], J['power']['kept'], J['power']['cells'], f3(J['by_departure'][J['power']['worst']]['power_worst_rate']),
    J['by_departure'][J['power']['worst']]['power_worst_target'], LABEL[J['power']['worst']], J['power']['worst_design']))
md.append('4. **Textbook test** under the departures: type I error %s.' % rg(J['textbook_type1']['min'], J['textbook_type1']['max'], f3))
RS, RO = J['type1_reference_set'], J['type1_outside_reference_set']
md.append('5. **The reference set.** Departures whose tables are among the null tables of the critical value (the planning table, the other planning table, disagreements two or more grades apart): type I error %s, kept in %d of %d; departures outside it (other grade shares, disagreements one grade apart only, systematic over- or under-grading): %s, kept in %d of %d.' % (
    rg(RS['min'], RS['max'], f4), RS['kept'], RS['cells'], rg(RO['min'], RO['max'], f4), RO['kept'], RO['cells']))
md.append('6. **Why the power moves (explanatory).** The planned test estimates its standard error from the study, so the level does not rest on the planning table, but the power does: under the departures the true variance of the estimated weighted kappa at the planned value was %s times the planning model\'s at the same shares (the pattern of disagreement) and %s times the variance the count was planned with (the pattern and the shares), and the power fell where it was larger.' % (
    rg(J['v_ratio_alt']['min'], J['v_ratio_alt']['max'], lambda v: '%.2f' % v), rg(J['v_ratio_planned_alt']['min'], J['v_ratio_planned_alt']['max'], lambda v: '%.2f' % v)))
CB, DR = J['combined'], J['drift']
md.append('7. **Two departures at once (secondary).** Type I error %s over %d null cells (kept in %d); power %s.' % (rg(CB['type1_min'], CB['type1_max'], f4), CB['type1_cells'], CB['type1_kept'], rg(CB['power_min'], CB['power_max'], f3)))
md.append('8. **The drift check (secondary).** At the count (%d to %d cases) and critical value of the periodic check that SCOPE plans for a drop of the weighted kappa, the type I error was %s over %d null cells under the planning table and the eight departures (kept in %d), and the power under the planning table %s (target met in %d of %d).' % (
    DR['n_min'], DR['n_max'], rg(DR['type1_min'], DR['type1_max'], f4), DR['type1_cells'], DR['type1_kept'], rg(DR['power_min'], DR['power_max'], f3), DR['power_kept'], len([r for r in drift if r['cell'] == 'alternative'])))
md.append('9. **Misses of the criterion** (%d): %s.' % (len(misses), '; '.join('%s %s %s %s (limit %s)' % (m['design_id'], m['pattern'], m['quantity'], f4(m['rate']), f4(m['criterion_limit'])) for m in misses) or 'none'))
md += ['', '## How to rerun', '', '```bash', '# from the repository root (Playwright in validation/node_modules or on NODE_PATH; R 4.6 with mvtnorm, pbivnorm, jsonlite, DescTools)',
       'bash validation/studies/c2-kappa-robustness/scripts/run_c2.sh final      # registered run: results/, summary.md',
       'bash validation/studies/c2-kappa-robustness/scripts/run_c2.sh dev 2000   # development run: results-dev/ (not results)', '```', '']
dest = os.path.join(OUT, 'summary-dev.md') if DEV else os.path.join(STUDY, 'summary.md')
open(dest, 'w', encoding='utf-8').write('\n'.join(md))
print('per-cell.csv %d rows, per-departure.csv %d rows, summary.csv %d rows; %s' % (len(per), len(dep), len(summ), os.path.relpath(dest, PUB)))
print('type I error %s (kept %d/%d); power - target %s to %s pp (kept %d/%d); misses %d' % (rg(J['type1']['min'], J['type1']['max'], f4), J['type1']['kept'], J['type1']['cells'],
      pp(J['power']['minus_target_min']), pp(J['power']['minus_target_max']), J['power']['kept'], J['power']['cells'], len(misses)))
