#!/usr/bin/env python3
"""Study (q): merge the per-family result files into results/summary.csv (the shared schema), write the result tables
(results/tables.md), paste them into summary.md between its TABLES markers, and compose R-session.txt from the per-run session files.
Run from anywhere:  python3 make_summary.py"""
import csv, glob, math, os, re, time

HERE = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(HERE, 'results')
COLS = ['study', 'family', 'design_id', 'description', 'quantity', 'scope_value', 'simulated', 'mcse', 'n_sim', 'criterion_met', 'note']
rows = []
# a family that was run more than once is taken from its latest file
def run_time(p):
    """The run time recorded in the session file of a part (results/R-session-part-<families>.txt), so that the latest run of a family
    is chosen in the same way in every checkout (a clone or worktree sets the file times at checkout); the file time only where no
    session file records one."""
    s = os.path.join(R, os.path.basename(p).replace('summary-part-', 'R-session-part-').replace('.csv', '.txt'))
    m = re.search(r'^run (\d{4}-\d\d-\d\d \d\d:\d\d:\d\d)', open(s, encoding='utf-8').read(), re.M) if os.path.exists(s) else None
    return m.group(1) if m else time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(os.path.getmtime(p)))


parts = sorted(glob.glob(os.path.join(R, 'summary-part-*.csv')), key=run_time)
byfam = {}
for p in parts:
    for r in csv.DictReader(open(p, encoding='utf-8')):
        byfam.setdefault(r['family'], {}).setdefault(p, []).append(r)
for fam, d in byfam.items():
    rows += d[max(d, key=run_time)]
# The protocol's type I criterion (at most the nominal level + 3 MCSE + 0.003; for an exact value the Monte Carlo term is zero) applies to the
# lower-limit rules too, and "SCOPE states" is the nominal level for a type I error (the caption of the supplementary table), as for every
# other type I row of this study. The stored rows of the three lower-limit rules (written before sim_q.R stored the nominal level) carry the
# attained level that SCOPE prints in scope_value: it moves into the note, scope_value becomes the nominal level, and each row is judged by
# the protocol's criterion (the values are unchanged; rows that sim_q.R wrote with the nominal level already are left as they are).
for r in rows:
    if r['design_id'].startswith('q5') and r['quantity'] == 'type1':
        nominal = float(re.search(r'one-sided ([0-9.]+)', r['description']).group(1))
        m = re.search(r'SCOPE prints an attained null clearing probability of ([0-9.]+)', r['note'])
        attained = float(m.group(1)) if m else float(r['scope_value'])
        exact = float(r['simulated'])
        r['scope_value'] = repr(nominal)
        r['criterion_met'] = 'TRUE' if exact <= nominal + 0.003 + 1e-12 else 'FALSE'
        r['note'] = 'independent exact value %.4f (no simulation); SCOPE prints an attained null clearing probability of %.4f beside the plan; %s' % (
            exact, attained, 'the score rule is approximate: its attained level exceeds the nominal %.2f by more than the criterion allows' % nominal
            if r['criterion_met'] == 'FALSE' else 'at or below the nominal level')

num = lambda t: float(re.sub(r'[^0-9.]', '', t) or 'nan')
up = lambda x: math.ceil(float(x) - 1e-9)
OUT = {'single': 'Classes, one class per case (sensitivity and specificity)', 'multi': 'Several labels per case', 'ordinal': 'Ordered grades (weighted kappa)', 'cont-segmented': 'Continuous output in ranges',
       'cont-correlation': 'Continuous output, correlation', 'prognostic-time-to-event': 'Prognostic (time to event)'}
# family 9: the Hybrid identities (Totals and planning intervals)
def ci_text(r, nm):
    """the interval as the page displays it beside the Total (whole cases), e.g. '4,952 to 30,086'"""
    lo, sh = r.get('ci_lo_' + nm, ''), r.get('ci_shown_' + nm, '')
    if lo in ('', 'undefined', 'None'):
        return r.get('ci_status_' + nm, '') or 'not read'
    sh = re.sub(r'\s*[\u2013\u2014-]\s*', ' to ', sh.strip()).replace('\u221e', 'unbounded')
    return sh or 'not read'


def total_text(n, card):
    """the Total Cohort card; where the card does not show the published total (rounded up to whole cases), both are given"""
    try:
        c, w = num(card), up(n)
    except (TypeError, ValueError):
        return card
    return card if (c == c and 0 <= c - w <= 2) else '%s (the card shows %s)' % ('{:,}'.format(w), card)


