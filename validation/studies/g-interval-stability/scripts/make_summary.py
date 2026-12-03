#!/usr/bin/env python3
"""summary.md of validation study (g), written from the result files so that no number is retyped.
   python3 validation/studies/g-interval-stability/scripts/make_summary.py
Reads results/headline.json, endpoint-stability.csv, status-accounting.csv, status-reasons.csv, unit-plan-draws.csv, derived-cards.csv,
parity.json, builds.json and table.md (all written by interval_stability.js and analyze.js)."""
import csv, json, math, os, statistics
HERE = os.path.dirname(os.path.abspath(__file__))
STUDY = os.path.dirname(HERE)
R = os.path.join(STUDY, 'results')
rd = lambda f: list(csv.DictReader(open(os.path.join(R, f), encoding='utf-8'))) if os.path.getsize(os.path.join(R, f)) else []
T = lambda x: str(x).strip().lower() == 'true'
loc = lambda n: format(int(round(float(n))), ',')
pct = lambda x, d=1: 'not defined' if x in ('Inf', 'Infinity') else ('%.' + str(d) + 'f%%') % (100 * float(x))
H = json.load(open(os.path.join(R, 'headline.json'), encoding='utf-8'))
B = json.load(open(os.path.join(R, 'builds.json'), encoding='utf-8'))
try:
    PAR = json.load(open(os.path.join(R, 'parity.json'), encoding='utf-8'))
except Exception:
    PAR = None
acct, ends, reasons, units, dcards = rd('status-accounting.csv'), rd('endpoint-stability.csv'), rd('status-reasons.csv'), rd('unit-plan-draws.csv'), rd('derived-cards.csv')
tables = open(os.path.join(R, 'table.md'), encoding='utf-8').read().strip().split('\n\n**Table ')
tables = [tables[0]] + ['**Table ' + t for t in tables[1:]]
tab = {t[len('**Table '):len('**Table ') + 1]: t.strip() for t in tables}

NAME = {'default-cap-imperfect': 'default page (Se/Sp, CAP-style, imperfect reference)', 'fda-sesp': 'FDA-style Se/Sp', 'fda-mcc': 'FDA-style MCC', 'cap-auroc': 'CAP-style AUROC', 'multi-label': 'multi-label Se/Sp', 'ordinal-gleason': 'ordinal weighted kappa (Gleason preset)',
        'binned-ki67': 'continuous binned agreement (Ki-67 breast preset)', 'corr-pearson': 'Pearson correlation', 'corr-calibration': 'calibration and R²', 'prognostic-prostate': 'prognostic validation (prostate preset)', 'assistive-reader': 'Assistive reader study',
        'hybrid': 'Hybrid workflow', 'training-foundation': 'fine-tuning of a foundation model', 'prognostic-training': 'prognostic training set', 'periodic-er': 'periodic ordinal check (ER preset)', 'periodic-prostate01': 'periodic Se/Sp check (prostate detection preset)',
        'units-in-part': 'objects in a part, within-part correlation 0.10', 'units-in-part-040': 'objects in a part, within-part correlation 0.40', 'units-in-part-040-parts': 'objects in a part, within-part correlation 0.40, two parts per patient (part-level design effect 1.5)'}
SIDE = {'interval_lower': 'lower', 'interval_upper': 'upper'}
nm = lambda i: NAME.get(i, i)
nDes = len(acct)
d5000 = [a['design_id'] for a in acct if int(a['draws_per_sequence']) == 5000]
d500 = [a['design_id'] for a in acct if int(a['draws_per_sequence']) != 5000]
A = {a['design_id']: a for a in acct}
L = []
w = L.append

w('# Validation study (g): stability and status accounting of the planning interval. Summary')
w('')
RR = H.get('reread') or None
# the commit of a build whose SHA-256 the result files record (named in the protocol)
COMMIT = {'0ed4f2865355007c7d399969cfb84ac88207a509120f709e49444e8568e16e00': 'dec0a1f9', 'abab23fba34f202ad827e841608e8ca727deeace8caf610f41b88c0b59f49386': 'aff1c7cc', 'edc77303a32b1ebe69caea0946089e94dd7cf3559299827c24c437befc763f65': 'cf107246', '5b412123f17272a36cfa3e01b18695a34c8bae7fcbee50b05f6a8ef4100f66e7': '2138b365'}
RREC = os.path.join(R, 'run-record.json')
RUNREC = json.load(open(RREC, encoding='utf-8')) if os.path.exists(RREC) else None
stored = [x for x in (RR or {}).get('stored_draws_sha256', []) if x != B['files']['index.html']]
w('Software under test: SCOPE 93.36 (`SCOPE_VERSION` "93.360", tag `v93.360`%s). Files measured: compressed build `index.html`, SHA-256 `%s`; readable build `pathology-ai-sample-size-calculator.html`, SHA-256 `%s` (`results/builds.json`; the values of `freeze/manifest-v93.360.tsv`). Protocol: `protocol.md` (design fixed on 2026-11-22; amendments of 2026-11-25, 2026-11-26 (two) and 2026-11-27, each written before the runs it governs%s). Every number below is read from the result files of this run by `scripts/make_summary.py`; Tables A to E are those of `results/table.md`.'
  % ((', commit `%s`' % COMMIT[B['files']['index.html']]) if B['files']['index.html'] in COMMIT else '', B['files']['index.html'], B['files']['pathology-ai-sample-size-calculator.html'],
     ('; registered (tag `%s`, `%s`) before this run%s, which repeated every stage of the protocol in full on the files measured, starting %s; run record `results/run-record.json`, with the start and end times in UTC%s' % (RUNREC.get('registration_tag'), {'prereg-93.36-r6': 'logs/preregistration-93.36-r6.md'}.get(RUNREC.get('registration_tag'), 'logs/preregistration-93.36.md'), (', under the dated deviation of the protocol for the sixth build of 93.36 (#654)' if RUNREC.get('round') == 'r6' else ''), RUNREC.get('started_utc'), ('; the record of the run on the fifth build is kept as `results/run-record-final.json`' if os.path.exists(os.path.join(R, 'run-record-final.json')) else ''))) if RUNREC else ''))
