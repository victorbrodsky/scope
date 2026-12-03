#!/usr/bin/env python3
"""Bring the census to the frozen build of a later registration round (preregister_studies.py ROUNDS), under one dated deviation of
protocol.md: the pathways whose results that build can change are walked again on it; the pathways outside them are compared with that
build on the samples of the checks, and a group in which one differs is walked again in full; every check other than the walk is run
again on that build. The rows read again replace the rows with the same signature (build_tables.py, consistency_check.py: the layer
raw/walk-minified-<round>.jsonl, applied after the walk and its re-reads), and each row records the round it was read on.

  python3 refresh_round.py deviation --round r6 --select ordinal [--select auprc] [--select binned] [--select name=value[,name=value]]
      appends the dated deviation section of the round to protocol.md (it names the selectors that the run reads); commit it on its own
      before the registration of the round. Named selectors: ordinal (outcome=ordinal, the weighted-kappa test, #654), auprc
      (perfMetric=auprc, the AUPRC test, #665), binned (outcome=cont-segmented, the bins of a binned output, #662).
  python3 refresh_round.py run --round r6 [--min <html>] [--read <html>] [--vs <folder>] [--ap <folder>]
      the registered run, from a clean start: preregister_studies.py start p; the readings and checks below; finish p; the tables, the
      summary and the two supplementary fragments. Builds: the frozen copies in freeze/calculator-93.36/ (verify_freeze.sh must pass).
  python3 refresh_round.py run --round r6 --dev [--dev-groups mode|outcome|phase;...] [--dev-limit N] [--dev-sample N] [--dev-fresh N]
                                                [--unfrozen]
      a development test of the code on a subset (no run record; it writes the files the run writes and marks raw/<round>-refresh.json as
      a development output; a scratch tree only). The design texts are not read in a development test (that script reads every design).
Steps of run (each script is the census's own; the checks keep their samples, seeds and criteria):
  1. the pathways of pathway-census.csv that match a selector -> raw/<round>-signatures.json; walk.js on the minified build ->
     raw/walk-minified-<round>.jsonl; build_tables.py
  2. the readable-build sample (raw/sample-signatures.json and raw/sample-signatures-nonok-rest.json) on the readable build, with the value
     sets saved -> raw/walk-readable-<round>.jsonl; fresh_check.js (45 pathways) on the minified build
  3. detection: a pathway outside the selection whose reading in step 2 differs from its row (status, Total at full precision, card, label,
     unit, the openings of the Active formula and of the methods paragraph) brings every pathway of its mode x output x phase group into the
     re-read (raw/walk-minified-<round>-widened.jsonl); then build_tables.py and fresh_check.js again; a difference left stops the run
  4. the saved plans (reopen_check.js; param_sweep.js --applyOnly and summarize_apply.py), design_texts.js, hidden_radio_check.js,
     correction_note_check.js, all on the sixth build
  5. build_tables.py, consistency_check.py, analyze.py, write_summary.py, make_sup_tables.py; raw/<round>-refresh.json
"""
import csv, glob, hashlib, json, os, re, shutil, subprocess, sys, tempfile, time, datetime

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
RAW = os.path.join(HERE, 'raw')
FREEZE = os.path.join(REPO, 'development-notes', 'publication-93.36', 'freeze')
PRE = os.path.join(REPO, 'development-notes', 'hand-off-93-36-materials', 'scripts', 'preregister_studies.py')
G = ['phase', 'mode', 'timing', 'continuousMethod', 'style', 'outcome', 'sampling', 'perfMetric', 'prognosticEndpoint', 'multTest']
NAMED = {'ordinal': ('outcome=ordinal', 'the planned test for a graded output (#654)'),
         'auprc': ('perfMetric=auprc', 'the planned AUPRC test (#665)'),
         'binned': ('outcome=cont-segmented', 'large bins of a binned output (#662)'),
         'auroc-cap': ('perfMetric=auroc,style=cap-gold', 'the planned CAP-style AUROC interval (#682)'),
         'auroc-cap-imperfect': ('perfMetric=auroc,style=cap-imperfect', 'the same interval with an imperfect reference (#682)')}