def same_ci(r, a, b):
    if r.get('ci_lo_' + a, '') in ('', 'undefined') or r.get('ci_lo_' + b, '') in ('', 'undefined'):
        return None
    return all(r['ci_%s_%s' % (c, a)] == r['ci_%s_%s' % (c, b)] for c in ('lo', 'hi', 'status', 'counts'))


hid = os.path.join(R, 'hybrid-identities.csv')
if os.path.exists(hid):
    for r in csv.DictReader(open(hid, encoding='utf-8')):
        for q, a, b in (('every case to the AI (Q = 0) against the Autonomous plan', 'autonomous', 'hybrid_q0'), ('every case to readers (Q = 1) against the Assistive plan', 'assistive', 'hybrid_q1')):
            fin = all(x not in ('', 'null', 'NaN', 'Infinity', 'undefined') for x in (r[a], r[b]))
            sa, sb = r['status_' + a], r['status_' + b]
            if fin:
                lo, hi, h, hc = up(r[a]), num(r['card_' + a]), up(r[b]), num(r['card_' + b])
                ok = (h == lo or h == hi) and sa == sb
                kind = 'identical' if float(r[a]) == float(r[b]) and hi == hc else ('equal as whole cases' if (h == lo and hi == hc) else ('equal to the single-mode card' if h == hi else 'different'))
            else:
                lo, h, ok, kind = float('nan'), float('nan'), (sa == sb and r[a] == r[b]), 'no total in either mode (%s)' % sa
            ci_ok = same_ci(r, a, b)
            if ci_ok is not None:
                ok = ok and ci_ok
            # the pooled rows that the Limited-sample section reads (one pooled cohort), where a design publishes them
            # (the record's kind names the mode that wrote it; the raw count and the target are compared)
            import json as _j
            pa, pb = r.get('pooled_' + a) or '', r.get('pooled_' + b) or ''
            pooled_note = ''
            if pa or pb:
                ja, jb = (_j.loads(pa) if pa else {}), (_j.loads(pb) if pb else {})
                same = bool(pa and pb) and ja.get('raw') == jb.get('raw') and ja.get('target') == jb.get('target')
                ok = ok and same
                pooled_note = '; pooled Limited-sample rows %s' % ('equal (raw minimum %s, target %s)' % (ja.get('raw'), ja.get('target')) if same else 'differ (raw minimum %s and target %s against %s and %s)' % (ja.get('raw'), ja.get('target'), jb.get('raw'), jb.get('target')))
            ci_note = ('planning intervals identical (limits %s and %s; draws %s)' % (r['ci_lo_' + a], r['ci_hi_' + a], r['ci_counts_' + a]) if ci_ok else
                       ('planning intervals differ (limits %s to %s against %s to %s; draws %s against %s)' % (r['ci_lo_' + a], r['ci_hi_' + a], r['ci_lo_' + b], r['ci_hi_' + b], r['ci_counts_' + a], r['ci_counts_' + b]) if ci_ok is False else 'planning intervals not read'))
            sid = ('preassigned-' if r['shares'].startswith('pre-assigned') else '') + ('unequal' if 'unequal shares' in r['shares'] else 'default')
            rows.append({'study': 'q', 'family': 'Hybrid workflow identities', 'design_id': 'q9-%s-%s-%s-%s' % (r['style'], r['outcome'], sid, 'q0' if 'Q = 0' in q else 'q1'),
                         'description': '%s; %s; %s%s; Hybrid with %s' % (OUT.get(r['outcome'], r['outcome']), 'FDA-style' if r['style'] == 'fda' else 'CAP-style, gold reference', r['shares'].replace('pre-assigned arms', 'Hybrid arms pre-assigned'), (' (' + r['shares_read'].split(' | ')[0] + ')') if 'unequal shares' in r['shares'] else '', q),
                         'quantity': 'identity', 'scope_value': lo, 'simulated': h, 'mcse': 0, 'n_sim': 0, 'criterion_met': 'TRUE' if ok else 'FALSE',
                         'note': '%s; published totals %s (single mode) and %s (Hybrid); Total Cohort cards %s and %s; status %s / %s; multiplicity correction %s; %s%s; interval single mode: %s; interval Hybrid: %s'
                                 % (kind, r[a], r[b], total_text(r[a], r['card_' + a]), total_text(r[b], r['card_' + b]), sa, sb, r.get('correction_used', ''), ci_note, pooled_note, ci_text(r, a), ci_text(r, b))})