if RR and stored:
    w('')
    w('Every page read of the study (the page\'s own 500-draw run of every design, its printed texts and the cards beside the Total, the readable-build and worker runs, the exploratory check) was made on these files. Draws 501 to 5,000 of the page\'s sequence and the whole second sequence were computed on the compressed build of %s of the same release (SHA-256 `%s`), which differs from these files in page texts and in the records published beside the intervals, not in any quantity a draw records; they were kept because draws 1 to 500 of the page\'s sequence, repeated on these files, were identical to the stored ones (value, state and card quantities of every draw, with the same Total and planning distributions) in %d of %d designs (protocol, second amendment of 2026-11-26 and amendment of 2026-11-27). Each row of `results/interval-stability.csv` names the build its draws were computed on.'
      % (' and '.join(('commit `%s`' % COMMIT[x]) if x in COMMIT else 'another commit' for x in stored), '`, `'.join(stored), RR['identical'], RR['designs']))
w('')
w('## What was run')
w('')
w('- **Designs:** %d, at least one per pathway family, among them the default Assistive design (Total %s), the default Hybrid design (Total %s), a prognostic training set (Total %s) and three plans on units inside a part (Totals %s).'
  % (nDes, A['assistive-reader']['total_shown'] if 'assistive-reader' in A else 'not run', A['hybrid']['total_shown'] if 'hybrid' in A else 'not run', A['prognostic-training']['total_shown'] if 'prognostic-training' in A else 'not run', ', '.join(A[i]['total_shown'] for i in ('units-in-part', 'units-in-part-040', 'units-in-part-040-parts') if i in A)))
w('- **Stage 1, every design:** the page\'s own 500-draw run (the marker beside the Total, Live CI off), then draws 1 to 500 of two sequences (seeds 42 and 20261122) with the engine\'s own functions, every draw kept with its state and the kernel\'s reason.%s'
  % ((' On the files above the page\'s own run, its texts and cards and draws 1 to 500 of the page\'s sequence were read again for every design (%d of %d identical to the stored draws); the second sequence was not repeated.' % (RR['identical'], RR['designs'])) if (RR and stored) else ''))
if d500:
    w('- **Stage 2, %d of %d designs:** draws 501 to 5,000 of both sequences. The machine was shared with other work, and the time available did not allow stage 2 for %d designs: %s. These are reported with their 500-draw results only (1,000 draws each).'
      % (len(d5000), nDes, len(d500), '; '.join(nm(i) for i in d500)))
else:
    w('- **Stage 2, every design:** draws 501 to 5,000 of both sequences%s.' % ((' (the stored draws, computed on the compressed build SHA-256 `%s`)' % '`, `'.join(stored)) if (RR and stored) else ''))
if PAR:
    w('- **Reproducibility runs:** readable build (%s); background worker at 500 draws (%s); background worker at 5,000 draws (%s).' % (
        '; '.join(nm(r['id']) for r in PAR.get('readable', [])) or 'none', '; '.join(nm(r['id']) for r in PAR.get('worker500', [])) or 'none', '; '.join(nm(r['id']) for r in PAR.get('worker5000', [])) or 'none'))
D = H['draws']
w('- **Draws evaluated for the tables:** %s (%s finite, %s unattainable, %s unresolved, %s failed).' % (loc(D['total']), loc(D['finite']), loc(D['unattainable']), loc(D['unresolved']), loc(D['failed'])))
w('')

# ------------------------------------------------------------------ criterion 1
w('## Criterion 1. Reproducibility at a fixed seed')
w('')
idn = sum(1 for a in acct if T(a['identity_page_500']))
w('- **Page against the repeated loop.** In %d of %d designs the page\'s own 500-draw run published exactly the endpoints, the status and the four counts of draws 1 to 500 of the page\'s sequence.%s' % (
    idn, nDes, '' if idn == nDes else ' Not identical: ' + ', '.join(nm(a['design_id']) for a in acct if not T(a['identity_page_500'])) + '.'))
if PAR:
    rb = PAR.get('readable', [])
    if rb:
        ok = [r for r in rb if r['drawsIdentical'] and r['totalsIdentical']]
        w('- **Readable against compressed build.** %d of %d designs gave the same Total and the same 500 draws, value by value and state by state (%s).' % (len(ok), len(rb), '; '.join(nm(r['id']) for r in rb)))
    w5 = PAR.get('worker500', [])
    if w5:
        ok = [r for r in w5 if r['identical']]
        fin = [r for r in w5 if (r.get('automaticRunAtDefaultLimit') or {}).get('finished')]
        stp = [r for r in w5 if (r.get('automaticRunAtDefaultLimit') or {}).get('stoppedAtTimeLimit')]
        s = '- **Background worker against the page, 500 draws.** In %d of %d designs the worker published exactly the endpoints, the status, the counts and the printed text of the page\'s own run (%s).' % (len(ok), len(w5), '; '.join(nm(r['id']) for r in w5))
        if fin:
            s += ' The automatic run finished inside the default time limit of 180 s in %d of %d designs (%s).' % (len(fin), len(w5), '; '.join('%s after %s s' % (nm(r['id']), loc(r['automaticRunAtDefaultLimit']['seconds'])) for r in fin))
        if stp:
            s += ' On the shared machine the automatic run was stopped at the default time limit of 180 s in %d of %d designs (%s); the page then printed "%s", and the comparison was made after the limit had been raised to 3,600 s.' % (
                len(stp), len(w5), '; '.join(nm(r['id']) for r in stp), stp[0]['automaticRunAtDefaultLimit'].get('printed', '').strip())
        w(s)
    wk = PAR.get('worker5000', [])
    if wk:
        ok = [r for r in wk if r['identical']]
        w('- **Background worker with the draws field at 5,000.** In %d of %d designs the worker published exactly the endpoints, the status and the counts of draws 1 to 5,000 of the page\'s sequence (%s).' % (len(ok), len(wk), '; '.join(nm(r['id']) for r in wk)))
    else:
        w('- **Background worker with the draws field at 5,000.** Not run in the time available.')
