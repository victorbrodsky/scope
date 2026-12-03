#!/usr/bin/env python3
"""Study (q): the readable build and the minified build side by side.

Every design of the protocol is read from both builds (scope_values.js, hybrid_identities.js without the planning intervals, hybrid_prognostic_corrections.js). This script
compares, design by design, the published total (full precision), the status and its reason codes, the Total Cohort card, the evaluable
count and the power of a reader design, the selective-prediction record (total, per-row counts and probabilities), and the methods
paragraph (without its planning-interval clause, see methods()) and the Active formula (after collapsing white space). It writes results/build-comparison.csv (one row per compared value) and
prints the number of differences. Run from anywhere:  python3 compare_builds.py"""
import csv, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(HERE, 'results')
rows = []


def add(source, design, quantity, a, b):
    rows.append({'source': source, 'design_id': design, 'quantity': quantity, 'readable_build': a, 'minified_build': b, 'equal': 'TRUE' if a == b else 'FALSE'})


def ws(t):
    return re.sub(r'\s+', ' ', t or '').strip()


def methods(t):
    """The methods paragraph without its planning-interval clause. That clause is written after the calculation, when the interval of the
    Total arrives ("computing…" first, then the first-order approximation, then the simulated interval), so its text depends on the moment of
    the reading, not on the build; the planning interval is the subject of study (g)."""
    t = ws(t)
    t = re.sub(r' \[95% uncertainty interval computing…\]', ' [planning interval]', t)
    t = re.sub(r'; a first-order \(delta-method\) approximation to the 95% uncertainty interval is .*? draws them jointly', ' [planning interval]', t)
    t = re.sub(r'; a first-order \(delta-method\) approximation to the 95% uncertainty interval has lower limit .*? draws the inputs jointly', ' [planning interval]', t)
    t = re.sub(r' \[95% uncertainty interval[^\]]*\]', ' [planning interval]', t)
    return t


def pick(o, path):
    for k in path:
        if o is None:
            return None
        o = o[k] if (isinstance(o, dict) and k in o) or (isinstance(o, list) and isinstance(k, int) and k < len(o)) else None
    return o


fa, fb = os.path.join(R, 'scope-values.json'), os.path.join(R, 'scope-values-minified.json')
sha = {}
if os.path.exists(fa) and os.path.exists(fb):
    A, B = json.load(open(fa, encoding='utf-8')), json.load(open(fb, encoding='utf-8'))
    for k in sorted(set(A) | set(B)):
        a, b = A.get(k), B.get(k)
        if a is None or b is None:
            add('scope-values', k, 'design read from both builds', a is not None, b is not None)
            continue
        sha['readable'], sha['minified'] = a.get('build_sha256'), b.get('build_sha256')
        add('scope-values', k, 'version', a['version'], b['version'])
        add('scope-values', k, 'published total', repr(a['nTotal']), repr(b['nTotal']))
        add('scope-values', k, 'status', a['status'], b['status'])
        add('scope-values', k, 'status reason codes', ' '.join(a['reasons']), ' '.join(b['reasons']))
        add('scope-values', k, 'Total Cohort card', a['cards'].get('nTotal'), b['cards'].get('nTotal'))
        add('scope-values', k, 'step and page errors', ' | '.join(a['stepErrors'] + a['pageErrors']), ' | '.join(b['stepErrors'] + b['pageErrors']))
        add('scope-values', k, 'methods paragraph (white space collapsed; without the planning-interval clause)', methods(a['methods']), methods(b['methods']))
        add('scope-values', k, 'Active formula (white space collapsed)', ws(a['formula']), ws(b['formula']))
        for name, path in (('evaluable reader cases', ('obj', 'assistiveMRMC', 'N_cases_evaluable')), ('reader power at the count', ('obj', 'assistiveMRMC', 'achievedPower')), ('evaluable reader cases (correlation claim)', ('scalars', 'N_raw')),
                           ('selective prediction: total', ('obj', '_v9335_sp', 'total')), ('selective prediction: claims', ('obj', '_v9335_sp', 'claims')), ('selective prediction: primary claims', ('obj', '_v9335_sp', 'primaryClaims')),
                           ('selective prediction: per-row record', ('obj', 'per_row_cp_by_idx')), ('lower-limit design', ('obj', 'lowerBoundDesign')), ('sensitivity / specificity design', ('obj', 'seSpDesign')),
                           ('ranges', ('obj', 'perBinBreakdown')), ('prognostic reader design', ('obj', 'assistiveUno')),
                           ('selective prediction: primary metric claims', ('obj', '_v9335_sp', 'primaryMetricClaims')), ('selective prediction: primary per-range claims', ('obj', '_v9335_sp', 'primaryBinClaims')),
                           ('selective prediction: primary probabilities', ('obj', '_v9335_sp', 'primaryRows')), ('selective prediction: whole-number rule', ('obj', '_v9335_sp', 'primaryWhole')),
                           ('Hybrid management decision: reader claim', ('obj', 'hybridPrognostic', 'mcnemar'))):
            va, vb = pick(a, path), pick(b, path)
            if va is None and vb is None:
                continue
            add('scope-values', k, name, json.dumps(va, sort_keys=True), json.dumps(vb, sort_keys=True))
for fa_, fb_, src, keyf in (('hybrid-identities.csv', 'hybrid-identities-minified.csv', 'hybrid-identities', lambda r: r['style'] + ' ' + r['outcome'] + ' ' + r['shares']),
                            ('hybrid-prognostic-corrections.csv', 'hybrid-prognostic-corrections-minified.csv', 'hybrid-prognostic-corrections', lambda r: '%s, %s, %s' % (r['style_requested'], r['design'], r['correction_requested']))):
    pa, pb = os.path.join(R, fa_), os.path.join(R, fb_)
    if not (os.path.exists(pa) and os.path.exists(pb)):
        continue
    A = {keyf(r): r for r in csv.DictReader(open(pa, encoding='utf-8'))}
    B = {keyf(r): r for r in csv.DictReader(open(pb, encoding='utf-8'))}
    for k in sorted(set(A) | set(B)):
        a, b = A.get(k), B.get(k)
        if a is None or b is None:
            add(src, k, 'design read from both builds', a is not None, b is not None)
            continue
        for c in a:
            if c in ('build', 'build_sha256') or (c.startswith('ci_') or c.endswith('_interval_identical')) and (b.get(c) in ('', None)):
                continue   # the planning intervals are read on the readable build only (protocol, family 9)
            add(src, k, c, a[c], b.get(c))
w = csv.DictWriter(open(os.path.join(R, 'build-comparison.csv'), 'w', newline='', encoding='utf-8'), fieldnames=['source', 'design_id', 'quantity', 'readable_build', 'minified_build', 'equal'])
w.writeheader()
for r in rows:
    r = dict(r)
    for c in ('readable_build', 'minified_build'):      # long texts are stored as their length and first characters; equality was tested on the full text
        v = str(r[c])
        r[c] = v if len(v) <= 200 else '%s ... [%d characters]' % (v[:120], len(v))
    w.writerow(r)
bad = [r for r in rows if r['equal'] == 'FALSE']
print('values compared: %d; differences: %d; builds: %s' % (len(rows), len(bad), json.dumps(sha)))
for r in bad[:60]:
    print('  DIFFERENT', r['source'], r['design_id'], '|', r['quantity'], '|', str(r['readable_build'])[:100], '|', str(r['minified_build'])[:100])