DEV_HEAD = '## Deviation of '
ARGS = sys.argv[1:]
opt = lambda k, d=None: ARGS[ARGS.index(k) + 1] if k in ARGS and ARGS.index(k) + 1 < len(ARGS) else d
opts = lambda k: [ARGS[i + 1] for i, a in enumerate(ARGS) if a == k and i + 1 < len(ARGS)]
FIELDS = [('nTotal', 'total_raw', 'the Total'), ('status', 'status', 'the status'), ('card', 'total_card', 'the card'), ('label', 'total_label', 'the label'),
          ('unit', 'total_unit', 'the unit'), ('formula', 'active_formula_200', 'the opening of the Active formula'), ('methods', 'methods_200', 'the opening of the methods paragraph')]


def nowz():
    return datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).strftime('%Y-%m-%dT%H:%M:%SZ')


def sha(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest()


def jl(path):
    """records of a walk file (plain or .gz)"""
    import gzip
    p = path if os.path.exists(path) else (path + '.gz' if os.path.exists(path + '.gz') else None)
    if not p:
        return []
    f = gzip.open(p, 'rt', encoding='utf-8') if p.endswith('.gz') else open(p, encoding='utf-8')
    out = []
    with f:
        for line in f:
            line = line.strip()
            if line:
                try:
                    out.append(json.loads(line))
                except Exception:
                    pass
    return out


def census_rows():
    return list(csv.DictReader(open(os.path.join(HERE, 'pathway-census.csv'), encoding='utf-8')))


def parse_selector(s):
    s = NAMED[s][0] if s in NAMED else s
    sel = dict(x.split('=', 1) for x in s.split(','))
    if not sel or any(k not in G for k in sel):
        sys.exit('a selector is name=value[,name=value] with names among %s (or one of %s): %s' % (', '.join(G), ', '.join(NAMED), s))
    return sel


def sel_text(sel):
    return ','.join('%s=%s' % kv for kv in sel.items())


def match(row, sels):
    return any(all(row[k] == v for k, v in sel.items()) for sel in sels)


def order_key(s):
    v = s.split('|')
    return (v[1], v[5], v[0], v[2], v[4], v[6], v[7], v[8], v[9], v[3])   # consecutive targets differ in one radio (as make_refresh_targets.py)


def deviation_of_round(rid):
    """(date, selectors) of the deviation section of protocol.md that names the round"""
    prot = open(os.path.join(HERE, 'protocol.md'), encoding='utf-8').read()
    hit = None
    for sec in re.split(r'\n(?=## )', prot):
        m = re.match(r'## Deviation of (\d{4}-\d{2}-\d{2})', sec)
        r = re.search(r'^Round: `([^`]+)`', sec, re.M)
        s = re.search(r'^Selectors: (.+)$', sec, re.M)
        if m and r and r.group(1) == rid and s:
            hit = (m.group(1), [parse_selector(x) for x in re.findall(r'`([^`]+)`', s.group(1))])
    return hit


def run(cmd, log=None, ok=(0,), cwd=REPO, env=None):
    t0 = time.time()
    print('  $ ' + ' '.join(os.path.relpath(c, REPO) if os.path.isabs(c) and c.startswith(REPO) else c for c in cmd), flush=True)
    e = dict(os.environ, NODE_PATH=os.environ.get('NODE_PATH', os.path.join(REPO, 'test-suite', 'node_modules')), **(env or {}))
    with (open(log, 'w', encoding='utf-8') if log else open(os.devnull, 'w')) as f:
        r = subprocess.run(cmd, cwd=cwd, stdout=f if log else subprocess.PIPE, stderr=subprocess.STDOUT, universal_newlines=True, env=e)
    if log:   # the machine's temporary folder is written as <tmp> (a log is published with the study)
        import tempfile
        t = open(log, encoding='utf-8').read()
        for d in sorted({tempfile.gettempdir(), os.path.realpath(tempfile.gettempdir())}, key=len, reverse=True):
            t = t.replace(d.rstrip('/') + '/', '<tmp>/')
        open(log, 'w', encoding='utf-8').write(t)
    if r.returncode not in ok:
        tail = open(log, encoding='utf-8').read()[-2000:] if log else (r.stdout or '')[-2000:]
        sys.exit('STOP: %s exited %d\n%s' % (' '.join(cmd[:3]), r.returncode, tail))
    return time.time() - t0


# ------------------------------------------------------------------------------------------------------------------------------- deviation
def cmd_deviation():
    rid = opt('--round')
    sels_in = opts('--select')
    if not rid or not sels_in:
        sys.exit('deviation --round <id> --select <selector> [--select ...]')
    if deviation_of_round(rid):
        sys.exit('protocol.md holds a deviation of round %s already' % rid)
    sels = [parse_selector(s) for s in sels_in]
    rows = census_rows()
    counts = [sum(1 for r in rows if match(r, [s])) for s in sels]
    n_all = sum(1 for r in rows if match(r, sels))
    why = '; '.join(NAMED[s][1] for s in sels_in if s in NAMED) or 'the pathways named below'
    sample = set(json.load(open(os.path.join(RAW, 'sample-signatures.json'))))
    p = os.path.join(RAW, 'sample-signatures-nonok-rest.json')
    if os.path.exists(p):
        sample |= set(json.load(open(p)))
    day = nowz()[:10]
    text = ('%s%s\n\n'
            'Round: `%s`\n'
            'Selectors: %s\n\n'
            'The frozen build of round `%s` (`preregister_studies.py`; its SHA-256 values are in `freeze/rounds/manifest-%s.tsv` and in the registry '
            'of the round) changes the result of some pathways: %s. The census is brought to that build as follows; aims, units, checks, criteria, '
            'seeds and sample sizes are otherwise unchanged, and nothing is simulated.\n\n'
            '1. **Pathways read again.** Every pathway of `pathway-census.csv` that matches one of the selectors above (%s; %s pathways in all) '
            'is walked again by real clicks on the minified build of the round (`walk.js`, as in the walk; `raw/%s-signatures.json`, '
            '`raw/walk-minified-%s.jsonl`). Its row in `pathway-census.csv` and every count use that reading, and the row records the round it '
            'was read on. Each re-read is compared with the row it replaces in status, Total (full precision), card, label, unit, the openings of '
            'the Active formula and of the methods paragraph and the identifiers of the published result; every difference is reported '
            '(`raw/%s-refresh.json`, `summary.md`).\n'
            '2. **Pathways outside the selection** keep their reading on the earlier build. The readable-build sample (%d pathways in every '
            'mode x output x phase group) is walked again on the readable build of the round, and the 45 pathways of the fresh-page check are read '
            'again on its minified build; each pathway outside the selection is compared with its row as in item 1. Criterion: 0 differences. '
            'A pathway outside the selection that differs brings every pathway of its mode x output x phase group into the re-read of item 1 '
            '(`raw/walk-minified-%s-widened.jsonl`), and the summary names it; a difference that remains after that stops the run.\n'
            '3. **Checks.** Every check of this protocol other than the walk is run again on the build of the round, with its samples, seeds and '
            'criteria: the comparison between the builds (the readable-build sample against the rows of items 1 and 2), the fresh-page check, the '
            'saved plans (the value sets saved during the readable-build walk of item 2, reopened by `reopen_check.js` and applied by '
            '`param_sweep.js --applyOnly`), the hidden radios, the note under the correction card and the design texts. Their files in `raw/` '
            'are replaced.\n'
            '4. **Run.** `python3 refresh_round.py run --round %s` (this folder), after the registration of the round; it starts and finishes '
            'the run record `results/run-record.json` (the record of the run on the earlier build is kept as `results/run-record-final.json`) '
            'and writes the tables, `summary.md` and the two supplementary fragments.\n') % (
        DEV_HEAD, day, rid, '; '.join('`%s`' % sel_text(s) for s in sels), rid, rid, why,
        '; '.join('`%s`: %s' % (sel_text(s), format(c, ',')) for s, c in zip(sels, counts)), format(n_all, ','), rid, rid, rid, len(sample), rid, rid)
    path = os.path.join(HERE, 'protocol.md')
    prot = open(path, encoding='utf-8').read()
    open(path, 'w', encoding='utf-8', newline='').write(prot.rstrip('\n') + '\n\n' + text)
    print('deviation of %s (round %s) appended to protocol.md: %s pathways (%s); commit protocol.md on its own, before the registration of '
          'the round' % (day, rid, format(n_all, ','), '; '.join('%s %d' % (sel_text(s), c) for s, c in zip(sels, counts))))


# ------------------------------------------------------------------------------------------------------------------------------------ run
def compare(rec, row):
    """the fields in which a walk record differs from a census row"""
    s = rec['snap']
    out = []
    for k, col, _ in FIELDS:
        a = s.get(k)
        if k == 'nTotal':
            a = '' if a is None else (repr(a) if isinstance(a, float) else str(a))
        a = '' if a is None else str(a)
        if a != (row.get(col) or ''):
            out.append(k)
    return out


def merge_entries(old, new, key, rid):
    """entries of a check index: the new ones (marked with the round) replace the old ones with the same key"""
    for n in new:
        n['round'] = rid
    keys = {key(n) for n in new}
    return [o for o in old if key(o) not in keys] + new


def cmd_run():
    rid = opt('--round')
    if not rid:
        sys.exit('run --round <id>')
    dev = '--dev' in ARGS
    dv = deviation_of_round(rid)
    if not dv:
        sys.exit('protocol.md holds no deviation of round %s: write it first (refresh_round.py deviation --round %s --select ...)' % (rid, rid))
    dev_day, sels = dv
    MIN = os.path.abspath(opt('--min', os.path.join(FREEZE, 'calculator-93.36', 'index.html')))
    READ = os.path.abspath(opt('--read', os.path.join(FREEZE, 'calculator-93.36', 'pathology-ai-sample-size-calculator.html')))
    VS = os.path.abspath(opt('--vs', os.path.join(tempfile.gettempdir(), 'census-%s-value-sets' % rid)))
    AP = os.path.abspath(opt('--ap', os.path.join(tempfile.gettempdir(), 'census-%s-apply-only' % rid)))
    L = os.path.join(RAW, '%s-logs' % rid)
    t_start = time.time()
    print('census refresh, round %s (%s), deviation of %s, selectors %s' % (rid, 'DEVELOPMENT TEST' if dev else 'registered run', dev_day, '; '.join(sel_text(s) for s in sels)))
    vf = subprocess.run(['bash', os.path.join(FREEZE, 'verify_freeze.sh')], cwd=REPO, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, universal_newlines=True)
    if vf.returncode != 0 and not (dev and '--unfrozen' in ARGS):
        sys.exit('the root files are not the frozen release (verify_freeze.sh): stop\n' + vf.stdout[-1500:])
    if not dev:
        r = subprocess.run([sys.executable, PRE, 'start', 'p'], cwd=REPO)
        if r.returncode != 0:
            sys.exit('preregister_studies.py start p refused: stop')
    # a clean start: the files of an earlier run of this round are removed
    for f in glob.glob(os.path.join(RAW, 'walk-*-%s*.jsonl*' % rid)) + glob.glob(os.path.join(RAW, '%s-*.json' % rid)):
        os.remove(f)
    for d in (VS, AP, L):
        shutil.rmtree(d, ignore_errors=True)
        os.makedirs(d)
    rounds_p = os.path.join(RAW, 'rounds.json')
    rounds = json.load(open(rounds_p)) if os.path.exists(rounds_p) else []
    if rid not in rounds:
        json.dump(rounds + [rid], open(rounds_p, 'w'), indent=1)
    builds = {role: dict(file=os.path.basename(p), sha256=sha(p), bytes=os.path.getsize(p)) for role, p in (('minified', MIN), ('readable', READ))}
    json.dump(builds, open(os.path.join(RAW, 'builds-read-%s.json' % rid), 'w'), indent=1)
    times = {}
    rows = census_rows()
    bysig = {r['signature']: r for r in rows}
    targets = sorted((r['signature'] for r in rows if match(r, sels)), key=order_key)
    per_sel = {sel_text(s): sum(1 for r in rows if match(r, [s])) for s in sels}
    if dev:
        dg = [g for g in (opt('--dev-groups') or '').split(';') if g]
        if dg:
            targets = [s for s in targets if '|'.join((bysig[s]['mode'] if bysig[s]['mode'] != 'n/a' else 'autonomous', bysig[s]['outcome'], bysig[s]['phase'])) in dg]
        targets = targets[:int(opt('--dev-limit', 24))]
    json.dump(targets, open(os.path.join(RAW, '%s-signatures.json' % rid), 'w'), indent=0)
    tset = set(targets)
    print('1. pathways to read again: %d (%s)' % (len(targets), '; '.join('%s %d' % kv for kv in per_sel.items())))
    times['walk_selected'] = run(['node', os.path.join(HERE, 'walk.js'), '--build', MIN, '--out', os.path.join(RAW, 'walk-minified-%s.jsonl' % rid),
                                  '--targets', os.path.join(RAW, '%s-signatures.json' % rid), '--conc', '2'], os.path.join(L, 'walk-minified.log'))
    run([sys.executable, os.path.join(HERE, 'build_tables.py')], os.path.join(L, 'build_tables-1.log'))
    # 2. the readable-build sample, with the value sets, and the fresh-page check
    sample = list(json.load(open(os.path.join(RAW, 'sample-signatures.json'))))
    p = os.path.join(RAW, 'sample-signatures-nonok-rest.json')
    if os.path.exists(p):
        sample += [s for s in json.load(open(p)) if s not in sample]
    if dev:
        ins = [s for s in sample if s in tset]
        sample = ins + [s for s in sample if s not in tset][:int(opt('--dev-sample', 8))]
    json.dump(sample, open(os.path.join(RAW, '%s-signatures-readable.json' % rid), 'w'), indent=0)
    print('2. readable-build sample: %d pathways (%d in the selection); fresh-page check' % (len(sample), sum(1 for s in sample if s in tset)))
    times['walk_readable'] = run(['node', os.path.join(HERE, 'walk.js'), '--build', READ, '--out', os.path.join(RAW, 'walk-readable-%s.jsonl' % rid),
                                  '--targets', os.path.join(RAW, '%s-signatures-readable.json' % rid), '--valueSets', VS, '--conc', '2'], os.path.join(L, 'walk-readable.log'))
    fresh_old = json.load(open(os.path.join(RAW, 'fresh-check-index.json'))) if os.path.exists(os.path.join(RAW, 'fresh-check-index.json')) else []

    def fresh_check():
        t = run(['node', os.path.join(HERE, 'fresh_check.js'), '--build', MIN, '--n', opt('--dev-fresh', '45') if dev else '45'], os.path.join(L, 'fresh-check.log'))
        new = json.load(open(os.path.join(RAW, 'fresh-check-index.json')))
        json.dump(merge_entries(fresh_old, new, lambda o: o.get('signature'), rid), open(os.path.join(RAW, 'fresh-check-index.json'), 'w'), indent=1)
        return t, new
    times['fresh_check'], fresh_new = fresh_check()

    # 3. detection outside the selection
    def outside_diffs():
        rows_now = {r['signature']: r for r in census_rows()}
        reread = {r['sig'] for r in jl(os.path.join(RAW, 'walk-minified-%s.jsonl' % rid)) + jl(os.path.join(RAW, 'walk-minified-%s-widened.jsonl' % rid)) if r.get('type') == 'pathway'}
        out = []
        for rec in jl(os.path.join(RAW, 'walk-readable-%s.jsonl' % rid)):
            if rec.get('type') == 'pathway' and rec['sig'] not in reread and rec['sig'] in rows_now:
                d = compare(rec, rows_now[rec['sig']])
                if d:
                    out.append(dict(signature=rec['sig'], check='readable-build sample', fields=d))
        for o in fresh_new:
            if o.get('signature') not in reread and not o.get('same'):
                out.append(dict(signature=o.get('signature'), check='fresh page', fields=['status, Total or card']))
        return out
    diffs = outside_diffs()
    compared_outside = dict(readable=sum(1 for s in sample if s not in tset), fresh=sum(1 for o in fresh_new if o.get('signature') not in tset))
    widened = []
    if diffs:
        grp = lambda s: '|'.join((bysig[s]['mode'], bysig[s]['outcome'], bysig[s]['phase']))
        widened = sorted({grp(d['signature']) for d in diffs if d['signature'] in bysig})
        wt = sorted((s for s in bysig if grp(s) in widened and s not in tset), key=order_key)
        json.dump(wt, open(os.path.join(RAW, '%s-signatures-widened.json' % rid), 'w'), indent=0)
        print('3. %d pathways outside the selection differ (%s): the %d pathways of %d groups are read again' % (len(diffs), ', '.join(sorted({d['signature'] for d in diffs}))[:400], len(wt), len(widened)))
        times['walk_widened'] = run(['node', os.path.join(HERE, 'walk.js'), '--build', MIN, '--out', os.path.join(RAW, 'walk-minified-%s-widened.jsonl' % rid),
                                     '--targets', os.path.join(RAW, '%s-signatures-widened.json' % rid), '--conc', '2'], os.path.join(L, 'walk-widened.log'))
        run([sys.executable, os.path.join(HERE, 'build_tables.py')], os.path.join(L, 'build_tables-2.log'))
        times['fresh_check_2'], fresh_new = fresh_check()
        left = outside_diffs()
        if left:
            json.dump(dict(round=rid, development_run=dev, outside_differences=left, widened_groups=widened), open(os.path.join(RAW, '%s-refresh.json' % rid), 'w'), indent=1)
            sys.exit('STOP: after the re-read of the widened groups, %d pathways outside the re-read still differ (raw/%s-refresh.json)' % (len(left), rid))
    else:
        print('3. 0 pathways outside the selection differ (%d of the readable-build sample, %d of the fresh-page check compared)' % (compared_outside['readable'], compared_outside['fresh']))
    # 4. the other checks
    vsn = sorted(os.path.basename(f)[:-5] for f in glob.glob(os.path.join(VS, '*.json')))
    sig_of = lambda f: '|'.join('n/a' if x == 'n-a' else x for x in f.split('__'))
    rp = os.path.join(RAW, 'reopen-check-index.json')
    reopen_old = json.load(open(rp)) if os.path.exists(rp) else []
    vss = {sig_of(f) for f in vsn}
    json.dump([o for o in reopen_old if o.get('signature') not in vss], open(rp, 'w'), indent=1)   # reopen_check.js checks the plans its index lacks
    print('4. saved plans: %d value sets; reopen check, project tool' % len(vsn))
    times['reopen_check'] = run(['node', os.path.join(HERE, 'reopen_check.js'), '--build', MIN, '--valueSets', VS], os.path.join(L, 'reopen-check.log'))
    ro = json.load(open(rp))
    for o in ro:
        if o.get('signature') in vss:
            o['round'] = rid
    json.dump(ro, open(rp, 'w'), indent=1)
    ap_old = json.load(open(os.path.join(RAW, 'apply-only-summary.json'))) if os.path.exists(os.path.join(RAW, 'apply-only-summary.json')) else {}
    times['apply_only'] = run(['node', os.path.join(REPO, 'test-suite', 'tools', 'param_sweep.js'), '--html', MIN, '--virtualDir', VS, '--applyOnly', '--out', AP],
                              os.path.join(L, 'apply-only.log'), ok=(0, 2))
    run([sys.executable, os.path.join(HERE, 'summarize_apply.py'), VS, AP], os.path.join(L, 'summarize-apply.log'))
    ap_new = json.load(open(os.path.join(RAW, 'apply-only-summary.json')))
    if ap_old and ap_new.get('files', 0) < ap_old.get('files', 0):   # a development subset: the other plans keep their earlier record
        names = set(vsn)
        applied = sorted({n for n in ap_old.get('applied_names', []) if n not in names} | set(ap_new.get('applied_names', [])))
        rej = [x for x in ap_old.get('rejected_list', []) if x[0] not in names] + ap_new.get('rejected_list', [])
        oth = [x for x in ap_old.get('other_error_list', []) if x[0] not in names] + ap_new.get('other_error_list', [])
        ap_new = dict(ap_old, applied_names=applied, applied=len(applied), rejected_list=rej, rejected=len(rej), other_error_list=oth, other_errors=len(oth),
                      files_without_a_record=sorted((set(ap_old.get('files_without_a_record', [])) - names) | set(ap_new.get('files_without_a_record', []))))
    ap_new['round'] = {rid: vsn}
    json.dump(ap_new, open(os.path.join(RAW, 'apply-only-summary.json'), 'w'), indent=1)
    if dev:
        times['design_texts'] = None
        print('   design texts: not read in a development test')
    else:
        times['design_texts'] = run(['node', os.path.join(HERE, 'design_texts.js'), '--build', MIN], os.path.join(L, 'design-texts.log'))
        dt = json.load(open(os.path.join(RAW, 'design-texts-index.json')))
        for o in dt:
            o['round'] = rid
        json.dump(dt, open(os.path.join(RAW, 'design-texts-index.json'), 'w'), indent=1)
    hp = os.path.join(RAW, 'hidden-radio-check-index.json')
    hid_old = json.load(open(hp)) if os.path.exists(hp) else {'cases': []}
    hset = opt('--dev-hidden', 'exploratory') if dev else None
    times['hidden_radio'] = run(['node', os.path.join(HERE, 'hidden_radio_check.js'), '--build', MIN] + (['--only', hset] if hset else []), os.path.join(L, 'hidden-radio.log'))
    hnew = json.load(open(os.path.join(RAW, 'hidden-radio-check-index%s.json' % ('-' + hset if hset else ''))))
    hid_old['cases'] = merge_entries(hid_old.get('cases', []) if hset else [], hnew.get('cases', []), lambda o: (o.get('set'), o.get('case')), rid)
    hid_old['errors'] = ((hid_old.get('errors') or []) if hset else []) + (hnew.get('errors') or [])
    hid_old['build'] = hnew.get('build')
    json.dump(hid_old, open(hp, 'w'), indent=1)
    if hset:
        os.remove(os.path.join(RAW, 'hidden-radio-check-index-%s.json' % hset))
    times['correction_note'] = run(['node', os.path.join(HERE, 'correction_note_check.js'), '--build', MIN], os.path.join(L, 'correction-note.log'))
    cn = json.load(open(os.path.join(RAW, 'correction-note-index.json')))
    for o in cn:
        o['round'] = rid
    json.dump(cn, open(os.path.join(RAW, 'correction-note-index.json'), 'w'), indent=1)
    if not dev:
        r = subprocess.run([sys.executable, PRE, 'finish', 'p'], cwd=REPO)
        if r.returncode != 0:
            sys.exit('preregister_studies.py finish p failed')
    # 5. the tables and the summary
    rec = dict(round=rid, development_run=dev, deviation=dev_day, selectors=[sel_text(s) for s in sels], selected=per_sel, read_again=len(targets),
               builds=builds, readable_sample=len(sample), compared_outside_selection=compared_outside, outside_differences=diffs, widened_groups=widened,
               checks_on_this_build=dict(fresh=len(fresh_new), saved_plans=len(vsn), design_texts=None if dev else 'all', hidden_radio=len(hnew.get('cases', [])), correction_note=len(cn)),
               started_utc=datetime.datetime.fromtimestamp(t_start, datetime.timezone.utc).replace(microsecond=0).strftime('%Y-%m-%dT%H:%M:%SZ'),
               seconds={k: (None if v is None else round(v)) for k, v in times.items()}, load_average=[round(x, 2) for x in os.getloadavg()])
    json.dump(rec, open(os.path.join(RAW, '%s-refresh.json' % rid), 'w'), indent=1)
    run([sys.executable, os.path.join(HERE, 'build_tables.py')], os.path.join(L, 'build_tables-3.log'))
    run([sys.executable, os.path.join(HERE, 'consistency_check.py')], os.path.join(L, 'consistency.log'))
    run([sys.executable, os.path.join(HERE, 'analyze.py')], os.path.join(L, 'analyze.log'))
    run([sys.executable, os.path.join(HERE, 'write_summary.py')], os.path.join(L, 'write_summary.log'))
    run([sys.executable, os.path.join(HERE, 'make_sup_tables.py')], os.path.join(L, 'make_sup_tables.log'))
    st = json.load(open(os.path.join(HERE, 'census-stats.json')))
    rs = [x for x in st.get('rounds', []) if x.get('round') == rid]
    rec['result'] = rs[0] if rs else None
    rec['seconds']['total'] = round(time.time() - t_start)
    json.dump(rec, open(os.path.join(RAW, '%s-refresh.json' % rid), 'w'), indent=1)
    bc = st.get('build_comparison') or {}
    print('done: %d pathways read again (%s changed: %s); build comparison %s of %s identical; status %s; %d s' % (
        rs[0]['re_read'] if rs else 0, rs[0]['changed_rows'] if rs else 0, ', '.join('%s %d' % kv for kv in (rs[0]['changed_fields'] if rs else {}).items()) or 'none',
        bc.get('identical'), bc.get('compared'), st.get('status'), rec['seconds']['total']))


if __name__ == '__main__':
    m = ARGS[0] if ARGS else ''
    if m == 'deviation':
        cmd_deviation()
    elif m == 'run':
        cmd_run()
    else:
        sys.exit(__doc__)