if RR and stored:
    w('- **The stored draws repeated on the files measured.** In %d of %d designs, draws 1 to 500 of the page\'s sequence repeated on the files above gave the same value, state and card quantities in every draw as the stored draws, with the same Total, planning distributions and engine summary.' % (RR['identical'], RR['designs']))
if d5000:
    w('- **A sequence continued on a fresh page.** In all %d designs of stage 2, both sequences repeated their first 20 draws exactly before they were continued (the script stops otherwise).' % len(d5000))
allrep = idn == nDes and (not (RR and stored) or RR['identical'] == RR['designs']) and (not PAR or all(r['drawsIdentical'] and r['totalsIdentical'] for r in PAR.get('readable', [])) and all(r['identical'] for r in PAR.get('worker500', [])) and all(r['identical'] for r in PAR.get('worker5000', [])))
w('')
w('**Criterion 1: %s.**' % ('met in every check that was run' if allrep else 'not met in every check (see above)'))
w('')

# ------------------------------------------------------------------ criterion 2
w('## Criterion 2. Movement between two sequences of draws')
w('')
w(tab['A'])
w('')
b5, b50 = H['between_sequences_500'], H['between_sequences_5000']
e500 = len(ends)
in500 = sum(1 for e in ends if T(e['within_10pct_at_500']))
e5000 = [e for e in ends if e['within_3pct_at_5000'] != '']
in5000 = sum(1 for e in e5000 if T(e['within_3pct_at_5000']))
w('- **500 draws (the default), %d designs, %d endpoints.** %d of %d endpoints agreed between the two sequences within 10%%. Over the endpoints that are finite in both sequences (%d), the difference had a median of %s and a maximum of %s; lower endpoints: median %s, maximum %s; upper endpoints: median %s, maximum %s.'
  % (nDes, e500, in500, e500, b5['all_finite']['n'], pct(b5['all_finite']['median']), pct(b5['all_finite']['max']), pct(b5['lower']['median']), pct(b5['lower']['max']), pct(b5['upper_finite']['median']), pct(b5['upper_finite']['max'])))
if e5000:
    w('- **5,000 draws, %d designs, %d endpoints.** %d of %d endpoints agreed within 3%%. Over the finite endpoints (%d): median %s, maximum %s; lower endpoints: median %s, maximum %s; upper endpoints: median %s, maximum %s. For the same %d designs at 500 draws the median was %s and the maximum %s.'
      % (len(d5000), len(e5000), in5000, len(e5000), b50['all_finite']['n'], pct(b50['all_finite']['median']), pct(b50['all_finite']['max']), pct(b50['lower']['median']), pct(b50['lower']['max']), pct(b50['upper_finite']['median']), pct(b50['upper_finite']['max']),
         len(d5000), pct(b5['designs_with_5000_only']['median']), pct(b5['designs_with_5000_only']['max'])))
    s1, s2 = H['rel_block_sd_500'], H['rel_order_statistic_se_5000']
    w('- **Monte Carlo standard error of an endpoint** (designs with 5,000 draws). At 500 draws, the standard deviation of the endpoint over 20 disjoint blocks, relative to the pooled endpoint: median %s, maximum %s (lower endpoints: median %s, maximum %s; finite upper endpoints: median %s, maximum %s). At 5,000 draws, the order-statistic estimate: median %s, maximum %s.'
      % (pct(s1['all_finite']['median']), pct(s1['all_finite']['max']), pct(s1['lower']['median']), pct(s1['lower']['max']), pct(s1['upper_finite']['median']), pct(s1['upper_finite']['max']), pct(s2['all_finite']['median']), pct(s2['all_finite']['max'])))
out = [e for e in ends if not T(e['criterion_met'])]
if out:
    w('- **Outside a threshold: %d endpoints.**' % len(out))
    for e in out:
        a = A[e['design_id']]
        bits = []
        if not T(e['within_10pct_at_500']):
            bits.append('%s between sequences at 500 draws (threshold 10%%)' % ('one sequence unbounded and the other finite' if e['rel_diff_seeds_500'] == 'Inf' else pct(e['rel_diff_seeds_500'])))
        if e['within_3pct_at_5000'] != '' and not T(e['within_3pct_at_5000']):
            bits.append('%s at 5,000 draws (threshold 3%%)' % ('one sequence unbounded and the other finite' if e['rel_diff_seeds_5000'] == 'Inf' else pct(e['rel_diff_seeds_5000'])))
        if e['endpoint'] == 'interval_upper':
            sh = float(a['share_unattainable'])
            cause = ('%s of %s pooled draws are unattainable (%s), so the upper endpoint sits beside an unbounded tail' % (loc(a['pooled_unattainable']), loc(a['pooled_draws']), pct(sh))) if sh >= 0.01 else (
                ('a long upper tail of the Total over the planning inputs (%s of %s pooled draws are unattainable)' % (loc(a['pooled_unattainable']), loc(a['pooled_draws']))) if sh > 0 else 'a long upper tail of the Total over the planning inputs')
        else:
            cause = ('a long, thinly populated lower tail: the interval is very wide (its upper endpoint is unbounded, with %s of %s pooled draws unattainable)' % (loc(a['pooled_unattainable']), loc(a['pooled_draws']))) if int(a['pooled_unattainable']) > 0 else 'a long, thinly populated lower tail'
        w('  - %s, %s endpoint: %s. Cause: %s.' % (nm(e['design_id']), SIDE[e['endpoint']], ' and '.join(bits), cause))
else:
    w('- **Outside a threshold:** none.')
ub = H['unbounded_upper']
if ub:
    w('- **Unbounded upper endpoints** (pooled draws): %s. Where the share of unattainable draws is close to 2.5%%, a 500-draw interval can be bounded in one sequence and unbounded in another.' % '; '.join(
        '%s, %s of %s draws unattainable%s' % (nm(u['design']), loc(u['unattainable_pooled']), loc(u['pooled_draws']), (', upper endpoint unbounded in %d of 20 blocks of 500' % u['blocks_unbounded_of_20']) if u['blocks_unbounded_of_20'] is not None else '') for u in ub))