pr = os.path.join(R, 'hybrid-prognostic-corrections.csv')
if os.path.exists(pr):
    P = list(csv.DictReader(open(pr, encoding='utf-8')))
    get = lambda st, d, c: [x for x in P if x['style_requested'] == st and x['design'] == d and x['correction_requested'] == c][0]
    CN = {'bonferroni': 'Bonferroni', 'holm': 'Holm'}
    for st in ('fda', 'cap-gold'):
        for single, hyb, q in (('Autonomous', 'Hybrid Q = 0', 'every case to the AI (Q = 0) against the Autonomous plan'), ('Assistive', 'Hybrid Q = 1', 'every case to readers (Q = 1) against the Assistive plan')):
            A, H = get(st, single, 'holm'), get(st, hyb, 'holm')
            assert A['correction'] == H['correction'] == 'holm', (A, H)   # the stored selection
            lo, hi, h = up(A['total_published']), num(A['total_card']), up(H['total_published'])
            ok = (h == lo or h == hi) and A['status'] == H['status']
            kind = 'identical' if (float(A['total_published']) == float(H['total_published']) and hi == num(H['total_card'])) else ('equal as whole cases' if h == lo else ('equal to the single-mode card' if h == hi else 'different'))
            used = ('correction used %s in both' % CN.get(A['correction_used'], A['correction_used'])) if A['correction_used'] == H['correction_used'] else ('correction used %s (single mode, where the correction card is %s) and %s (Hybrid)' % (CN.get(A['correction_used'], A['correction_used']), 'hidden' if A['correction_used'] != 'holm' else 'shown', CN.get(H['correction_used'], H['correction_used'])))
            rows.append({'study': 'q', 'family': 'Hybrid workflow identities', 'design_id': 'q9-%s-prognostic-time-to-event-holm-%s' % (st, 'q0' if 'Q = 0' in q else 'q1'),
                         'description': '%s; %s; Holm selected in both modes; Hybrid with %s' % (OUT['prognostic-time-to-event'], 'FDA-style' if st == 'fda' else 'CAP-style, gold reference', q),
                         'quantity': 'identity', 'scope_value': lo, 'simulated': h, 'mcse': 0, 'n_sim': 0, 'criterion_met': 'TRUE' if ok else 'FALSE',
                         'note': '%s; published totals %s (single mode) and %s (Hybrid); Total Cohort cards %s and %s; status %s / %s; multiplicity correction holm selected, %s; planning intervals not read; interval single mode: not read; interval Hybrid: not read'
                                 % (kind, A['total_published'], H['total_published'], A['total_card'], H['total_card'], A['status'], H['status'], used)})
    # the Hybrid management decision with Holm stored where the correction card is hidden, against the same plan as the page opens it
    for st in ('fda', 'cap-gold'):
        mg = [x for x in P if x['style_requested'] == st and x['design'] == 'Hybrid management decision']
        if len(mg) != 2:
            continue
        A, H = [x for x in mg if x['correction_requested'] == 'as the page opens'][0], [x for x in mg if x['correction_requested'] == 'holm'][0]
        assert A['endpoint'] == H['endpoint'] == 'mgmt-decision' and H['correction'] == 'holm', (A, H)
        same = all(A[c] == H[c] for c in ('total_published', 'total_card', 'status', 'correction_used', 'hybrid_correction', 'hybrid_claims', 'reader_claim_level', 'reader_claim_N', 'autonomous_part'))
        lo, h = up(A['total_published']), up(H['total_published'])
        rows.append({'study': 'q', 'family': 'Hybrid workflow identities', 'design_id': 'q9-%s-prognostic-mgmt-decision-holm-stored' % st,
                     'description': '%s, management decision; %s; Hybrid workflow as the page routes it (Q = %s in every stratum) with Holm selected before the endpoint was chosen (the correction card is hidden for this endpoint), against the same plan as the page opens it' % (OUT['prognostic-time-to-event'], 'FDA-style' if st == 'fda' else 'CAP-style, gold reference', H['Q'].split(' ')[0] if H['Q'] else 'default'),
                     'quantity': 'identity', 'scope_value': lo, 'simulated': h, 'mcse': 0, 'n_sim': 0, 'criterion_met': 'TRUE' if same else 'FALSE',
                     'note': '%s; published totals %s (as the page opens it) and %s (Holm stored); Total Cohort cards %s and %s; status %s / %s; correction used %s and %s; reader claim %s evaluable patients at the two-sided level %s, and %s at %s; planning intervals not read; interval single mode: not read; interval Hybrid: not read'
                             % ('identical' if same else 'different', A['total_published'], H['total_published'], A['total_card'], H['total_card'], A['status'], H['status'], CN.get(A['correction_used'], A['correction_used']), CN.get(H['correction_used'], H['correction_used']), A['reader_claim_N'], A['reader_claim_level'], H['reader_claim_N'], H['reader_claim_level'])})
