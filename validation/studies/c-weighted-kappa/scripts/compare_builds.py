#!/usr/bin/env python3
"""Validation study (c): do the readable build and the minified build publish the same plan for every design?

Reads results/scope-values.json (readable build) and results/scope-values-minified-build.json (minified build), and the readings of the
enriched-sensitivity designs under enriched sampling (results/scope-values-enriched*.json), compares every value the study uses and the
three texts the page shows, and writes results/build-comparison.txt.
   python3 validation/studies/c-weighted-kappa/scripts/compare_builds.py
"""
import json, os, re
STUDY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R = lambda *p: os.path.join(STUDY, os.environ.get('C_RESULTS', 'results'), *p)   # C_RESULTS=results-dev: a development run
a = json.load(open(R('scope-values.json'), encoding='utf-8'))
b = json.load(open(R('scope-values-minified-build.json'), encoding='utf-8'))
out = ['Readable build and minified build, validation study (c)', '',
       'readable build: %s, %s bytes, SHA-256 %s, read %s to %s' % (a['buildFile'], format(a['buildBytes'], ','), a['buildSha256'], a.get('started'), a.get('finished')),
       'minified build: %s, %s bytes, SHA-256 %s, read %s to %s' % (b['buildFile'], format(b['buildBytes'], ','), b['buildSha256'], b.get('started'), b.get('finished')),
       '(both files of the frozen release, tag v93.360; the minified build was made from the readable build with html-minifier-terser 7.2.0: --collapse-whitespace --remove-comments --minify-js true --minify-css true)', '']
B = {d['id']: d for d in b['designs']}
# The methods paragraph ends with a clause on the planning interval of the Total, which the page fills in after the count is shown
# ("[95% uncertainty interval computing...]" until then). That interval is not part of this study, so the clause and its reference are
# set aside before the paragraphs are compared; where both reads show the interval, the two intervals are compared as well.
CLAUSE = re.compile(r'; a first-order \(delta-method\) approximation to the 95% uncertainty interval is (.*?) \(Oehlert 1992\); it moves one input at a time, so it can understate the spread where two inputs bind together, and the simulation that replaces it draws them jointly')
PENDING = ' [95% uncertainty interval computing\u2026]'


def core(m):
    m = CLAUSE.sub(' [planning interval of the Total]', m).replace(PENDING, ' [planning interval of the Total]')
    return re.sub(r'\nOehlert GW\.[^\n]*', '', m)


def interval(m):
    x = CLAUSE.search(m)
    return x.group(1) if x else None


pend = [0, 0]; both = 0; both_same = 0
num = ['n', 'crit', 'critIndex', 'nullReps', 'power', 'powerLo', 'powerHi', 'size', 'sizeMcse', 'powerLooks', 'acceptedLook', 'refTables', 'critEach', 'mode', 'critCount', 'raisedToZ', 'cohort', 'statistic', 'alg', 'powerN0', 'n0ceil', 'n0', 'looks', 'seed', 'alpha1', 'critRule', 'minimumProven']
top = ['version', 'status', 'nTotal', 'V0', 'V1', 'zAlpha', 'total', 'sticky', 'simStatus']
texts = ['methods', 'formula', 'row']
ndiff = 0
for d in a['designs']:
    e = B.get(d['id'])
    if e is None:
        out.append('%s: not read from the minified copy' % d['id']); ndiff += 1; continue
    diffs = [k for k in num if json.dumps(d['res'].get(k)) != json.dumps(e['res'].get(k))] + [k for k in top if json.dumps(d.get(k)) != json.dumps(e.get(k))] + [k for k in texts if (core(d.get(k)) if k == 'methods' else d.get(k)) != (core(e.get(k)) if k == 'methods' else e.get(k))]
    assert '[planning interval of the Total]' in core(d['methods']) and '[planning interval of the Total]' in core(e['methods']), d['id']
    pend[0] += PENDING in d['methods']; pend[1] += PENDING in e['methods']
    if interval(d['methods']) and interval(e['methods']):
        both += 1; both_same += interval(d['methods']) == interval(e['methods'])
    if json.dumps(d['spec']) != json.dumps(e['spec']):
        diffs.append('spec')
    ndiff += len(diffs)
    out.append('%s: n %s, critical value %.6f (order statistic %s), power %s, type I error %s, looks %s; planner clock %s ms / %s ms: %s' % (
        d['id'], d['res']['n'], d['res']['crit'], format(d['res']['critIndex'], ','), d['res']['power'], d['res']['size'], d['res']['powerLooks'], d['res']['ms'], e['res']['ms'],
        'identical values and texts in both builds' if not diffs else 'DIFFERENT: ' + ', '.join(diffs)))