w('')
w('**Criterion 2: %d of %d endpoints at 500 draws inside 10%%%s.**' % (in500, e500, ('; %d of %d endpoints at 5,000 draws inside 3%%' % (in5000, len(e5000))) if e5000 else '; 5,000 draws not run'))
w('')

# ------------------------------------------------------------------ criterion 3
w('## Criterion 3. Status accounting')
w('')
w(tab['B'])
w('')
SA = H['status_accounting']
w('- **All checks.** In %d of %d designs every accounting check held: the four counts add up to the draws requested in the page\'s run and in both sequences; the status is `ok` exactly when no draw is unresolved or failed; the page\'s counts equal those of the repeated loop; every draw that is not finite carries a kernel status or reason code of its state; the text beside the Total, the sticky bar and the methods paragraph give the printed limits (rounded outward and moved by the card\'s rounding overhead), with the counts when the interval is unbounded or conditional on the resolved draws; a finite interval with unattainable draws states their number in both marker tooltips and in the methods paragraph; no draw failed; every interval printed beside another count equals its rule recomputed from the draws, and every record of the published result agrees (below).%s'
  % (SA['designs_all_checks_hold'], nDes, '' if SA['designs_all_checks_hold'] == nDes else ' Not all checks: ' + '; '.join('%s (%s)' % (nm(x['design']), ', '.join(x['failed_checks'])) for x in SA['designs_failing']) + '.'))
ua = SA['designs_with_unattainable_draws']
if ua:
    w('- **Unattainable draws** occurred in %d designs: %s. In the other %d designs every draw was finite.' % (len(ua), '; '.join('%s %s of %s (%s; 95%% interval %s to %s)' % (nm(u['design']), loc(u['unattainable']), loc(u['pooled_draws']), pct(u['share']), pct(u['wilson'][0]), pct(u['wilson'][1])) for u in ua),
                                                                                                    nDes - len(set(u['design'] for u in ua) | set(u['design'] for u in SA['designs_with_unresolved_draws']) | set(SA['designs_with_failed_draws']))))
ur = SA['designs_with_unresolved_draws']
if ur:
    w('- **Unresolved draws** (the search stopped at its budget) occurred in %d design%s: %s. A run that contains one has the status `incomplete`: SCOPE reports no unconditional interval for it and gives the interval of the resolved draws (marked † in Table A).' % (len(ur), '' if len(ur) == 1 else 's', '; '.join('%s %s of %s (%s; 95%% interval %s to %s)' % (nm(u['design']), loc(u['unresolved']), loc(u['pooled_draws']), pct(u['share'], 2), pct(u['wilson'][0], 2), pct(u['wilson'][1], 2)) for u in ur)))
else:
    w('- **Unresolved draws:** none in any design.')
w('- **Failed draws:** %s.' % ('none in any design' if not SA['designs_with_failed_draws'] else ', '.join(nm(i) for i in SA['designs_with_failed_draws'])))
ov = H.get('rounding_overhead') or []
if ov:
    w('- **The printed limits and the card.** In %d design%s the Total card shows the counts of its rows, each rounded up, added, and the page moves both printed limits by that rounding overhead, so that the interval is on the scale of the number on the card: %s. In the other %d designs the card shows the unrounded Total rounded up and the printed limits are the endpoints of the draws rounded outward.%s'
      % (len(ov), '' if len(ov) == 1 else 's', '; '.join('%s, card %s, unrounded Total %s, overhead %d' % (nm(o['design']), o['total_shown'], format(float(o['unrounded_total']), ',.2f'), int(o['d'])) for o in ov), nDes - len(ov), (' In every design the Results tile, the sticky bar and the methods paragraph printed these limits.' if all(T(a['check_printed_text']) and T(a['check_methods_clause']) for a in acct) else ' Designs whose texts do not all print these limits: ' + '; '.join(nm(a['design_id']) for a in acct if not (T(a['check_printed_text']) and T(a['check_methods_clause']))) + '.')))
fewU = [a for a in acct if a['page_500_status'] == 'ok' and int(a['page_500_unattainable']) > 0 and 'unbounded' not in a['page_500_printed']]
for a in fewU:
    w('- **A finite interval with unattainable draws** (%s, %s of 500 draws of the page\'s run): the text beside the Total reads "%s"; the tooltip of its marker reads "%s"; the tooltip of the sticky bar\'s marker reads "%s"; the methods clause reads "%s". Check %s.'
      % (nm(a['design_id']), a['page_500_unattainable'], a['page_500_printed'], a['page_500_marker_title'], a['page_500_sticky_marker_tooltip'], a['page_500_methods_clause'], 'held' if T(a['check_unattainable_count_stated']) else '**not met**'))
# reasons by state and code
agg = {}
for r in reasons:
    k = (r['design_id'], r['state'], r['kernel_status'], r['reason_codes'])
    a = agg.setdefault(k, {'count': 0, 'example': r['example_message'], 'ok': T(r['reason_consistent_with_state'])})
    a['count'] += int(r['count'])
if agg:
    w('- **Reasons of the draws that are not finite** (both sequences; `results/status-reasons.csv`):')
    w('')
    w('| Design | State | Kernel status | Reason code | Draws | Example of the kernel\'s message |')
    w('|---|---|---|---|---:|---|')
    for (i, st, ks, rc), a in agg.items():
        w('| %s | %s | %s | `%s` | %s | %s |' % (nm(i), st, ks, rc, loc(a['count']), a['example'].replace('|', '/')[:260]))
    w('')
inc, unb = SA['page_runs_incomplete'], SA['page_runs_unbounded']
w('- **What the printed interval summarizes** (the page\'s own 500-draw run):')
kinds = {}
for a in acct:
    kinds.setdefault(a['page_500_interval_summarizes'], []).append(a)
