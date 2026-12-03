#!/usr/bin/env python3
"""Validation study (d2): summary.md from the result files (paper_text.facts), with the supplementary table.

   python3 validation/studies/d2-auprc-robustness/scripts/make_summary.py <results folder>

A development run (results-dev) writes results-dev/summary-dev.md, marked as a development output; the registered run writes summary.md."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import paper_text as PT
R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(HERE), 'results'))
d = PT.fill_auprc_robustness_text(R); F = d['facts']
out = ['# Study d2: the AUPRC plans under other score shapes: summary', '']
if F['development']:
    out += ['**DEVELOPMENT RUN: not results** (fewer simulated studies; the registered run writes `summary.md`).', '']
out += ['Protocol: `protocol.md`. Results: `%s/cells.csv`; code checks `%s/code-checks.csv`; SCOPE values `%s/scope-values.json`.' % ((os.path.basename(R),) * 3), '',
        '- Planned test (testing route): type I error at most %.4f (%s, shape %s; limit %.4f); %d of %d criterion cells within the criterion.'
        % (F['worst_type1'], F['worst_type1_design'], F['worst_type1_shape'], F['worst_type1_limit'], F['test_cells_within'], F['n_criterion_test_cells']),
        '- Planned interval (estimation route): coverage at least %.4f (%s, shape %s; limit %.4f); %d of %d criterion cells within the criterion.'
        % (F['min_coverage'], F['min_coverage_design'], F['min_coverage_shape'], F['min_coverage_limit'], F['ci_cells_within'], F['n_criterion_ci_cells']),
        '- Power under the planning model %s; with positive scores half as spread as the negative scores %s.' % (PT.rng(F['power_planning_model'], 3), PT.rng(F['power_narrow_positives'], 3)),
        '- Stress shapes (no criterion): type I error at most %.4f, coverage at least %.4f.' % (F['stress_type1_max'], F['stress_coverage_min']),
        '- Shapes that cannot reach the AUPRC of a cell: %s.' % (', '.join('%s %s' % x for x in F['not_attainable']) or 'none'), '', d['sup_table']]
open(os.path.join(R, 'summary-dev.md' if F['development'] else os.path.join(os.path.dirname(R), 'summary.md')), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print('summary written')