# selective prediction: the requirement of the primary claim at the expected covered count, before and after the whole-number rule, for every
# design of family 4 (from the page's published record), and what sets each Total
sv = os.path.join(R, 'scope-values.json')
if os.path.exists(sv):
    import json
    SV = json.load(open(sv, encoding='utf-8'))
    out_e = []
    for k in sorted(x for x in SV if x.startswith('q4')):
        sp = (SV[k].get('obj') or {}).get('_v9335_sp') or {}
        if sp.get('status') != 'ok':
            continue
        terms = {'primary claim': sp.get('primaryTotal'), 'covered-case claims': sp.get('coveredTotal'), 'coverage-rate precision': sp.get('moeTotal')}
        sets = max((v or 0, n) for n, v in terms.items())[1]
        out_e.append({'design_id': k, 'primary_family': sp.get('primaryFamily') or 'planned at the expected covered count', 'primary_metric': sp.get('primaryMetric') or '',
                      'expected_count_total_before_whole_number_rule': sp.get('primaryExpectedRaw'), 'expected_count_total_whole_numbers': sp.get('primaryExpectedTotal'), 'primary_total': sp.get('primaryTotal'),
                      'covered_claims_total': sp.get('coveredTotal'), 'coverage_precision_total': sp.get('moeTotal'), 'total': sp.get('total'), 'card': SV[k]['cards'].get('nTotal'), 'set_by': sets})
    if out_e:
        w = csv.DictWriter(open(os.path.join(R, 'selective-prediction-requirements.csv'), 'w', newline='', encoding='utf-8'), fieldnames=list(out_e[0]))
        w.writeheader(); [w.writerow(x) for x in out_e]
order = ['Pearson correlation (Fisher z test)', 'Limits of agreement (exact, binned continuous)', 'Mean difference t interval (binned continuous, CAP-style)', 'Reader study, correlation (Meng-Rosenthal-Rubin; OR model on Fisher z)',
         'Reader study, difference in mean signed error (OR marginal-mean model)', 'Selective prediction (claims on the cases the AI answers)', 'Lower-bound target (CAP-style Se/Sp)', 'Management decision (McNemar)',
         'Risk reclassification (IDI)', 'Risk reclassification (NRI)', 'Three classes, one-vs-rest Se/Sp (Bonferroni)', 'Hybrid workflow identities']
unknown = sorted(set(r['family'] for r in rows) - set(order))
assert not unknown, unknown
rows = sorted(rows, key=lambda r: order.index(r['family']))        # stable: the order of the cells within a family is the order of the run
w = csv.DictWriter(open(os.path.join(R, 'summary.csv'), 'w', newline='', encoding='utf-8'), fieldnames=COLS)
w.writeheader()
for r in rows:
    w.writerow({c: r.get(c, '') for c in COLS})


def f(x, d=4):
    try:
        v = float(x)
    except (TypeError, ValueError):
        return ''
    return ('%.' + str(d) + 'f') % v if v == v else ''