for k, v in kinds.items():
    w('  - %s: %d design%s (%s).' % (k[0].upper() + k[1:], len(v), '' if len(v) == 1 else 's', '; '.join('%s, printed "%s"' % (nm(a['design_id']), a['page_500_printed']) for a in v)))
gen = next((a['page_500_methods_general'] for a in acct if a.get('page_500_methods_general')), '')
if gen:
    w('- **The methods paragraph** says of every design: "%s"' % gen)
ex = [a for a in acct if a['page_500_status'] != 'ok'] or [a for a in acct if 'unbounded' in a['page_500_printed']]
for a in ex[:2]:
    w('  - Its clause for the %s: "%s"' % (nm(a['design_id']), a['page_500_methods_clause']))
DC = H.get('derived_cards') or {}
if dcards:
    w('')
    w('### The intervals beside the other counts')
    w('')
    w(tab['E'])
    w('')
    chk = [r for r in dcards if T(r['checked']) and r['printed_equals_rule'] != '']
    own = [r for r in chk if r['rule'].startswith('c:')]
    ruleA = [r for r in chk if r['rule'].startswith('a:')]
    ruleB = [r for r in chk if r['rule'].startswith('b:')]
    recs = [r for r in chk if r['record_equals_rule'] != '']
    w('- **Printed intervals.** %d intervals printed beside a count other than the Total in %d designs were recomputed from draws 1 to 500 of the page\'s sequence: %d by rule (a), %d by rule (b) and %d by rule (c), the percentiles of the card\'s own quantity. %d of %d equal the rule\'s value to the last printed digit.'
      % (len(chk), DC.get('designs_with_cards', 0), len(ruleA), len(ruleB), len(own), sum(1 for r in chk if T(r['printed_equals_rule'])), len(chk)))
    w('- **Records of the published result.** Of these cards, %d have a record of their quantity in the result the page publishes (`confidenceIntervals.sampleSize`); %d of %d records hold the rule\'s limits.' % (len(recs), sum(1 for r in recs if T(r['record_equals_rule'])), len(recs)))
    def recTxt(r):
        m = r['record_method']
        if 'point_only' in m:
            return 'an entry with the point only and no limits (method `%s`)' % m
        lo, hi = r['record_lower'], r['record_upper']
        lim = ('%s to %s' % (loc(lo), 'unbounded' if hi in ('Inf', 'Infinity') else loc(hi))) if lo not in ('', 'NaN') else 'no limits'
        return '%s (method `%s`; these are the limits of the quick estimate shown before the simulation finished)' % (lim, m) if ('first_order' in m or 'closed_form' in m) else '%s (method `%s`)' % (lim, m)
    badP = [r for r in chk if str(r['printed_equals_rule']).lower() == 'false']
    badR = [r for r in chk if str(r['record_equals_rule']).lower() == 'false']
    if badP:
        w('- **Printed intervals that differ from their rule:**')
        for r in badP:
            w('  - %s, %s: printed "%s", rule "%s".' % (nm(r['design_id']), r['card_name'], r['printed'], r['expected']))
    if badR:
        w('- **Records that differ from the printed interval and its rule** (the printed interval equals the rule in each case):')
        for r in badR:
            w('  - %s, %s: printed "%s"; record %s.' % (nm(r['design_id']), r['card_name'], r['printed'], recTxt(r)))
    su = [r for r in chk if r['card'].startswith('per-stratum row') and 'unbounded' in r['printed']]
    if su:
        ds = sorted(set(r['design_id'] for r in su))
        w('- **Rows of the per-stratum table beside an unbounded Total.** In %s the %d rows print their share of the number on the Total card times its printed lower limit, rounded down, and "unbounded" (for example %s for %s patients); %d of %d equal rule (a).'
          % ('; '.join(nm(i) for i in ds), len(su), '"%s"' % su[0]['printed'], loc(su[0]['card_number']), sum(1 for r in su if T(r['printed_equals_rule'])), len(su)))
    sw = DC.get('strata_rows_without_interval') or []
    if sw:
        ds = sorted(set(x['design'] for x in sw))
        w('- **Rows without an interval.** In %s the per-stratum table prints no interval beside %d row%s (the Total\'s upper limit is unbounded); nothing is printed there that the check could compare.' % ('; '.join(nm(i) for i in ds), len(sw), '' if len(sw) == 1 else 's'))
    nc = [r for r in dcards if not T(r['checked']) and 'not a count' in r['rule']]
    if nc:
        grp = {}
        for r in nc:
            grp.setdefault(r['card_name'], set()).add(r['design_id'])
        w('- **Intervals that are not counts** (recorded, not part of the check): %s.' % '; '.join('%s (%d design%s)' % (k, len(v), '' if len(v) == 1 else 's') for k, v in sorted(grp.items(), key=lambda kv: -len(kv[1]))))
w('')
w('**Criterion 3: met in %d of %d designs.**' % (SA['designs_all_checks_hold'], nDes))
w('')

