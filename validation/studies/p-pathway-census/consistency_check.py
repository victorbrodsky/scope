#!/usr/bin/env python3
"""Consistency checks on every walked pathway, read from the raw walk records (minified build).

  (a) the sticky Total equals the Results Total (the text of the two tiles, and their digits);
  (b) a status of ok comes with a finite positive Total and a card that shows a number;
  (c) a status other than ok comes with at least one stated reason;
  (d) no page error was thrown in any group, and no group ended in an error;
  (e) a training or fine-tuning pathway shows no Timing choice and no monitoring-chart method, and its hidden timing is "initial";
  (f) every record was read on the build under test (SCOPE_VERSION).

Outputs: consistency-check.json (counts), consistency-failures.csv (one row per failing pathway; header only when all pass).
Run: python3 consistency_check.py   (after the walk; build_tables.py is not needed)"""
import csv, gzip, json, math, os, re, collections

HERE = os.path.dirname(os.path.abspath(__file__))
VERSION = '93.370'
TRAIN = {'training-wsi', 'training-cnn', 'fine-tuning-imagenet', 'fine-tuning-foundation'}


def load(name):
    p = os.path.join(HERE, 'raw', name)
    if os.path.exists(p):
        f = open(p, encoding='utf-8')
    elif os.path.exists(p + '.gz'):
        f = gzip.open(p + '.gz', 'rt', encoding='utf-8')
    else:
        return []
    rows = []
    with f:
        for line in f:
            line = line.strip()
            if line:
                try:
                    rows.append(json.loads(line))
                except Exception:
                    pass
    return rows


raw = load('walk-minified.jsonl') + load('walk-minified-leaf.jsonl')
pw, seen = [], set()
for r in raw:
    if r.get('type') == 'pathway' and r['sig'] not in seen:
        seen.add(r['sig'])
        pw.append(r)
fresh = {r['sig']: r for r in load('walk-minified-refresh.jsonl') if r.get('type') == 'pathway'}   # pathways re-read later (refresh_rows.sh)
pw = [fresh.get(r['sig'], r) for r in pw]
ROUNDS_READ = json.load(open(os.path.join(HERE, 'raw', 'rounds.json'))) if os.path.exists(os.path.join(HERE, 'raw', 'rounds.json')) else []
for _rid in ROUNDS_READ:   # rows read again on the build of a later registration round (refresh_round.py)
    _layer = {r['sig']: r for r in load('walk-minified-%s.jsonl' % _rid) + load('walk-minified-%s-widened.jsonl' % _rid) if r.get('type') == 'pathway'}
    pw = [_layer.get(r['sig'], r) for r in pw]
digits = lambda s: re.sub(r'[^0-9]', '', s or '')
norm = lambda s: re.sub(r'\s+', '', s or '')
fails = []
c = collections.Counter()
for r in pw:
    s, rad = r['snap'], r['radios']
    nt, status, card, sticky = s.get('nTotal'), s.get('status'), s.get('card') or '', s.get('sticky') or ''
    c['pathways'] += 1
    bad = []
    # (a)
    if norm(card) == norm(sticky):
        c['sticky_text_equals_card'] += 1
    elif digits(card) == digits(sticky):
        c['sticky_digits_equal_card_text_differs'] += 1
    else:
        bad.append('sticky Total differs from the Results Total')
    # (b)
    if status == 'ok':
        c['status_ok'] += 1
        finite = isinstance(nt, (int, float)) and not isinstance(nt, bool) and math.isfinite(nt) and nt > 0
        if not finite:
            bad.append('status ok without a finite positive Total')
        if not digits(card):
            bad.append('status ok with a card that shows no number')
        if finite and digits(card) and abs(int(digits(card)) - math.ceil(nt - 1e-9)) > 0 and int(digits(card)) != round(nt):
            c['card_not_the_rounded_up_total'] += 1
    else:
        c['status_not_ok'] += 1
        # (c)
        if not (s.get('reasons') or []):
            bad.append('status ' + str(status) + ' without a stated reason')
        if digits(card):
            c['not_ok_with_a_number_on_the_card'] += 1
    # (e)
    if rad['phase'] in TRAIN:
        c['training_pathways'] += 1
        if rad['timing'] != 'n/a':
            bad.append('training pathway shows a Timing choice')
        if rad['continuousMethod'] != 'n/a':
            bad.append('training pathway shows a chart method')
        if (r.get('hiddenValues') or {}).get('timing') not in ('initial', None):
            bad.append('training pathway holds a hidden timing of ' + str((r.get('hiddenValues') or {}).get('timing')))
        if (s.get('ids') or {}).get('periodicMode') not in (None, 'false') or (s.get('ids') or {}).get('windowDrift') not in (None, 'false') or (s.get('ids') or {}).get('driftSized') not in (None, 'false'):
            bad.append('training pathway carries a monitoring identifier')
    # (f)
    if s.get('version') != VERSION:
        bad.append('record read on version ' + str(s.get('version')))
    if s.get('natPending') or s.get('simPending'):
        bad.append('a pending calculation at the read')
    if bad:
        fails.append((r['sig'], status, nt, card, sticky, '; '.join(bad)))
gdone = {r['group']: r for r in raw if r.get('type') == 'group-done'}
gerr = sorted({r['group'] for r in raw if r.get('type') == 'group-error'} - set(gdone))
page_errors = {g: r.get('errs') for g, r in gdone.items() if r.get('errs')}
for _rid in ROUNDS_READ:
    page_errors.update({'%s: %s' % (_rid, r['group']): r.get('errs') for r in load('walk-minified-%s.jsonl' % _rid) + load('walk-minified-%s-widened.jsonl' % _rid) if r.get('type') == 'group-done' and r.get('errs')})
out = dict(
    build_version_required=VERSION,
    pathways=c['pathways'], status_ok=c['status_ok'], status_not_ok=c['status_not_ok'],
    sticky_text_equals_card=c['sticky_text_equals_card'], sticky_digits_equal_card_text_differs=c['sticky_digits_equal_card_text_differs'],
    sticky_differs_from_card=sum(1 for f in fails if 'sticky Total differs' in f[5]),
    ok_without_finite_total=sum(1 for f in fails if 'without a finite positive Total' in f[5]),
    ok_with_blank_card=sum(1 for f in fails if 'shows no number' in f[5]),
    not_ok_without_reason=sum(1 for f in fails if 'without a stated reason' in f[5]),
    not_ok_with_a_number_on_the_card=c['not_ok_with_a_number_on_the_card'],
    training_pathways=c['training_pathways'],
    training_with_timing_choice=sum(1 for f in fails if 'shows a Timing choice' in f[5]),
    training_with_chart_method=sum(1 for f in fails if 'shows a chart method' in f[5]),
    training_with_hidden_timing_not_initial=sum(1 for f in fails if 'holds a hidden timing' in f[5]),
    training_with_monitoring_identifier=sum(1 for f in fails if 'monitoring identifier' in f[5]),
    records_on_another_version=sum(1 for f in fails if 'read on version' in f[5]),
    pending_at_read=sum(1 for f in fails if 'pending calculation' in f[5]),
    groups_done=len(gdone), groups_ended_in_error=gerr, groups_with_page_errors=page_errors,
    failing_pathways=len(fails))
json.dump(out, open(os.path.join(HERE, 'consistency-check.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
with open(os.path.join(HERE, 'consistency-failures.csv'), 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f)
    w.writerow(['signature', 'status', 'total_raw', 'card', 'sticky', 'failed_checks'])
    w.writerows(fails)
print(json.dumps(out, indent=1, ensure_ascii=False))
