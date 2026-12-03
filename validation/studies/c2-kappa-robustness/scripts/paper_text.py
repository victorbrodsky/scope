#!/usr/bin/env python3
"""Validation study (c2): the drafted paper text, with every number read from the result files.

   python3 validation/studies/c2-kappa-robustness/scripts/paper_text.py <results folder> [--tables-dir DIR]

fill_kappa_robustness_text(results_dir) returns a dict of strings for the release script
(development-notes/hand-off-93-36-materials/653/kappa/apply_kappa_robustness.py):
  results_sentence      the sentence added to the Results (03-results.md) after the weighted-kappa sentence of the paragraph "With several
                        claims ..."; the release script keeps the Results word-neutral with two cuts (results_cut, results_cut_optional)
  results_cut           the sentence removed from 03-results.md (paragraph "Plans for a correlation ..."), which Table 1, footnote d,
                        already carries
  results_cut_optional  the sentence "For both measures a protocol must name the test that SCOPE planned.", which the Discussion says again
  table1_evidence       the new last cell of the "Grades (ordinal)" row of tables/main-table-1.md
  sup_methods_sentence  the sentence that ends the weighted-kappa item of E12 (equations/equations.md)
  protocols_row         the row added to tables/sup-protocols.md after the row "Weighted kappa"
  novel_methods_cell    the new last cell of the row "Simulated tests of the weighted kappa and of the AUPRC" of tables/sup-novel-methods.md
  sup_table             the fragment tables/sup-kappa-robustness.md (token {TS:kappa-robustness})
  trace_entry           the lines for logs/make_number_trace.py (paragraph "With several claims")
  discussion_new        the sentence "Finally, two plans hold only ..." of the Discussion with a clause on the planning table, and the cut
                        (discussion_cut_old -> discussion_cut_new) that keeps the Discussion word-neutral
  plan_lines            the plan's summary of the study (plan-inc/validation-summaries.md) and its headline (plan-parts/00-header.md)
The texts describe the planned test of SCOPE (the Wald test of ln(1 - kappa_w) with the standard error estimated from the study's own table
and a critical value that is the largest over the reference set of null tables). The CLI writes paper-text.json and sup-kappa-robustness.md
into the results folder (a development run marks both as development outputs); with --tables-dir it also writes the fragment there.
"""
import csv, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
STUDY = os.path.dirname(HERE)
PUB = os.path.dirname(os.path.dirname(STUDY))
sys.path.insert(0, os.path.join(PUB, 'tables'))
try:
    from textnorm import normalize, set_widths
except Exception:                      # the shared text rules of the package; without them the text is returned as written
    normalize = lambda t, citations=True: t
    set_widths = None