# ------------------------------------------------------------------ criterion 4
if units:
    w('## Criterion 4. Plans on units inside a part')
    w('')
    w(tab['C'])
    w('')
    okU = sum(1 for u in units if T(u['criterion_met']))
    w('- In %d of %d runs (design × sequence; %s draws in all) the combined design effect of every draw equaled the drawn part-level effect times the unit effect recomputed for that draw (largest relative difference %.1e), and every drawn part-level effect lay between 1 and 5.'
      % (okU, len(units), loc(sum(int(u['draws']) for u in units)), max(float(u['max_relative_error_of_product']) for u in units)))
    for i in dict.fromkeys(u['design_id'] for u in units):
        us = [u for u in units if u['design_id'] == i]
        a = A[i]
        rng = lambda lo, hi, what: ('%s was %.2f in every draw' % (what, lo)) if abs(hi - lo) < 1e-9 else ('%s ranged from %.2f to %.2f' % (what, lo, hi))
        w('- %s: entered part-level effect %.2f, unit effect %.2f, combined %.2f; Total %s; the page prints %s. Over the %s draws, %s, %s, and %s (medians of the two sequences %s). %s of the pooled draws had a Total below the unrounded Total of the plan.'
          % (nm(i)[0].upper() + nm(i)[1:], float(us[0]['entered_part_level_deff']), float(us[0]['entered_unit_effect']), float(us[0]['entered_combined_deff']), a['total_shown'], a['page_500_printed'].replace(' – ', ' to '), loc(sum(int(u['draws']) for u in us)),
             rng(min(float(u['drawn_part_level_min']) for u in us), max(float(u['drawn_part_level_max']) for u in us), 'the part-level effect'), rng(min(float(u['drawn_unit_effect_min']) for u in us), max(float(u['drawn_unit_effect_max']) for u in us), 'the recomputed unit effect'),
             rng(min(float(u['drawn_combined_min']) for u in us), max(float(u['drawn_combined_max']) for u in us), 'the combined effect'), ' and '.join('%.2f' % float(u['drawn_combined_median']) for u in us), pct(a['share_of_draws_below_total'], 0)))
    # with a constant unit effect and a part-level effect of 1, the interval is the interval of the same claim on parts times the unit effect
    E = {(e['design_id'], e['endpoint']): float(e['seed42_500']) for e in ends if e['seed42_500'] not in ('Inf', '')}
    if ('fda-sesp', 'interval_lower') in E:
        rat = []
        for i in dict.fromkeys(u['design_id'] for u in units):
            us = [u for u in units if u['design_id'] == i]
            if abs(float(us[0]['entered_part_level_deff']) - 1) < 1e-12 and (i, 'interval_lower') in E:
                rat.append('%s: %.4f and %.4f for a unit effect of %.2f' % (nm(i), E[(i, 'interval_lower')] / E[('fda-sesp', 'interval_lower')], E[(i, 'interval_upper')] / E[('fda-sesp', 'interval_upper')], float(us[0]['entered_unit_effect'])))
        if rat:
            w('- The same claim on parts is the FDA-style Se/Sp design of this study (Total %s). Where the part-level effect is 1 and the unit effect is the same in every draw, the 500-draw endpoints of the unit plan divided by those of the plan on parts (lower and upper) are %s. The interval of a unit plan is therefore on the scale of its Total.'
              % (A['fda-sesp']['total_shown'], '; '.join(rat)))
    w('')
    w('**Criterion 4: met in %d of %d runs.**' % (okU, len(units)))
    w('')

# ------------------------------------------------------------------ description
w('## Described, not a criterion: where the Total lies among its draws')
w('')
below = [float(a['share_of_draws_below_total']) for a in acct]
outside = SA['total_outside_page_interval']
w('The Total is the design at the entered inputs; the interval is the central 95%% of the Totals of the draws. Over the %d designs, the share of pooled draws with a Total below the unrounded Total of the plan ranged from %s to %s (median %s). %s'
  % (nDes, pct(min(below), 0), pct(max(below), 0), pct(statistics.median(below), 0),
     ('The Total lay outside the page\'s 500-draw interval in %d designs: %s.' % (len(outside), '; '.join('%s (Total %s, interval %s, %s of draws below the Total)' % (nm(o['design']), loc(math.ceil(o['total'] - 1e-9)), o['printed'].replace(' – ', ' to '), pct(o['share_of_draws_below_total'], 0)) for o in outside))) if outside else 'The Total lay inside the page\'s 500-draw interval in every design.'))
w('')

# ------------------------------------------------------------------ run time
w('## Run time')
w('')
w(tab['D'])
w('')
pr = H['page_run_500_seconds']
w('The page\'s own 500-draw run took a median of %s s (maximum %s s) on the shared machine.' % (loc(pr['median']), loc(pr['max'])))
w('')
# ------------------------------------------------------------------ limitations and deviations (written by hand, numbers from the result files)
few = [a for a in acct if a['page_500_status'] == 'ok' and 0 < int(a['page_500_unattainable']) and 'unbounded' not in a['page_500_printed']]
w('## Limitations')
w('')
w('- **What the study measures.** The study measures the Monte Carlo error of the printed interval and the bookkeeping of its draws. It does not judge whether the planning distributions of section 03 describe a user\'s real uncertainty about the inputs.')
w('- **One seed on the page.** SCOPE always starts from seed 42, which makes a reopened plan show the same interval, but a user cannot see on the page how far the interval would move with other random numbers. The second sequence of this study was produced by calling the engine\'s functions from a script. On the page, the only control of Monte Carlo error is the number of draws.')
w('- **Two sequences.** The difference between two sequences is a single realization of the Monte Carlo error of each endpoint. The standard deviation over 20 disjoint blocks, available for the designs with 5,000 draws, is the steadier measure.')
w('- **Upper endpoints beside an unbounded tail.** When the share of unattainable draws is near 2.5%, the same design can print a finite upper endpoint in one 500-draw run and "unbounded" in another. More draws settle which it is; they do not make the tail lighter.')
unstated = [a for a in few if not T(a.get('check_unattainable_count_stated', 'true'))]
if unstated:
    w('- **Counts that the page does not print.** When some draws are unattainable but fewer than 2.5%% of them, the interval has two finite endpoints, and the number of unattainable draws is not stated everywhere it should be (in this run: %s). The four counts are in the published result in every case.'
      % '; '.join('%s, %s of 500 draws, printed "%s"' % (nm(a['design_id']), a['page_500_unattainable'], a['page_500_printed']) for a in unstated))
if few:
    w('- **Where the number of unattainable draws is stated.** When fewer than 2.5%% of the draws are unattainable, the interval has two finite endpoints: the text beside the Total gives only the limits, and the number of unattainable draws is in the tooltips of the two markers and in the methods paragraph (in this run: %s).'
      % '; '.join('%s, %s of 500 draws' % (nm(a['design_id']), a['page_500_unattainable']) for a in few))