QN = {'power': 'Power', 'type1': 'Type I error', 'coverage': 'Coverage', 'width_attainment': 'Half-width met', 'identity': 'Total'}
out = []
for fam in order:
    fr = [r for r in rows if r['family'] == fam]
    if not fr:
        continue
    out.append('**%s**\n' % fam)
    if fam == 'Hybrid workflow identities':
        out.append('| Design | Reference plan: Total | Hybrid: Total | Reference plan: planning interval | Hybrid: planning interval | Result |')
        out.append('|:---|---:|---:|:---|:---|:---|')
        for r in fr:
            cards = re.search(r'Total Cohort cards (.*?) and (.*?);', r['note'])
            iv = re.search(r'interval single mode: (.*?); interval Hybrid: (.*)$', r['note'])
            res = r['note'].split(';')[0] + ('; ' + re.search(r'(planning intervals [^;]*?)(?: \(|;|$)', r['note']).group(1) if 'planning intervals' in r['note'] else '')
            out.append('| %s | %s | %s | %s | %s | %s |' % (r['description'], cards.group(1) if cards else '', cards.group(2) if cards else '', iv.group(1) if iv else '', iv.group(2) if iv else '', res if r['criterion_met'] == 'TRUE' else '**no** (%s)' % res))
    else:
        out.append('| Design | Quantity | SCOPE states | Independent exact value | Simulated (Monte Carlo SE) | Within the criterion |')
        out.append('|:---|:---|---:|---:|---:|:---|')
        for r in fr:
            ex = re.search(r'independent exact value ([0-9.]+)', r['note'])
            sim = '%s (%s)' % (f(r['simulated']), f(r['mcse'])) if int(float(r['n_sim'] or 0)) > 0 else ''
            crit = {'TRUE': 'yes', 'FALSE': '**no**'}.get(r['criterion_met'], 'not applicable')
            out.append('| %s | %s | %s | %s | %s | %s |' % (r['description'], QN.get(r['quantity'], r['quantity']), f(r['scope_value']), ex.group(1) if ex else '', sim, crit))
    out.append('')
tables = '\n'.join(out)
open(os.path.join(R, 'tables.md'), 'w', encoding='utf-8').write(tables)
sm = os.path.join(HERE, 'summary.md')
if os.path.exists(sm):
    t = open(sm, encoding='utf-8').read()
    a, b = '<!-- TABLES:BEGIN (written by make_summary.py from results/summary.csv; do not edit by hand) -->', '<!-- TABLES:END -->'
    if a in t and b in t:
        t = t[:t.index(a) + len(a)] + '\n\n' + tables.rstrip('\n') + '\n\n' + t[t.index(b):]
        open(sm, 'w', encoding='utf-8').write(t)
# R-session.txt: the session of the latest run, and one line per run
sess = sorted(glob.glob(os.path.join(R, 'R-session-part-*.txt')), key=lambda s: run_time(s.replace('R-session-part-', 'summary-part-').replace('.txt', '.csv')))
if sess:
    last = open(sess[-1], encoding='utf-8').read().split('\n')
    cut = last.index('') if '' in last else len(last)
    info = [l for l in last if not re.match(r'^(run|families|simulated studies per cell|base seed) ', l)]
    runs = []
    for s in sess:
        d = dict(re.match(r'^(run|families|simulated studies per cell|base seed) (.*)$', l).groups() for l in open(s, encoding='utf-8').read().split('\n') if re.match(r'^(run|families|simulated studies per cell|base seed) ', l))
        runs.append('families %s: run %s; %s simulated studies per cell; base seed %s' % (d.get('families'), d.get('run'), d.get('simulated studies per cell'), d.get('base seed')))
    extra = os.path.join(R, 'software-node.txt')
    tail = open(extra, encoding='utf-8').read().rstrip('\n').split('\n') if os.path.exists(extra) else []
    open(os.path.join(HERE, 'R-session.txt'), 'w', encoding='utf-8').write('\n'.join(info).rstrip('\n') + '\n\nscript: sim_q.R (each cell sets its own seed)\n' + '\n'.join(runs) + '\n' + '\n'.join(tail) + '\n')
n_ok = sum(1 for r in rows if r['criterion_met'] == 'TRUE'); n_no = sum(1 for r in rows if r['criterion_met'] == 'FALSE'); n_na = len(rows) - n_ok - n_no
print('rows %d: within criterion %d, outside %d, no criterion %d' % (len(rows), n_ok, n_no, n_na))
for fam in order:
    fr = [r for r in rows if r['family'] == fam]
    print('  %-75s rows %3d  within %3d  outside %2d' % (fam, len(fr), sum(1 for r in fr if r['criterion_met'] == 'TRUE'), sum(1 for r in fr if r['criterion_met'] == 'FALSE')))
for r in rows:
    if r['criterion_met'] == 'FALSE':
        print('  OUTSIDE', r['design_id'], r['quantity'], 'scope', r['scope_value'], 'obs', r['simulated'], '|', r['note'][:140])
