#!/usr/bin/env python3
"""Study d3: summary.md (or summary-dev.md for a development run) from the result files.  python3 .../scripts/make_summary.py <results dir>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import paper_text as PT
R = os.path.abspath(sys.argv[1]); F = PT.facts(R); dev = F['development']
L = ['# Study d3: the AUROC plans under other score shapes: summary', '']
if dev:
    L += ['**DEVELOPMENT RUN: not results** (fewer simulated studies; the registered run writes `summary.md`).', '']
L += ['Protocol: `protocol.md`. Results: `%s/cells.csv`; SCOPE values `%s/scope-values.json`.' % (os.path.basename(R), os.path.basename(R)), '',
      '- Planned interval (estimation route): coverage at least %.4f (%s, %s %s; limit %.4f); %d of %d cells within the criterion.' % (F['min_coverage'], F['min_coverage_cell'][0], F['min_coverage_cell'][1], F['min_coverage_cell'][2], F['min_coverage_limit'], F['cap_within'], F['n_cap']),
      '- The earlier plan (the Hanley-McNeil logit interval with z, at the count of its closed form): coverage %.4f to %.4f (no criterion).' % tuple(F['earlier_coverage']),
      '- Planned test (testing route): type I error at most %.4f (%s, %s %s; limit %.4f); %d of %d cells within the criterion.' % (F['max_type1'], F['max_type1_cell'][0], F['max_type1_cell'][1], F['max_type1_cell'][2], F['max_type1_limit'], F['fda_within'], F['n_fda']),
      '- Plans: ' + '; '.join('%s %d %s%s' % (k, v['count'], 'cases' if v['sampling'] == 'natural' else 'per class', '' if v['qU'] is None else ' (q_U %.3f, q_L %.3f; earlier plan %d)' % (v['qU'], v['qL'], v['earlier_count'])) for k, v in F['plans'].items()) + '.']
open(os.path.join(R if dev else os.path.dirname(R), 'summary-dev.md' if dev else 'summary.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n'); print('summary written')