ORDER = ['P0', 'S1', 'S2', 'S3', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6']
REFSET = {'P0', 'D2', 'D3', 'D4'}
WIDER = {'D2', 'D3'}                   # departures whose disagreements lie farther apart than the latent-normal planning table's
# labels for the Results sentence (at most three words each) and for the tables
SHORT = {'S1': 'a halved rarest grade', 'S2': 'a doubled rarest grade', 'S3': 'another case mix', 'D1': 'only adjacent disagreements',
         'D2': 'widely spread disagreements', 'D3': 'only distant disagreements', 'D4': 'threshold-model disagreements', 'D5': 'systematic over-grading',
         'D6': 'systematic under-grading'}
ROW = {'P0': 'None (the planning table)', 'S1': "Rarest grade's share halved", 'S2': "Rarest grade's share doubled", 'S3': 'Other share profile',
       'D1': 'Disagreements one grade apart only', 'D2': 'Disagreements at every distance, as chance would place them',
       'D3': 'Disagreements two or more grades apart only', 'D4': 'Threshold (latent-normal) table', 'D5': 'Systematic over-grading', 'D6': 'Systematic under-grading'}
HOW = {'P0': "the planning table that SCOPE names for the design, at the planned grade shares",
       'S1': 'the planning table with the share of the rarest grade halved and the other shares scaled up',
       'S2': 'the planning table with the share of the rarest grade doubled and the other shares scaled down',
       'S3': 'the planning table with equal shares for a design planned on skewed shares, and skewed shares for one planned on equal shares',
       'D1': 'planned shares; every disagreement between neighboring grades, spread as chance would place it',
       'D2': 'planned shares; the diagonal-mixture table (designs planned on the threshold table)',
       'D3': 'planned shares; every disagreement two or more grades apart, spread as chance would place it',
       'D4': 'planned shares; the threshold table (designs planned on the diagonal mixture)',
       'D5': "threshold model with the AI's score shifted up; 80% of disagreements with the AI grade higher",
       'D6': "threshold model with the AI's score shifted down; 80% of disagreements with the AI grade lower"}
RESULTS_CUT = ('A test of the AUROC, which SCOPE plans at the expected number of answered cases, reached 0.892 and 0.893 for a planned 0.90 '
               '(Monte Carlo standard error 0.002).')
RESULTS_CUT2 = 'For both measures a protocol must name the test that SCOPE planned.'
TITLE = 'Weighted kappa of a graded output: type I error and power under departures from the planning table.'
# the Discussion (the item-7 wording of the sixth build): the sentence that names the limitation, and a cut of the same section that keeps
# the Discussion word-neutral
DISC_OLD = ('Finally, two plans hold only for the analysis that SCOPE names: the score form of the test for the AUROC and, for a graded output, '
            'the test with the critical value that SCOPE displays.')
DISC_NEW = ('Finally, two plans hold only for the analysis that SCOPE names: the score form of the test for the AUROC and, for a graded output, '
            'the test with the critical value that SCOPE displays, %s (Supplementary Table {TS:kappa-robustness}).')
DISC_CUT_OLD = 'not that a study of the planned size behaves as promised, and several of my findings could not have come from such comparisons.'
DISC_CUT_NEW = 'not that a study of the planned size behaves as promised.'
NUMW = {2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine'}


def words(t):
    """The word count of build/check_manuscript.py (supplementary tokens counted as one word, as the assembled text prints S26)."""
    t = re.sub(r'\{(TS|FS):[^}]*\}', 'S26', t)
    t = re.sub(r'<!--.*?-->', ' ', t, flags=re.S)
    t = re.sub(r'\[(?:-?@[^\]]+)\]', '', t)
    t = re.sub(r'\$\$.*?\$\$', ' x ', t, flags=re.S)
    t = re.sub(r'(?<!\\)\$[^$\n]+?(?<!\\)\$', ' x ', t)
    t = re.sub(r'\{[.#][^}]*\}', ' ', t)
    t = re.sub(r'[*_`>#|]', ' ', t)
    return [w for w in re.split(r'\s+', t) if re.search(r'[A-Za-z0-9]', w)]


def _rd(p):
    return list(csv.DictReader(open(p, encoding='utf-8')))


def fill_kappa_robustness_text(results_dir):
    J = json.load(open(os.path.join(results_dir, 'summary.json'), encoding='utf-8'))
    dep = {r['pattern']: r for r in _rd(os.path.join(results_dir, 'per-departure.csv'))}
    per = _rd(os.path.join(results_dir, 'per-cell.csv'))
    sec = _rd(os.path.join(results_dir, 'secondary-cells.csv'))
    F = lambda x: float(x)
    B = lambda x: str(x).strip().upper() == 'TRUE'
    f3 = lambda x: '%.3f' % F(x)
    f4 = lambda x: '%.4f' % F(x)
    f2 = lambda x: '%.2f' % F(x)
    sg = lambda x: ('%+.3f' % F(x)).replace('-', '−')
    rg = lambda a, b, fn=f3: fn(a) if fn(a) == fn(b) else '%s to %s' % (fn(a), fn(b))
    T, Pw = J['type1'], J['power']
    n_dep = J['departures']
    t1_all = T['kept'] == T['cells']
    pw_all = Pw['kept'] == Pw['cells']
    worst_pw = Pw['worst']
    pmin = f3(Pw['min_rate'])
    cite = '(Supplementary Table {TS:kappa-robustness})'
    lead = 'Under other grade shares or disagreement patterns,'
    # ---- Results sentence (the level, then where the power fell)
    if t1_all and pw_all:
        results_sentence = '%s the type I error stayed at or below %s and the power at or above its target %s.' % (lead, f3(T['max']), cite)
    elif t1_all:
        where = 'where disagreements lay farther apart than planned' if worst_pw in WIDER else 'with %s' % SHORT[worst_pw]
        results_sentence = '%s the type I error stayed at or below %s, but power fell to %s %s %s.' % (lead, f3(T['max']), pmin, where, cite)
    else:
        results_sentence = '%s the type I error reached %s with %s, and power fell to %s with %s %s.' % (lead, f3(T['max']), SHORT[T['worst']], pmin, SHORT[worst_pw], cite)
    nw = len(words(results_sentence))
    nc, nc2 = len(words(RESULTS_CUT)), len(words(RESULTS_CUT2))
    # ---- Discussion: the clause depends on what the departures did (no number, so nothing to trace)
    s_miss = any(int(dep[k]['type1_kept']) < int(dep[k]['designs_null']) for k in ('S1', 'S2', 'S3') if k in dep)
    d_miss = any(int(dep[k]['type1_kept']) < int(dep[k]['designs_null']) for k in ('D1', 'D2', 'D3', 'D4', 'D5', 'D6') if k in dep)
    if s_miss or d_miss:
        clause = {(True, True): 'whose level also depends on the planned grade shares and pattern of disagreement',
                  (False, True): 'whose level also depends on the planned pattern of disagreement',
                  (True, False): 'whose level also depends on the planned grade shares'}[(s_miss, d_miss)]
    elif not pw_all:
        clause = 'whose power also requires the planned pattern of disagreement'
    else:
        clause = 'which kept its level and power under other disagreement patterns'
    disc = DISC_NEW % clause
    disc_net = len(words(disc)) - len(words(DISC_OLD)) - (len(words(DISC_CUT_OLD)) - len(words(DISC_CUT_NEW)))
    assert disc_net <= 0, 'the Discussion would grow by %d words' % disc_net
    # ---- Table 1, last cell of the grades row
    if t1_all:
        lvl = 'type I error at most %s for a nominal 0.025' % f3(T['max'])
    else:
        lvl = 'type I error %s for a nominal 0.025 (within the criterion in %d of %d cells)' % (rg(T['min'], T['max']), T['kept'], T['cells'])
    pwtxt = ('power lowest (%s) where disagreements lay farther apart than planned' % pmin) if (not pw_all and worst_pw in WIDER) else \
            ('power lowest (%s) with %s' % (pmin, ROW[worst_pw].lower()) if not pw_all else 'power at or above the target')
    table1 = ('simulation (Supplementary Tables {TS:kappa}, {TS:kappa-robustness}); under %s departures of grade shares or disagreement pattern, %s; %s'
              % (NUMW.get(n_dep, str(n_dep)), lvl, pwtxt))
    # ---- Supplementary Methods, E12: the closing sentence on robustness
    RS, RO = J['type1_reference_set'], J['type1_outside_reference_set']
    sm = ('With grade shares or a pattern of disagreement other than those of the planning table (one departure at a time: the rarest grade halved or '
          'doubled, the other share profile, disagreements one grade apart only or two or more grades apart only, the other planning table, and '
          'systematic over- or under-grading), the planned test had a type I error of %s for a nominal 0.025 (%s under the tables of the reference set, '
          '%s under the others), and its power differed from the target by %s to %s: it fell where the true variance of the estimated weighted kappa '
          'exceeded the variance the count was planned with (%s to %s times it) %s.' % (
              rg(T['min'], T['max']), rg(RS['min'], RS['max']), rg(RO['min'], RO['max']), sg(Pw['minus_target_min']), sg(Pw['minus_target_max']),
              f2(J['v_ratio_planned_alt']['min']), f2(J['v_ratio_planned_alt']['max']), cite))
    # ---- protocols table
    CB, DR = J['combined'], J['drift']
    prot = ('| Weighted kappa, departures from the planning table | Does the planned test keep its level, and how does its power change, when the grade '
            'shares or the pattern of disagreement differ from the planning table? | true tables with the null or the planned weighted kappa: the rarest '
            'grade halved or doubled, the other share profile, disagreements one grade apart only or two or more apart only, the other planning table, '
            'systematic over- or under-grading (80%% of disagreements in one direction); four pairs of departures; the drift check that SCOPE plans; %d designs '
            '| type I error; power; change from the planning table; ratio of the true to the planning variance | the planned test with the count and '
            'critical value that SCOPE displays; the textbook test for comparison | %s simulated studies per cell, %d cells | Supplementary Table '
            '{TS:kappa-robustness} |' % (J['designs'], format(J['reps'], ','), J['cells_departure'] + J['cells_control'] + J['cells_secondary']))
    novel = ('simulation (Supplementary Tables {TS:kappa}, {TS:kappa-robustness}, {TS:metrics}, {TS:metrics-intervals}); robustness to the grade shares and the '
             'disagreement pattern for the weighted kappa, and to the distribution of the scores for the AUPRC')
    # ---- the supplementary table
    if t1_all and pw_all:
        cap_lead = 'At the counts SCOPE plans, the planned test kept its level and reached its target power under every departure in all designs where the departure exists.'
    elif t1_all:
        cap_lead = ('At the counts SCOPE plans, the planned test kept its level in all %d cells; its power reached the target in %d of %d, and was lowest with %s '
                    '(%s for a target of %.2f), where the true variance of the estimated weighted kappa exceeds the planning model\'s.' % (
                        T['cells'], Pw['kept'], Pw['cells'], ROW[worst_pw].lower(), f3(dep[worst_pw]['power_worst_rate']), F(dep[worst_pw]['power_worst_target'])))
    else:
        cap_lead = ('At the counts SCOPE plans, the planned test kept its level in %d of %d cells and its power in %d of %d; the type I error was highest with %s (%s) '
                    'and the power lowest with %s (%s for a target of %.2f).' % (
                        T['kept'], T['cells'], Pw['kept'], Pw['cells'], ROW[T['worst']].lower(), f3(T['max']), ROW[worst_pw].lower(),
                        f3(dep[worst_pw]['power_worst_rate']), F(dep[worst_pw]['power_worst_target'])))
    caption = (TITLE + ' *Result.* %s '
               '*Simulation.* For each of the %d designs of Supplementary Table {TS:kappa}, true tables with the null value (type I error) or the planned value (power) '
               'of the weighted kappa but other grade shares or another pattern of disagreement, one departure at a time; %s simulated studies of the count SCOPE plans '
               'per table, analyzed with the planned test and the critical value SCOPE displays.' % (cap_lead, J['designs'], format(J['reps'], ',')))
    hdr = ['Departure from the planning table', 'True table', 'In the reference set^a^', 'Designs (null / planned value)^b^', 'Planned test: type I error', 'Level kept^c^',
           'Planned test: power minus target', 'Power kept^c^', 'True variance over the planned variance^d^', 'Textbook test: type I error']
    rows = []
    for k in ORDER:
        d = dep.get(k)
        if d is None:
            continue
        nn, na = int(d['designs_null']), int(d['designs_alternative'])
        if nn == 0 and na == 0:
            continue
        rows.append([ROW[k], HOW[k], 'yes' if k in REFSET else 'no', '%d / %d' % (nn, na), rg(d['type1_min'], d['type1_max'], f4) if nn else 'none',
                     '%d of %d' % (int(d['type1_kept']), nn) if nn else '', rg(d['power_minus_target_min'], d['power_minus_target_max'], sg), '%d of %d' % (int(d['power_kept']), na),
                     rg(d['v_ratio_planned_alt_min'], d['v_ratio_planned_alt_max'], f2) if na else '', rg(d['textbook_type1_min'], d['textbook_type1_max']) if nn else ''])
    cn = [r for r in sec if r['aim'] == 'combined' and r['cell'] == 'null']; ca = [r for r in sec if r['aim'] == 'combined' and r['cell'] == 'alternative']
    dn = [r for r in sec if r['aim'] == 'drift' and r['cell'] == 'null']; da = [r for r in sec if r['aim'] == 'drift' and r['cell'] == 'alternative']
    if cn:
        rows.append(['Two departures at once (secondary)', 'the shares of the doubled rarest grade or of the other profile, with the other planning table or with disagreements two or more grades apart only',
                     'no', '%d / %d (cells)' % (len(cn), len(ca)), rg(min(F(r['rate']) for r in cn), max(F(r['rate']) for r in cn), f4),
                     '%d of %d' % (sum(B(r['criterion_met']) for r in cn), len(cn)), rg(min(F(r['power_minus_target']) for r in ca), max(F(r['power_minus_target']) for r in ca), sg),
                     '%d of %d' % (sum(B(r['criterion_met']) for r in ca), len(ca)), rg(min(F(r['v_ratio_planned']) for r in ca), max(F(r['v_ratio_planned']) for r in ca), f2),
                     rg(min(F(r['textbook_rate']) for r in cn), max(F(r['textbook_rate']) for r in cn))])
    if dn:
        rows.append(['Drift check, a drop of the weighted kappa (secondary)', 'the periodic check that SCOPE plans (%d to %d cases): the planning table and the eight departures at the validated value'
                     % (min(int(F(r['n'])) for r in dn), max(int(F(r['n'])) for r in dn)),
                     'by departure', '%d / %d (cells)' % (len(dn), len(da)), rg(min(F(r['rate']) for r in dn), max(F(r['rate']) for r in dn), f4),
                     '%d of %d' % (sum(B(r['criterion_met']) for r in dn), len(dn)), rg(min(F(r['power_minus_target']) for r in da), max(F(r['power_minus_target']) for r in da), sg),
                     '%d of %d' % (sum(B(r['criterion_met']) for r in da), len(da)), '', rg(min(F(r['textbook_rate']) for r in dn), max(F(r['textbook_rate']) for r in dn))])
    nc_txt = '; '.join('%s: %s' % (ROW[k].lower(), dep[k]['not_constructible']) for k in ORDER if k in dep and dep[k]['not_constructible'])
    mc1 = max(F(r['mcse']) for r in per if r['status'] == 'ok' and r['cell'] == 'null')
    mcp = [F(r['mcse']) for r in per if r['status'] == 'ok' and r['cell'] == 'alternative']
    note = ('The planned test is the Wald test of ln(1 − κ~w~) with the standard error estimated from the study\'s own table; SCOPE takes its critical value as the '
            'largest of those simulated under the reference set of null tables (the planning table, the other planning table and the table whose disagreements all lie two or '
            'more grades apart, at the planned shares) and its power under the planning table only. '
            'The planning table is the latent-normal (threshold) table, in which most disagreements are one grade apart, or the diagonal mixture, as the design names; '
            'each departure changes one feature and keeps the weighted kappa at the null or the planned value, so the null hypothesis is true in every type I error cell. '
            'The rarest grade is the grade with the smallest planned share (with equal shares, the highest grade). In the threshold model of over- and under-grading the AI score is shifted '
            'against the reference score so that four of every five disagreements go in one direction; the reference keeps the planned shares. '
            '^a^ The departure\'s table is one of the null tables of the critical value. '
            '^b^ Designs in which the departure exists, for the null and the planned value. With quadratic weights a disagreement one grade apart costs little, so a low weighted kappa '
            'cannot arise from such disagreements alone; these tables do not exist (%s). '
            '^c^ Criterion fixed in advance: type I error at most 0.025 + 3 SE + 0.003 and power at least the target minus 3 SE minus 0.010 (rows of the planning table: the criterion of Supplementary Table {TS:kappa}, '
            'without the margins). SE, Monte Carlo standard error (at most %s for a type I error, %s to %s for a power). '
            '^d^ The large-sample variance of the estimated weighted kappa at the true table divided by the variance the count was planned with (the planning model at the '
            'planned shares and the planned weighted kappa); above 1 the study is noisier than planned and its power is lower. Type I errors within 0.0125 to 0.0375 (half to one and a half times the level, a common band of robustness): %d of %d. '
            'Textbook test: the estimated weighted kappa minus the null value divided by the same standard error, against 1.960. '
            'Source: `validation/c2-kappa-robustness/results/per-cell.csv`, `per-departure.csv`, `secondary-cells.csv`, `tables.csv`.' % (
                nc_txt or 'none', f4(mc1), f4(min(mcp)), f4(max(mcp)), T['bradley'], T['cells']))
    t = ['| ' + ' | '.join(hdr) + ' |', '|' + '|'.join('---' for _ in hdr) + '|'] + ['| ' + ' | '.join(r) + ' |' for r in rows]
    if set_widths:
        t = set_widths(t, [11, 20, 5, 6, 8, 5, 8, 5, 6, 6], ['l', 'l', 'l', 'r', 'r', 'r', 'r', 'r', 'r', 'r'])
    body = '\n'.join([': **Table {TS:kappa-robustness}.** %s' % normalize(caption), ''] + [normalize(x) for x in t] + ['', normalize(note), ''])
    sup = '::: {.landscape}\n%s\n:::\n' % body
    # ---- number trace (paragraph "With several claims")
    toks = [f3(T['max'])] + ([pmin] if not pw_all else [])
    rel = os.path.relpath(os.path.abspath(results_dir), PUB).replace(os.sep, '/')
    trace = ("c2 = js('@REL@/summary.json')\n"
             "src(%r, 'type I error (largest) and power (lowest) of the planned weighted-kappa test under departures from the planning table (grade shares, disagreement pattern)', "
             "'@REL@/summary.json (type1, power); per-cell.csv',\n"
             "    'type I %%.4f to %%.4f (kept %%d of %%d); power %%.4f to %%.4f, minus target %%+.4f to %%+.4f' %% (c2['type1']['min'], c2['type1']['max'], c2['type1']['kept'], c2['type1']['cells'], c2['power']['min_rate'], c2['power']['max_rate'], c2['power']['minus_target_min'], c2['power']['minus_target_max']),\n"
             "    '%%.3f' %% c2['type1']['max'] == %r%s)" % (
                 toks, f3(T['max']), (" and '%%.3f' %% c2['power']['min_rate'] == %r" % pmin) if not pw_all else " and c2['power']['minus_target_min'] >= 0")).replace('@REL@', rel)
    # ---- the plan: the summary of the study and its headline
    plan_c2 = ('**(c2) Weighted kappa under departures from the planning table** ([folder](URL(validation/c2-kappa-robustness/)); Supplementary Table {TS:kappa-robustness})\n'
               '- **Aim:** does the planned test keep its level, and how does its power change, when the grade shares or the pattern of disagreement differ from the planning table?\n'
               '- **Data:** the %d designs of study c at the counts and critical values SCOPE publishes; %d departures one at a time (the rarest grade halved or doubled, the other share '
               'profile, disagreements one grade apart only or two or more apart only, the other planning table, systematic over- or under-grading), four pairs, and the drift check '
               'SCOPE plans; %s simulated studies per cell.\n'
               '- **Result:** type I error %s under the departures (kept in %d of %d cells; %s inside the reference set of the critical value, %s outside it); power minus target %s to %s, '
               'lowest %s; two departures at once: type I error %s; drift check: type I error %s.\n'
               '- **What the paper says:** the level of the planned test does not rest on the planning table; its power does, so a study unsure of the pattern of disagreement '
               'should plan on the wider one.\n' % (
                   J['designs'], n_dep, format(J['reps'], ','), rg(T['min'], T['max'], f4), T['kept'], T['cells'], rg(RS['min'], RS['max'], f4), rg(RO['min'], RO['max'], f4),
                   sg(Pw['minus_target_min']), sg(Pw['minus_target_max']), ('with %s (%s)' % (ROW[worst_pw].lower(), pmin)), rg(CB['type1_min'], CB['type1_max'], f4),
                   rg(DR['type1_min'], DR['type1_max'], f4)))
    return {'results_sentence': normalize(results_sentence), 'results_sentence_words': nw, 'results_cut': RESULTS_CUT, 'results_cut_words': nc,
            'results_cut_optional': RESULTS_CUT2, 'results_cut_optional_words': nc2, 'results_net_words': nw - nc - nc2,
            'table1_evidence': normalize(table1), 'sup_methods_sentence': normalize(sm), 'protocols_row': normalize(prot), 'novel_methods_cell': normalize(novel),
            'sup_table': sup, 'trace_entry': trace, 'discussion_old': DISC_OLD, 'discussion_new': normalize(disc), 'discussion_cut_old': DISC_CUT_OLD,
            'discussion_cut_new': DISC_CUT_NEW, 'discussion_net_words': disc_net, 'plan_c2': plan_c2,
            'headline': {'type1_max': f3(T['max']), 'type1_all_kept': t1_all, 'power_all_kept': pw_all, 'power_min': pmin, 'worst_power_pattern': worst_pw},
            'development_run': bool(J.get('development_run'))}


if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else os.path.join(STUDY, 'results-dev'))
    d = fill_kappa_robustness_text(out)
    dev = d['development_run']
    mark = '<!-- DEVELOPMENT RUN: not results; the registered run writes results/ -->\n' if dev else ''
    json.dump(dict(d, note='DEVELOPMENT RUN: not results' if dev else 'registered run'), open(os.path.join(out, 'paper-text.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    open(os.path.join(out, 'sup-kappa-robustness.md'), 'w', encoding='utf-8').write(mark + d['sup_table'])
    if '--tables-dir' in sys.argv:
        if dev:
            sys.exit('a development run never writes into the tables of the paper')
        td = sys.argv[sys.argv.index('--tables-dir') + 1]
        open(os.path.join(td, 'sup-kappa-robustness.md'), 'w', encoding='utf-8').write(d['sup_table'])
    print('Results sentence (%d words; the cuts have %d + %d):\n  %s' % (d['results_sentence_words'], d['results_cut_words'], d['results_cut_optional_words'], d['results_sentence']))
    print('Discussion (net %+d words):\n  %s' % (d['discussion_net_words'], d['discussion_new']))
    print('Table 1 evidence cell:\n  ' + d['table1_evidence'])
    print('E12 sentence:\n  ' + d['sup_methods_sentence'])