if d500:
    e500 = {e['design_id']: max(float(x['rel_diff_seeds_500']) for x in ends if x['design_id'] == e['design_id'] and x['rel_diff_seeds_500'] not in ('Inf', '')) for e in ends}
    w('- **Which designs have 5,000 draws.** Stage 2 ran the unit plans first and then the other designs in ascending order of the time per draw, so the %d designs without 5,000 draws are the most expensive ones: %s. They include designs with a heavy or unbounded upper tail. The figures at 5,000 draws describe the %d designs that were run, not all %d, and are likely to be more favorable than figures over all designs would be.'
      % (len(d500), '; '.join('%s (largest difference between sequences at 500 draws %s)' % (nm(i), pct(e500[i])) for i in d500), len(d5000), nDes))
badRec = [r for r in dcards if str(r.get('record_equals_rule')).lower() == 'false']
if badRec:
    byD = {}
    for r in badRec:
        byD.setdefault(r['design_id'], []).append(r)
    def _recTxt(r):
        m = r['record_method']
        if 'point_only' in m:
            kind = 'the point only'
        else:
            kind = ('%s to %s' % (loc(r['record_lower']), loc(r['record_upper']))) if r['record_lower'] not in ('', 'NaN') else 'no limits'
            if 'first_order' in m or 'closed_form' in m:
                kind += ', the quick estimate'
        return '%s: printed "%s", record %s' % (r['card_name'], r['printed'], kind)
    allUnb = all('unbounded' in A[i]['page_500_printed'] for i in byD)
    w('- **Records of the cards%s.** In %d design%s%s, the page prints the Monte Carlo interval of a card, while the result it publishes (`confidenceIntervals.sampleSize`) keeps another entry for that card: %s. The Download copies the printed text of each card, so the saved file agrees with the page; the published result does not.'
      % (' beside an unbounded Total' if allUnb else '', len(byD), '' if len(byD) == 1 else 's', ' whose Total has an unbounded upper limit' if allUnb else '', '; '.join('%s (%s)' % (nm(i), '; '.join(_recTxt(r) for r in v)) for i, v in byD.items())))
w('- **Thresholds.** The 10% and 3% thresholds are descriptive: they were fixed in advance to have something to report against, not derived from a requirement on the plan.')
w('- **Run times.** The run shared its computer with other heavy work, so the times of Table D overstate the time on an idle computer by a factor that this study did not measure.')
w('')
w('## Deviations from the protocol')
w('')
if d500:
    w('- **Stage 2 was not run for every design.** As the protocol allows, the designs that stage 2 did not reach in the time available are reported with 500 draws per sequence: %s. Their rows of Table A read "not run" in the 5,000-draw columns, and their Monte Carlo standard error is the order-statistic estimate from 1,000 pooled draws (`results/endpoint-stability.csv`, column `os_se_500`).' % '; '.join(nm(i) for i in d500))
else:
    w('- Stage 2 was run for every design.')
if PAR is not None:
    planned5000 = ['default-cap-imperfect', 'binned-ki67']
    done5000 = [r['id'] for r in PAR.get('worker5000', [])]
    miss = [i for i in planned5000 if i not in done5000]
    if miss:
        w('- **Worker run at 5,000 draws.** Planned for two designs; not run for %s in the time available.' % ' and '.join(nm(i) for i in miss))
    planned500 = ['default-cap-imperfect', 'binned-ki67', 'hybrid', 'assistive-reader', 'units-in-part', 'units-in-part-040', 'units-in-part-040-parts']
    done500 = [r['id'] for r in PAR.get('worker500', [])]
    doneR = [r['id'] for r in PAR.get('readable', [])]
    miss = [i for i in planned500 if i not in done500 or i not in doneR]
    if miss:
        w('- **Readable build and worker run at 500 draws.** Planned for seven designs; not run for %s in the time available.' % ', '.join(nm(i) for i in miss))
else:
    w('- **Reproducibility runs on the readable build and in the worker** were not run in the time available.')
w('- **Order of the runs** (`scripts/run_all.sh`): the pilot, stage 1, the readable-build and worker runs at 500 draws, stage 2, the worker runs at 5,000 draws, then the exploratory check. One page ran at a time. The order enters no result.')
if RR and stored:
    w('- **Page reads repeated on the files measured** (protocol, second amendment of 2026-11-26, repeated on these files by the amendment of 2026-11-27; `scripts/run_reread.sh`): stage 1 without the second sequence for every design, then the readable-build and worker runs and the exploratory check. Not repeated: the timing pilot (it enters no result), the second sequence and stage 2, whose draws are those stored from the compressed build SHA-256 `%s`, kept because the repeated draws were identical in %d of %d designs. The run times of Table D come from both runs (its caption says which).' % ('`, `'.join(stored), RR['identical'], RR['designs']))