out += ['', 'designs: %d read from the readable build, %d from the minified build' % (len(a['designs']), len(b['designs'])),
        'compared per design: %d values of the simulation record, the planning specification, %d values of the published result, and the methods paragraph, the Active formula and the simulation row (texts compared character by character)' % (len(num), len(top)),
        'differences: %d' % ndiff,
        'clause on the planning interval of the Total (not part of this study; set aside in the comparison of the methods paragraphs): still being computed when the page was read in %d of %d readable and %d of %d minified reads; shown in both reads for %d designs, with the same interval in %d' % (pend[0], len(a['designs']), pend[1], len(b['designs']), both, both_same),
        'controls and specification equal to designs.json: readable %d of %d, minified %d of %d' % (sum(1 for d in a['designs'] if d['check']['ok']), len(a['designs']), sum(1 for d in b['designs'] if d['check']['ok']), len(b['designs'])),
        'Download record equal to the published result: readable %d, minified %d' % (sum(1 for d in a['designs'] if d['check']['downloadRecordEqualsPublished']), sum(1 for d in b['designs'] if d['check']['downloadRecordEqualsPublished'])),
        'page errors: readable %d, minified %d' % (len(a.get('pageErrors', [])), len(b.get('pageErrors', [])))]
# ---------- enriched sampling: the six enriched-sensitivity designs, read with Sampling design = Enriched ----------
if os.path.exists(R('scope-values-enriched.json')) and os.path.exists(R('scope-values-enriched-minified-build.json')):
    ea = json.load(open(R('scope-values-enriched.json'), encoding='utf-8')); eb = json.load(open(R('scope-values-enriched-minified-build.json'), encoding='utf-8'))
    EB = {d['id']: d for d in eb['designs']}; A = {d['id']: d for d in a['designs']}
    out += ['', 'Enriched sampling (designs of the enriched sensitivity analysis, Sampling design = Enriched, every other control as in the main design):']
    ediff = 0; same_plan = 0
    for d in ea['designs']:
        e = EB.get(d['id']); m = A[d['id']]
        diffs = ([k for k in num if json.dumps(d['res'].get(k)) != json.dumps(e['res'].get(k))] + [k for k in top + ['perRowTarget', 'perGradeCard'] if json.dumps(d.get(k)) != json.dumps(e.get(k))]
                 + [k for k in texts if (core(d.get(k)) if k == 'methods' else d.get(k)) != (core(e.get(k)) if k == 'methods' else e.get(k))]) if e else ['not read from the minified build']
        ediff += len(diffs)
        sp = all(json.dumps(d['res'].get(k)) == json.dumps(m['res'].get(k)) for k in ('n', 'crit', 'critIndex', 'power', 'size')) and json.dumps(d['spec']) == json.dumps(m['spec'])
        same_plan += sp
        q = [int(-(-round(x * 1e9) // 10 ** 9)) for x in d['perRowTarget']]
        out.append('%s: simulated plan n %s, critical value %.6f (%s the plan read under natural sampling); Total card %s; per-grade collection targets %s (whole cases %s); %s' % (
            d['id'], d['res']['n'], d['res']['crit'], 'same as' if sp else 'DIFFERENT from', d['total'], ', '.join('%.4f' % x for x in d['perRowTarget']), ', '.join(str(x) for x in q),
            'identical values and texts in both builds' if not diffs else 'DIFFERENT: ' + ', '.join(diffs)))
    out += ['enriched designs: %d read from the readable build, %d from the minified build; differences between the builds: %d; simulated plan equal to the natural-sampling plan in %d' % (len(ea['designs']), len(eb['designs']), ediff, same_plan),
            'controls and specification equal to designs.json under enriched sampling: readable %d of %d, minified %d of %d; page errors: readable %d, minified %d' % (
                sum(1 for d in ea['designs'] if d['check']['ok']), len(ea['designs']), sum(1 for d in eb['designs'] if d['check']['ok']), len(eb['designs']), len(ea.get('pageErrors', [])), len(eb.get('pageErrors', [])))]
open(R('build-comparison.txt'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print('\n'.join(out[-20:]))
