#!/usr/bin/env python3
"""Second amendment of 2026-11-26 and amendment of 2026-11-27 (protocol.md): the independent recomputation (independent_training.R) and the simulation of aim 5
(simulate_observed_events.R) read only values that the page reads record. Their results are kept from the reads they were run on when
every such value of this run's page reads equals the stored one. This script compares them and writes results/stored-inputs-check.json.
   python3 validation/studies/t-training-pathways/check_stored_inputs.py <stored>
<stored> is a folder that holds the stored results/grid-scope.csv and results/prognostic-training-cards.json, or a git revision of this
repository at which they are committed. Compared:
  - results/grid-scope.csv: every column except the build columns (build, buildSha256), row by row (key: id); the whole file is the
    input of independent_training.R and its prognostic rows are an input of simulate_observed_events.R;
  - results/prognostic-training-cards.json: for each card design the fields simulate_observed_events.R reads (phase, design, note; the
    sampling, design effect, events per parameter and number of parameters; the strata's weights and events fractions; the plan's
    censoring used, per-stratum patients, expected observed events and weighted censoring; the term that sets the training set).
The script exits with status 1 when a value differs."""
import csv, io, json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
REL = os.path.relpath(HERE, subprocess.run(['git', 'rev-parse', '--show-toplevel'], cwd=HERE, capture_output=True, text=True).stdout.strip())
src = sys.argv[1] if len(sys.argv) > 1 else 'HEAD'


def stored(name):
    if os.path.isdir(src):
        return open(os.path.join(src, 'results', name), encoding='utf-8').read(), os.path.abspath(src)
    out = subprocess.run(['git', 'show', '%s:%s/results/%s' % (src, REL, name)], cwd=HERE, capture_output=True, text=True, check=True).stdout
    rev = subprocess.run(['git', 'rev-parse', '--short=8', src], cwd=HERE, capture_output=True, text=True, check=True).stdout.strip()
    return out, 'git revision %s' % rev


cur = lambda name: open(os.path.join(HERE, 'results', name), encoding='utf-8').read()
BUILD = ('build', 'buildSha256')
g_new, (g_old_txt, where) = list(csv.DictReader(io.StringIO(cur('grid-scope.csv')))), stored('grid-scope.csv')
g_old = list(csv.DictReader(io.StringIO(g_old_txt)))
cols = [c for c in g_new[0].keys() if c not in BUILD]
diffs = []
if [c for c in g_old[0].keys() if c not in BUILD] != cols:
    diffs.append({'what': 'columns', 'stored': list(g_old[0].keys()), 'this_run': list(g_new[0].keys())})
O = {r['id']: r for r in g_old}
if sorted(O) != sorted(r['id'] for r in g_new):
    diffs.append({'what': 'design ids', 'stored': len(O), 'this_run': len(g_new)})
for r in g_new:
    o = O.get(r['id'])
    for c in cols:
        if o is None or o.get(c) != r.get(c):
            diffs.append({'id': r['id'], 'column': c, 'stored': None if o is None else o.get(c), 'this_run': r.get(c)})


def card_fields(x):
    b = x.get('before') or {}; pl = b.get('plan') or {}; st = b.get('strata') or {}; inp = b.get('inputs') or {}
    return {'phase': x.get('phase'), 'design': x.get('design'), 'note': x.get('note'), 'sampling': inp.get('sampling'), 'DEFF': inp.get('DEFF'), 'EPV_min': inp.get('EPV_min'),
            'K_predictors': inp.get('K_predictors'), 'w': st.get('w'), 'pi': st.get('pi'), 'censUsed': pl.get('censUsed'), 'patients': pl.get('patients'), 'obsRaw': pl.get('obsRaw'),
            'cBar': pl.get('cBar'), 'n_train_binding': b.get('n_train_binding')}


c_new, (c_old_txt, _) = json.loads(cur('prognostic-training-cards.json')), stored('prognostic-training-cards.json')
c_old = json.loads(c_old_txt)
cdiff = []
if len(c_new) != len(c_old):
    cdiff.append({'what': 'number of card designs', 'stored': len(c_old), 'this_run': len(c_new)})
for a, b in zip(c_old, c_new):
    fa, fb = card_fields(a), card_fields(b)
    for k in fa:
        if json.dumps(fa[k], sort_keys=True) != json.dumps(fb[k], sort_keys=True):
            cdiff.append({'design': '%s %s' % (fb['phase'], fb['design']), 'field': k, 'stored': fa[k], 'this_run': fb[k]})
sha = lambda rows: sorted(set(r.get('buildSha256', '') for r in rows))
out = {'stored_reads': where, 'grid': {'rows': len(g_new), 'columns_compared': len(cols), 'identical': not diffs, 'differences': diffs[:200], 'n_differences': len(diffs),
                                       'build_sha256_stored': sha(g_old), 'build_sha256_this_run': sha(g_new)},
       'cards': {'designs': len(c_new), 'fields_compared': list(card_fields(c_new[0]).keys()) if c_new else [], 'identical': not cdiff, 'differences': cdiff[:200], 'n_differences': len(cdiff),
                 'build_sha256_stored': sorted(set(x.get('buildSha256', '') for x in c_old)), 'build_sha256_this_run': sorted(set(x.get('buildSha256', '') for x in c_new))}}
out['identical'] = out['grid']['identical'] and out['cards']['identical']
json.dump(out, open(os.path.join(HERE, 'results', 'stored-inputs-check.json'), 'w', encoding='utf-8'), indent=1)
print('stored reads: %s; grid %d rows x %d columns: %s; cards %d designs: %s' % (where, len(g_new), len(cols), 'identical' if not diffs else '%d differences' % len(diffs), len(c_new), 'identical' if not cdiff else '%d differences' % len(cdiff)))
sys.exit(0 if out['identical'] else 1)