w('- **Added after the results had been seen (exploratory):** the comparison of the conditional interval in the tooltip and in the methods paragraph (below).')
w('')
ub_file = os.path.join(R, 'unresolved-branch-check.json')
if os.path.exists(ub_file):
    U = json.load(open(ub_file, encoding='utf-8'))
    p1, p3, ck = U['part1'], U['part3'], U['checks']
    w('## Exploratory check: the unresolved branch')
    w('')
    p0 = U.get('part0')
    w('A run may contain no unresolved draw, so the runs above need not show what SCOPE does with one. The check stated in the protocol starts no Monte Carlo run (`scripts/unresolved_branch_check.js`, `results/unresolved-branch-check.json`).%s'
      % ((' This run contained %s unresolved draw%s (criterion 3 above).' % (loc(D['unresolved']), '' if D['unresolved'] == 1 else 's')) if D['unresolved'] else ' This run contained no unresolved draw (criterion 3 above).'))
    w('')
    if p0:
        w('- **Where the inputs of the check come from.** The planning inputs written out in the script are those of draw %s of the second sequence (seed %s) of the default Hybrid design: regenerated with the page\'s own `_v9307_perturb`, they differ from the listed inputs by at most %.0e.'
          % (loc(p0['draw']), p0['sequenceSeed'], p0['largestAbsoluteDifferenceFromTheListedInputs']) if p0['largestAbsoluteDifferenceFromTheListedInputs'] > 0 else
          '- **Where the inputs of the check come from.** The planning inputs written out in the script are those of draw %s of the second sequence (seed %s) of the default Hybrid design: regenerated with the page\'s own `_v9307_perturb`, they are identical to the listed inputs.' % (loc(p0['draw']), p0['sequenceSeed']))
    s2 = U.get('stage2Draw4598')
    w('- **One kernel evaluation of the default Hybrid design** (Total %s) at those inputs: the kernel returned status `%s`%s%s, and the draw was counted as **%s**%s.'
      % (loc(p1['baseTotal']), p1['kernelStatus'], (' with Total %s' % (loc(float(p1['kernelTotal'])) if p1['kernelTotal'] not in ('NaN', 'Infinity', None) else p1['kernelTotal'])) if p1['kernelStatus'] == 'ok' else '',
         (' and the reason code `%s` ("%s")' % (', '.join(p1['reasonCodes']), p1['reasonMessage'])) if p1.get('reasonCodes') else '', p1['drawState'],
         ('; the same draw of stage 2 of this run was %s%s, so the check and the run agree' % (s2['state'], (' (computed on the compressed build SHA-256 `%s`, the check on the files above)' % s2['buildSha256']) if s2.get('buildSha256') and s2['buildSha256'] != U.get('buildSha256') else '')) if (s2 and s2['state'] == p1['drawState']) else ('; the same draw of stage 2 of this run was %s' % s2['state'] if s2 else '')))
    w('- **The classifier on each reason code.** A result with the reason code %s was counted as unresolved in %d of %d cases; with `assistive-arm-unattainable` as %s; without a declared reason as %s.'
      % (', '.join('`%s`' % x['reasonCode'] for x in U['part2'][:6]), sum(1 for x in U['part2'][:6] if x['state'] == 'unresolved'), 6, U['part2'][6]['state'], 'failed' if ck['undeclared_reason_is_failed'] else 'another state (' + U['part2'][7]['state'] + ')'))
    w('- **500 draws of which one is unresolved** (499 finite Totals): status `%s`; counts %d finite, %d unattainable, %d unresolved, %d failed; no unconditional interval; printed text "%s"; title of the marker "%s"'
      % (p3['status'], p3['counts']['finite'], p3['counts']['unattainable'], p3['counts']['unresolved'], p3['counts']['failed'], p3['printed'], p3['markerTitle']))
    p3b = U.get('part3b')
    if p3b:
        w('- **500 draws of which 2 are unattainable and one is unresolved** (497 finite Totals): status `%s`; counts %d finite, %d unattainable, %d unresolved, %d failed; printed text "%s"; title of the marker "%s"'
          % (p3b['status'], p3b['counts']['finite'], p3b['counts']['unattainable'], p3b['counts']['unresolved'], p3b['counts']['failed'], p3b['printed'], p3b['markerTitle']))
    w('- All %d checks of the script held: %s.' % (len(ck), 'yes' if all(ck.values()) else 'no (' + ', '.join(k for k, v in ck.items() if not v) + ')'))
    w('')
w('## Exploratory observation: the conditional interval in the tooltip and in the methods paragraph')
w('')
import re
rr = [a for a in acct if 'conditional on a feasible design' in a['page_500_methods_clause']]
def _cond(t):
    m = re.search(r'\(?(\d+)/(\d+) draws\)?[^0-9]*?([\d,]+) – ([\d,]+)', t or '')
    return m.groups() if m else None
if rr:
    agree = [a for a in rr if _cond(a['page_500_tooltip']) and _cond(a['page_500_tooltip']) == _cond(a['page_500_methods_clause'])]
    w('For an unbounded interval the page also gives the interval of the finite draws alone, in the tooltip of the Results tile and in the methods paragraph. In %d of %d designs with an unbounded interval the two texts give the same draws and the same limits:' % (len(agree), len(rr)))
    w('')
    w('| Design | Tooltip of the Results tile | Clause of the methods paragraph |')
    w('|---|---|---|')
    for a in rr:
        w('| %s | %s | %s |' % (nm(a['design_id']), a['page_500_tooltip'], a['page_500_methods_clause']))
else:
    w('No design of this run printed an interval conditional on a feasible design.')
w('')
w('## Files')
w('')
w('`results/builds.json` (files measured), `results/pilot-timing.json`, `results/draws/<id>.json` (every draw), `results/interval-stability.csv`, `results/endpoint-stability.csv`, `results/block-endpoints.csv`, `results/status-accounting.csv`, `results/status-reasons.csv`, `results/unit-plan-draws.csv`, `results/derived-cards.csv` (the intervals beside the other counts), `results/parity.json`, `results/unresolved-branch-check.json`, `results/summary.csv`, `results/table.md`, `results/headline.json`, `results/run-log.txt` (the log of the run' + ('s, the page reads of the second amendment of 2026-11-26 and of the amendment of 2026-11-27 appended' if (RR and stored) else '') + ')' + ('; `results/recheck.json` (the stored Totals and draws 1 to 500 read again on another copy of the build by `interval_stability.js recheck`; it names the files it compared)' if os.path.exists(os.path.join(R, 'recheck.json')) else '') + '. Scripts: `scripts/run_all.sh` (the order of the run)' + ((', `scripts/run_reread.sh` (the page reads of the second amendment of 2026-11-26 and of the amendment of 2026-11-27)' if (RR and stored) else ', `scripts/run_reread.sh` (the page reads of the second amendment of 2026-11-26 and of the amendment of 2026-11-27; not used by a run of every stage, such as this one)') if os.path.exists(os.path.join(HERE, 'run_reread.sh')) else '') + ', `scripts/interval_stability.js`, `scripts/unresolved_branch_check.js`, `scripts/analyze.js`, `scripts/make_summary.py`, `scripts/make_sup_table.py`.')
w('')
text = '\n'.join(L)
open(os.path.join(STUDY, 'summary.md'), 'w', encoding='utf-8').write(text)
print('summary.md written (%d lines)' % text.count('\n'))
