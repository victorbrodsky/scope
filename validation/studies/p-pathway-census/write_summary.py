#!/usr/bin/env python3
"""Write summary.md from the census tables. Every number is read from pathway-census.csv, census-stats.json, consistency-check.json
and the raw files of the checks on fresh pages; the default inputs quoted in the phase table are read from
raw/design-texts-index.json (the visible input fields of each design), and the sentences that describe a method were checked
against the complete Active formula and methods paragraph stored there.
Run: python3 write_summary.py   (after build_tables.py and consistency_check.py)"""
import csv, json, math, os, re, collections

HERE = os.path.dirname(os.path.abspath(__file__))
rows = list(csv.DictReader(open(os.path.join(HERE, 'pathway-census.csv'), encoding='utf-8')))
st = json.load(open(os.path.join(HERE, 'census-stats.json'), encoding='utf-8'))
prim = [r for r in rows if r['walk_kind'] == 'primary']
jl = lambda name: json.load(open(os.path.join(HERE, 'raw', name), encoding='utf-8')) if os.path.exists(os.path.join(HERE, 'raw', name)) else None
jh = lambda name: json.load(open(os.path.join(HERE, name), encoding='utf-8')) if os.path.exists(os.path.join(HERE, name)) else None
fresh = jl('fresh-check-index.json') or []
hid = (jl('hidden-radio-check-index.json') or {}).get('cases', [])
reopen = jl('reopen-check-index.json') or []
applyres = jl('apply-only-summary.json') or {}
cons = jh('consistency-check.json') or {}
texts = {t['signature']: t for t in (jl('design-texts-index.json') or []) if t.get('reached')}
radios = jl('radios-default.json') or {'groups': []}
builds = jl('builds-read.json') or {}                  # SHA-256 of the two builds the run read (record_builds.py)
builds_refresh = jl('builds-read-refresh.json') or {}  # the builds of a later re-read of some rows (refresh_rows.sh)
G = ['phase', 'mode', 'timing', 'continuousMethod', 'style', 'outcome', 'sampling', 'perfMetric', 'prognosticEndpoint', 'multTest']
TRAIN = ['training-wsi', 'training-cnn', 'fine-tuning-imagenet', 'fine-tuning-foundation']


def find(**kw):
    """The pathway that matches; leaf groups default to their first option, sampling to enriched."""
    kw.setdefault('sampling', ['enriched', 'n/a'])
    kw.setdefault('continuousMethod', ['cusum', 'n/a'])
    kw.setdefault('multTest', ['bonferroni', 'n/a'])
    c = [r for r in rows if all(r[k] in (v if isinstance(v, (list, tuple)) else [v]) for k, v in kw.items())]
    return c[0] if c else None


def one(**kw):
    r = find(**kw)
    if r is None:
        return 'not offered'
    return r['total_card'] if r['status'] == 'ok' else r['status']


def capdef(**kw):
    """The default CAP-style: with an imperfect reference where the design offers it, otherwise the gold-standard variant."""
    v = one(style='cap-imperfect', **kw)
    return (v, 'imperfect reference') if v != 'not offered' else (one(style='cap-gold', **kw), 'gold-standard reference')


def inp(field, **kw):
    """The value of a visible input field of the design (raw/design-texts-index.json); '?' when the design or the field is not there."""
    r = find(**kw)
    t = texts.get(r['signature']) if r else None
    if not t or field not in t['inputs']:
        return '?'
    return t['inputs'][field]['value']


n_prim, n_all, n_full = len(prim), len(rows), st['pathways_full_product']
cnt = lambda rs, k: collections.Counter(r[k] for r in rs)
ph, md, tm, oc = cnt(prim, 'phase_group'), cnt(prim, 'mode'), cnt(prim, 'timing'), cnt(prim, 'outcome')
stat_p = cnt(prim, 'status')
full_by = collections.Counter()
for r in prim:
    ncm = len([x for x in r['leaf_options_continuousMethod'].split(',') if x]) or 1
    nmt = len([x for x in r['leaf_options_multTest'].split(',') if x]) or 1
    for k in ('status', 'phase_group', 'mode', 'timing', 'outcome'):
        full_by[(k, r[k])] += ncm * nmt
eng = collections.Counter(r['engine_primary'] for r in prim)
distinct_tot = len({r['total_raw'] for r in prim if r['status'] == 'ok'})
distinct_calc = len({(r['total_raw'], r['active_formula_200']) for r in prim if r['status'] == 'ok'})
bc = st.get('build_comparison', {})
fresh_same = sum(1 for f in fresh if f.get('same'))
not_walked = st.get('full_product_not_walked', n_full - n_all)
rechk = st.get('recheck', {})
complete = (not_walked == 0)
bysig = {r['signature']: r for r in rows}


def cus(r):
    v = r['signature'].split('|')
    v[3] = 'cusum'
    return bysig.get('|'.join(v))


chart_rows = [r for r in rows if r['continuousMethod'] not in ('n/a', 'cusum')]
chart_same = sum(1 for r in chart_rows if cus(r) and cus(r)['total_raw'] == r['total_raw'] and cus(r)['status'] == r['status'])
nonok_p = [r for r in prim if r['status'] != 'ok']
nonok_all = [r for r in rows if r['status'] != 'ok']
n_nonok_p, n_nonok_full = len(nonok_p), n_full - full_by[('status', 'ok')]
nonok_kinds = collections.Counter((r['status'], r.get('status_reasons', ''), r['mode'], r['outcome'], r['prognosticEndpoint']) for r in nonok_p)
groups_walked = len({(r['mode'], r['outcome'], r['phase']) for r in rows})
ngroups = sum(1 for g in radios['groups'] if g.get('section') == 'section-01')
nopts = sum(len(g['options']) for g in radios['groups'] if g.get('section') == 'section-01')
nother = sum(1 for g in radios['groups'] if g.get('section') != 'section-01')
optn = {g['name']: len(g['options']) for g in radios['groups']}
per_train = collections.Counter(r['phase'] for r in prim if r['phase'] in TRAIN)
hid_counted = [h for h in hid if h.get('counted') and h.get('set') != 'exploratory']
hid_exp = [h for h in hid if h.get('set') == 'exploratory']
hid_exp_counted = [h for h in hid_exp if h.get('counted')]
hid_same = [h for h in hid_counted if h.get('same')]
hid_tr = [h for h in hid_counted if h.get('set') == 'training']
hid_tr_same = [h for h in hid_tr if h.get('same')]
hid_ot = [h for h in hid_counted if h.get('set') == 'other']
hid_ot_same = [h for h in hid_ot if h.get('same')]
hid_total_same = [h for h in hid_counted if h['compared'].get('total') and h['compared'].get('status') and h['compared'].get('card') and h['compared'].get('sticky')]
re_ok = [r for r in reopen if r.get('accepted')]
re_same = [r for r in reopen if r.get('same')]

L = []
A = L.append
A('# Pathway census of SCOPE 93.40: results')
A('')
sha = lambda d, role: (d.get(role) or {}).get('sha256', '?')
A(f'Builds read: the census was registered and first run on SCOPE 93.36 (tag `v93.360`): `index.html` (minified; SHA-256 `{sha(builds, "minified")}`) for the walk and `pathology-ai-sample-size-calculator.html` (readable; SHA-256 `{sha(builds, "readable")}`) for the comparison (`raw/builds-read.json`). Each later round read the pathways again on the builds it names below, and every row of `pathway-census.csv` holds the reading of the round in its column `read_round` (`SCOPE_VERSION` "{", ".join(st.get("versions", []))}"). Every number below is read from the files of this folder; `protocol.md` states the checks and their criteria, and `README.md` describes the method and how to re-run it. The census reads the page; nothing is simulated, so no number carries Monte Carlo error.')
n_reread = st.get('pathways_re_read_later', 0)
rr_ = st.get('re_read') or {}
cl_chart = jl('clean-signatures-chart.json') or []
cl_corr = jl('clean-signatures-correction.json') or []
if n_reread and (cl_chart or cl_corr):
    A('')
    A(f'Inside one page the walk visits many leaf combinations, so a leaf group that a design hides can keep the value set for the combination visited before. {len(cl_chart) + len(cl_corr):,} second-pass pathways had been read in that state ({len(cl_chart):,} with a hidden chart method other than CUSUM under initial or periodic timing, {len(cl_corr)} with a hidden correction other than Bonferroni in the management-decision endpoint, which hides the correction card). All were read again on the same build on pages on which the hidden group never moved (`make_clean_targets.py`, an exploratory step designed after the results of a walk were seen and specified before this run; `protocol.md`), and the census holds the re-reads: {rr_.get("identical", 0):,} of {rr_.get("compared", 0):,} equal the first read in status, Total and card' + ('.' if not rr_.get('different') else f'; the {len(rr_["different"])} that differ are listed in section (d).'))
elif n_reread:
    A('')
    A(f'{n_reread:,} pathways were read again by real clicks on `index.html` with SHA-256 `{sha(builds_refresh, "minified")}`' + (f' (and those of them in the sample on the readable build with SHA-256 `{sha(builds_refresh, "readable")}`)' if sha(builds_refresh, 'readable') != '?' else '') + '; their rows in `pathway-census.csv` and every count below use that reading (`raw/refresh-signatures.json`, `raw/builds-read-refresh.json`).')
for _rs in st.get('rounds') or []:   # the census brought to the build of a later registration round (refresh_round.py; a dated deviation of protocol.md)
    _rid = _rs['round']
    _rr = jl('%s-refresh.json' % _rid) or {}
    _bd = jl('builds-read-%s.json' % _rid) or {}
    _co = _rr.get('compared_outside_selection') or {}
    _cn = jl('correction-note-index.json') or []
    _bc = st.get('build_comparison') or {}
    _nm = {'nTotal': 'the Total', 'status': 'the status', 'card': 'the card', 'label': 'the label of the card', 'unit': 'its unit', 'formula': 'the opening of the Active formula',
           'methods': 'the opening of the methods paragraph', 'ids': 'the identifiers of the published result'}
    _mk = lambda xs: sum(1 for x in xs if x.get('round') == _rid)
    _cf = _rs.get('changed_fields') or {}
    _ap = (applyres.get('round') or {}).get(_rid) or []
    _and = lambda xs: xs[0] if len(xs) == 1 else ', '.join(xs[:-1]) + ' and ' + xs[-1]
    A('')
    if _rr.get('reproduction'):   # a later release reading every pathway again (tools/census_r937.py of the 93.40 package): not a registration round
        _subset = len(rows) != _rs['re_read']
        A(f'**Release {_rr.get("release", "?")}' + (', its final build' if _subset else ': every pathway read again') + f'** (a reproduction of the census on that release, not a registration round: the targets, '
          + ('the walk' if _subset else 'the walk and every check') + ' were run unchanged, and the protocol was not registered again): '
          + f'`index.html` SHA-256 `{sha(_bd, "minified")}` and `pathology-ai-sample-size-calculator.html` SHA-256 `{sha(_bd, "readable")}` (`raw/builds-read-{_rid}.json`). '
          + ((f'All {_rs["re_read"]:,} pathways were read again on it' if len(rows) == _rs['re_read'] else f'The {_rs["re_read"]:,} pathways that match ' + '; '.join('`%s`' % x for x in _rr.get('selectors', [])) + (f' ({_rr["why"]})' if _rr.get('why') else '') + ' were read again on it')
             + f' (`raw/walk-minified-{_rid}.jsonl`); their rows in `pathway-census.csv` (column `read_round`) and every count below use that reading. ')
          + ((f'{_rs["changed_rows"]:,} of them differ from their previous reading, in ' + _and([f'{_nm.get(k, k)} ({v:,})' for k, v in sorted(_cf.items(), key=lambda kv: -kv[1])]) + ' (`census-stats.json`, `rounds`)') if _rs.get('changed_rows') else 'None of them differs from its previous reading')
          + (f'; {_rs["unreachable_or_on_another_state"]} targets were not reached' if _rs.get('unreachable_or_on_another_state') else '') + '. '
          + ((f'The readable-build sample\'s {(_bc.get("readable_read_on") or {}).get(_rid, 0)} pathways of this selection were read again on it too; the other checks of the study were not repeated for this layer '
              + '(they were made on the build of the previous layer, and none of them reads what the changes of this build touch).') if not _rr.get('checks_on_this_build') else
             (f'The checks below were made on that build: the comparison between the builds ({(_bc.get("readable_read_on") or {}).get(_rid, 0)} of {_bc.get("compared", 0)} pathways), the fresh page ({_mk(fresh)} of {len(fresh)}), the saved plans ({_mk(reopen)} of {len(reopen)} reopened, {len(_ap)} applied by the project tool), '
              + f'the hidden radios ({_mk(hid)} of {len(hid)} cases), the note under the correction card ({_mk(_cn)} of {len(_cn)} designs) and the design texts ({_mk(list(texts.values()))} of {len(texts)} designs).')))
        continue
    A(('**DEVELOPMENT TEST, NOT RESULTS** (a subset, `raw/%s-refresh.json`). ' % _rid if _rr.get('development_run') else '')
      + f'**The build of registration round `{_rid}`** (the deviation of {_rr.get("deviation", "?")} in `protocol.md`): `index.html` SHA-256 `{sha(_bd, "minified")}` and '
      + f'`pathology-ai-sample-size-calculator.html` SHA-256 `{sha(_bd, "readable")}` (`raw/builds-read-{_rid}.json`). The {_rs["re_read"]:,} pathways that match '
      + '; '.join('`%s`' % x for x in _rr.get('selectors', []))
      + (f', and every pathway of the {len(_rr["widened_groups"])} mode x output x phase groups in which a sampled pathway outside the selection differed ({", ".join(_rr["widened_groups"])}),' if _rr.get('widened_groups') else '')
      + f' were read again on it (`raw/walk-minified-{_rid}.jsonl`); their rows in `pathway-census.csv` (column `read_round`) and every count below use that reading. '
      + ((f'{_rs["changed_rows"]:,} of them differ from their reading on the earlier build, in ' + _and([f'{_nm.get(k, k)} ({v:,})' for k, v in sorted(_cf.items(), key=lambda kv: -kv[1])]) + ' (`census-stats.json`, `rounds`)') if _rs.get('changed_rows') else 'None of them differs from its reading on the earlier build')
      + (f'; {_rs["unreachable_or_on_another_state"]} targets were not reached' if _rs.get('unreachable_or_on_another_state') else '') + '. '
      + f'The other {len(rows) - _rs["re_read"]:,} pathways keep their reading on the earlier build; {_co.get("readable", 0)} of them in the readable-build sample and {_co.get("fresh", 0)} in the fresh-page check were read on the build of the round, and {len(_rr.get("outside_differences") or [])} differed from it. '
      + f'The checks below were made on the build of the round: the comparison between the builds ({(_bc.get("readable_read_on") or {}).get(_rid, 0)} of {_bc.get("compared", 0)} pathways), the fresh page ({_mk(fresh)} of {len(fresh)}), the saved plans ({_mk(reopen)} of {len(reopen)} reopened, {len(_ap)} applied by the project tool), '
      + f'the hidden radios ({_mk(hid)} of {len(hid)} cases), the note under the correction card ({_mk(_cn)} of {len(_cn)} designs) and the design texts ({_mk(list(texts.values()))} of {len(texts)} designs).')
A('')
A('## Counts')
A('')
A(f'- **Radio groups in section 01 (Study design): {ngroups}**, with {nopts} options in all: Phase ({optn.get("phase")}), Mode ({optn.get("mode")}), Timing ({optn.get("timing")}), Continuous monitoring method ({optn.get("continuousMethod")}), Statistical style ({optn.get("style")}), Output type ({optn.get("outcome")}), Sampling design ({optn.get("sampling")}), Primary endpoint performance metric ({optn.get("perfMetric")}), the prognostic reader-study endpoint ({optn.get("prognosticEndpoint")}) and Multiple-testing correction ({optn.get("multTest")}). The page holds {nother} further radio groups, all in section 02 (Input parameters); they are inputs, not Study design choices, and stayed at their defaults (`study-design-radios.csv`, `raw/radios-default.json`).')
A(f'- **Reachable pathways: {n_prim:,}** combinations of the eight design-defining groups (phase, mode, timing, style, output, sampling, metric, endpoint), with the chart method and the correction at their first option; **{n_full:,}** when the monitoring-chart method (four charts, shown under continuous timing) and the multiple-testing correction (four procedures, shown for the Study designs that can carry a family of claims, whatever the number of claims at the default inputs) are counted as well.')
if complete:
    A(f'- **All {n_full:,} were walked** by real clicks and recorded in `pathway-census.csv`.')
else:
    A(f'- **Walked: {n_all:,}** ({n_prim:,} primary pathways and {n_all - n_prim:,} leaf combinations). The other {not_walked:,} combinations differ from a walked pathway only in the chart method or the correction; their number is exact, because every pathway records the options its two leaf groups offer.')
A(f'- **By phase** (primary / full product): validation {ph["validation"]:,} / {full_by[("phase_group", "validation")]:,}; verification of a SaMD {ph["verification SaMD"]:,} / {full_by[("phase_group", "verification SaMD")]:,}; verification of an IVD {ph["verification IVD"]:,} / {full_by[("phase_group", "verification IVD")]:,}; training from scratch {ph["training (from scratch)"]} / {full_by[("phase_group", "training (from scratch)")]}; fine-tuning {ph["fine-tuning"]} / {full_by[("phase_group", "fine-tuning")]} ({", ".join(sorted({str(v) for v in per_train.values()}))} per training or fine-tuning phase: the Mode, Timing and Statistical style cards are hidden there).')
A(f'- **By mode**: Autonomous {md["autonomous"]:,} / {full_by[("mode", "autonomous")]:,}; Assistive {md["assistive"]:,} / {full_by[("mode", "assistive")]:,}; Hybrid {md["hybrid"]:,} / {full_by[("mode", "hybrid")]:,}; no mode (training and fine-tuning) {md["n/a"]} / {full_by[("mode", "n/a")]}.')
A(f'- **By timing**: initial {tm["initial"]:,} / {full_by[("timing", "initial")]:,}; periodic {tm["periodic"]:,} / {full_by[("timing", "periodic")]:,}; continuous {tm["continuous"]:,} / {full_by[("timing", "continuous")]:,}; no timing (training and fine-tuning) {tm["n/a"]} / {full_by[("timing", "n/a")]}.')
A(f'- **By output** (primary / full product): single-label {oc["single"]:,} / {full_by[("outcome", "single")]:,}; multi-label {oc["multi"]:,} / {full_by[("outcome", "multi")]:,}; prognostic {oc["prognostic-time-to-event"]:,} / {full_by[("outcome", "prognostic-time-to-event")]:,}; ordinal {oc["ordinal"]:,} / {full_by[("outcome", "ordinal")]:,}; continuous binned {oc["cont-segmented"]:,} / {full_by[("outcome", "cont-segmented")]:,}; continuous whole range {oc["cont-correlation"]:,} / {full_by[("outcome", "cont-correlation")]:,}.')
if n_nonok_p == 0:
    A(f'- **Status at the default inputs**: all {n_prim:,} primary pathways ({n_full:,} in the full product) return a finite Total with status `ok`. No pathway was unsupported, invalid, unattainable, incomplete or in error.')
else:
    one_design = (len(nonok_kinds) == 1)
    (k_status, k_reason, k_mode, k_out, k_ep), _n = nonok_kinds.most_common(1)[0]
    if one_design and k_mode == 'hybrid' and k_ep == 'mgmt-decision':
        A(f'- **Status at the default inputs**: {stat_p["ok"]:,} of {n_prim:,} primary pathways return a finite Total with status `ok` ({full_by[("status", "ok")]:,} of {n_full:,} in the full product). The other {n_nonok_p} ({n_nonok_full} in the full product) are one design, the Hybrid workflow with the management-decision reader endpoint, which SCOPE reports as `{k_status}` with the reason `{k_reason}` and a dash in place of the Total (`non-ok-pathways.csv`). No pathway was invalid, unattainable, incomplete or in error.')
    else:
        A(f'- **Status at the default inputs**: {stat_p["ok"]:,} of {n_prim:,} primary pathways return a finite Total with status `ok` ({full_by[("status", "ok")]:,} of {n_full:,} in the full product). The other {n_nonok_p} ({n_nonok_full} in the full product): ' + '; '.join(f'{n} with status `{k[0]}`, reason `{k[1]}` ({k[2]}, {k[3]}, endpoint {k[4]})' for k, n in nonok_kinds.most_common()) + ' (`non-ok-pathways.csv`).')
A(f'- **Distinct results**: the {stat_p["ok"]:,} primary pathways with a Total give {distinct_tot:,} distinct Totals and {distinct_calc:,} distinct pairs of Total and Active formula (first 200 characters). Pathways coincide where a design choice does not bind at the default inputs (section (d)).')
A('')

# ---- checks -------------------------------------------------------------------------------------------------------------------------
ONAME_EARLY = {'single': 'single-label output', 'multi': 'multi-label output', 'ordinal': 'ordinal output', 'cont-segmented': 'continuous binned output', 'cont-correlation': 'continuous whole-range output', 'prognostic-time-to-event': 'prognostic output'}
crit = []   # (measure, criterion, measured, met)


def C(measure, criterion, measured, met):
    crit.append((measure, criterion, measured, 'met' if met else '**missed**'))


unreach = st.get('unreachable_reasons', {})
unreach_other = {k: v for k, v in unreach.items() if not re.search(r'\((disabled|option hidden|missing)\)', k)}
C('Unreachable targets that are neither a hidden group nor a disabled or hidden option', '0', f'{sum(unreach_other.values())} (of {sum(unreach.values()):,} unreachable targets, all of them a disabled option)' if not unreach_other else f'{sum(unreach_other.values())}: {unreach_other}', not unreach_other)
lsp = st.get('leaf_second_pass', {})
C('Second-pass targets that are unreachable or land on another state', '0', f'{lsp.get("targets_unreachable", "?")} unreachable, {lsp.get("target_mismatch", "?")} on another state (of {lsp.get("pathways", 0):,})', lsp.get('targets_unreachable') == 0 and lsp.get('target_mismatch') == 0)
C('Confirmation reads (every 20th pathway) that differ from the first read', '0', f'{rechk.get("differs", 0)} of {rechk.get("same", 0) + rechk.get("differs", 0)}', rechk.get('differs', 0) == 0)
npe = len(cons.get('groups_with_page_errors', {})) + len(cons.get('groups_ended_in_error', []))
C('Page errors thrown during the walk', '0', f'{npe} of {cons.get("groups_done", "?")} groups', npe == 0)
C('Pathways with status `ok` and a blank or non-finite Total', '0', f'{cons.get("ok_without_finite_total", "?")} without a finite Total, {cons.get("ok_with_blank_card", "?")} with a blank card (of {cons.get("status_ok", 0):,})', cons.get('ok_without_finite_total') == 0 and cons.get('ok_with_blank_card') == 0)
C('Pathways whose sticky Total differs from the Results Total', '0', f'{cons.get("sticky_differs_from_card", "?")} of {cons.get("pathways", 0):,}', cons.get('sticky_differs_from_card') == 0)
C('Pathways with a status other than `ok` and no stated reason', '0', f'{cons.get("not_ok_without_reason", "?")} of {cons.get("status_not_ok", 0):,}', cons.get('not_ok_without_reason') == 0)
ntr_bad = (cons.get('training_with_timing_choice', 0) or 0) + (cons.get('training_with_chart_method', 0) or 0) + (cons.get('training_with_hidden_timing_not_initial', 0) or 0) + (cons.get('training_with_monitoring_identifier', 0) or 0)
C('Training or fine-tuning pathways that show a Timing choice or a chart method', '0', f'{ntr_bad} of {cons.get("training_pathways", "?")}', ntr_bad == 0 and bool(cons))
if hid:
    C('Hidden-radio cases in which the hidden value changes the result', '0 of the counted cases', f'{len(hid_counted) - len(hid_same)} of {len(hid_counted)} ({len(hid_counted) - len(hid_total_same)} in status, Total, card or sticky Total)', len(hid_counted) == len(hid_same))
if hid_exp:
    _xs = [h for h in hid_exp_counted if h.get('same')]
    C('Hidden-radio cases of the management-decision endpoint in which the hidden correction changes the result (exploratory)', '0 of the counted cases', f'{len(hid_exp_counted) - len(_xs)} of {len(hid_exp_counted)} ({sum(1 for h in hid_exp_counted if not h["compared"].get("total"))} in the Total)', len(hid_exp_counted) == len(_xs))
_rrc = st.get('re_read') or {}
if _rrc.get('compared'):
    C('Re-reads of pathways read with a hidden leaf value that differ from the first read in status, Total or card (exploratory)', '0', f'{len(_rrc.get("different") or [])} of {_rrc.get("compared"):,}' + (f'; {_rrc.get("unreachable_or_on_another_state")} targets not reached' if _rrc.get('unreachable_or_on_another_state') else ''), not _rrc.get('different') and not _rrc.get('unreachable_or_on_another_state'))
sck = st.get('settled_check') or {}
if sck:
    C('Settled re-reads (groups with deferred minimum counts) that differ from the walk', '0 (set after the first pass was read)', f'{sck.get("different")} of {sck.get("compared"):,}' + (f'; {sck.get("unreachable_or_on_another_state")} targets not reached' if sck.get('unreachable_or_on_another_state') else ''), sck.get('different') == 0 and sck.get('unreachable_or_on_another_state') == 0 and sck.get('groups_where_the_wait_ended_unsettled') == 0)
C('Fresh-page reads that differ from the walk (signature, status, Total, card)', '0 of 45', f'{len(fresh) - fresh_same} of {len(fresh)}', bool(fresh) and fresh_same == len(fresh))
if bc:
    C('Readable-build reads that differ from the minified build (status, Total at full precision, card)', '0', f'{bc.get("different")} of {bc.get("compared")}', bc.get('different') == 0 and bc.get('readable_rows_without_minified_row', 0) == 0)
if applyres:
    C('Saved plans rejected on reopening', '0', f'{applyres.get("rejected")} of {applyres.get("files")} (project tool); {len(reopen) - len(re_ok)} of {len(reopen)} (fresh-page check)', applyres.get('rejected') == 0 and applyres.get('applied') == applyres.get('files') and len(re_ok) == len(reopen))
if reopen:
    C('Saved plans that reopen to another design, status, Total or card than the walk recorded', '0', f'{len(reopen) - len(re_same)} of {len(reopen)}', len(re_same) == len(reopen))

A('## Checks on the walk')
A('')
_rr0 = st.get('readable_recheck') or {}
A(f'- **Second read**: the first pathway of every page and every 20th after it were read again 350 ms after an explicit `calculate()`: {rechk.get("same", 0)} of {rechk.get("same", 0) + rechk.get("differs", 0)} identical (Total, status, card) in the walks of the minified build' + (f', and {_rr0.get("same", 0)} of {_rr0.get("same", 0) + _rr0.get("differs", 0)} in the walk of the readable build' if _rr0 else '') + '.' + ((' The one that differs is the first read of a page' if rechk.get('differs') == 1 else f' The {rechk.get("differs")} that differ are first reads of a page') + ' in a group with deferred minimum counts (third item); the census holds the confirmation read.' if rechk.get('differs') else ''))
if cons:
    A(f'- **Every pathway** (`consistency-check.json`): the sticky Total equals the Results Total in {cons["sticky_text_equals_card"] + cons["sticky_digits_equal_card_text_differs"]:,} of {cons["pathways"]:,} pathways, read straight after the click' + (f' (in {cons["sticky_digits_equal_card_text_differs"]} of them, the prognostic training designs, the card carries the sign "≈" before the number and the sticky bar shows the number alone)' if cons.get('sticky_digits_equal_card_text_differs') else '') + f'; every one of the {cons["status_ok"]:,} pathways with status `ok` has a finite positive Total and a number on the card' + (f'; every one of the {cons["status_not_ok"]:,} with another status states a reason and shows no number' if cons.get('status_not_ok') else '') + f'; no page error was thrown in any of the {cons["groups_done"]} groups; none of the {cons["training_pathways"]} training and fine-tuning pathways shows a Timing choice or a chart method, and each holds "initial" as its hidden timing.')
rr = st.get('readable_recheck') or {}
rr_txt = ''
if rr.get('differing'):
    x = rr['differing'][0]
    v = x['signature'].split('|')
    rr_txt = f' (in the readable-build walk, which made its first read straight after the clicks that define a group, {rr["differs"]} of {rr["same"] + rr["differs"]} confirmation reads differed from the first read: {ONAME_EARLY.get(v[5], v[5])}, {v[0].replace("verification-ivd", "verification of an IVD").replace("verification-samd", "verification of a SaMD")}, {x["first_card"]} at the first read and {x["second_card"]} at the confirmation read, which is the value recorded)'
if sck:
    A(f'- **Deferred minimum counts** (`raw/walk-minified-settled.jsonl`, a check added after the first pass was read): after a click on Phase or Output type the page writes the minimum counts of the new design into three input fields by a deferred task and recalculates, so for a moment the Results card and the sticky bar show the Total of the previous counts' + rr_txt + f'. The minimum counts differ from those of the default page (30 positive, 30 negative, 60 in total) in {sck.get("groups")} of the 126 groups: a continuous output in a verification phase (30 / 30 / 40) and a single- or multi-label output in verification of an IVD (50 / 50 / 100). All {sck.get("compared"):,} pathways of these groups were read again by a walk that waits for the deferred task after the clicks that define the group (the wait, which includes the calculation that the deferred task starts, was at most {sck.get("longest_wait_ms", 0) / 1000:.0f} s on the heavily loaded machine): {sck.get("identical"):,} of {sck.get("compared"):,} identical to the first read in status, Total and card' + ('.' if not sck.get('different') else f'; the {sck.get("different")} that differ are listed in `settled-differences.csv`, and the census holds their settled read.'))
dmc = st.get('deferred_minimum_counts') or {}
if dmc:
    A(f'- **Deferred minimum counts**: after the clicks that define a group the walk waited until the page had written the minimum evaluable counts of the phase and output into their three input fields (a deferred task of the page, followed by a recalculation). The wait ended with the fields at the values the page deduces in {dmc.get("groups", 0) - dmc.get("wait_ended_unsettled", 0)} of {dmc.get("groups", 0)} groups (longest wait {dmc.get("longest_wait_ms", 0) / 1000:.1f} s); the counts differ from those of the default page (30 positive, 30 negative, 60 in total) in {len(dmc.get("groups_with_counts_other_than_default", []))} groups (a continuous output in a verification phase, 30 / 30 / 40; a single- or multi-label output in verification of an IVD, 50 / 50 / 100).')
A(f'- **Fresh page**: {fresh_same} of {len(fresh)} randomly drawn pathways, each reached on its own fresh page, gave the walk\'s signature, Total, card and status (`raw/fresh-check-index.json`).')
if bc:
    n_rand = bc.get('compared', 0) - bc.get('non_ok_compared', 0)
    A(f'- **Between builds**: {bc.get("compared")} pathways were re-run on the readable build: ' + (f'all {bc.get("non_ok_compared")} with a status other than `ok`, plus five drawn at random (seed 20261122) from the first-pass pathways of each of the {groups_walked} mode x output x phase groups, or the whole group where it holds fewer ({n_rand} pathways).' if bc.get('non_ok_compared') else f'five drawn at random (seed 20261122) from the first-pass pathways of each of the {groups_walked} mode x output x phase groups, or the whole group where it holds fewer.') + f' **{bc.get("identical")} of {bc.get("compared")} identical** in status, in the Total as a full-precision double and in the card text (`build-comparison.csv`).')
A(f'- **Chart method**: in {chart_same:,} of {len(chart_rows):,} pathways with another chart (SPRT, EWMA, e-process) the Total equals that of the same design under the CUSUM chart; the chart method changes the chart on the monitoring card, never the window or the cohort (`leaf-product.csv`).')
if hid:
    A(f'- **Hidden radios** (`raw/hidden-radio-check-index.json`): {len(hid_counted)} detours select a non-default value in a group and then move to a design that hides the group ({len(hid) - len(hid_exp) - len(hid_counted)} further detours are not counted because the page does not offer them or shows the group in the final design). Status, Total, card and sticky Total are those of the design reached without the detour in {len(hid_total_same)} of {len(hid_counted)}. The complete result (also labels, visible Results cards, complete Active formula, complete methods paragraph, timing identifiers and options offered) is identical in {len(hid_same)} of {len(hid_counted)}: {len(hid_tr_same)} of {len(hid_tr)} training and fine-tuning designs reached after Continuous or Periodic timing, and {len(hid_ot_same)} of {len(hid_ot)} cases for the other groups.' + (' The cases that differ do so in text only; they are listed in section (d).' if len(hid_same) < len(hid_counted) and len(hid_total_same) == len(hid_counted) else ''))
if hid_exp:
    ex_same = [h for h in hid_exp_counted if h.get('same')]
    ex_tot = [h for h in hid_exp_counted if h['compared'].get('total') and h['compared'].get('status') and h['compared'].get('card')]
    A(f'- **Hidden correction of the management-decision endpoint** (four exploratory hidden-radio cases, designed after the results of a walk were seen and specified before this run): a Holm selection for the concordance endpoint, then the management-decision endpoint, which hides the correction card. The page held Holm while the card was hidden in {sum(1 for h in hid_exp_counted if h.get('valueHeldWhileHidden_afterDetour') == 'holm')} of {len(hid_exp_counted)} cases. The Total equals that of the same design reached without the detour in {len(ex_tot)} of {len(hid_exp_counted)} cases, and the complete result (as for the other hidden-radio cases) is identical in {len(ex_same)} of {len(hid_exp_counted)}: ' + '; '.join(f'{h["case"]}: ' + (f'{h["card"]} either way' if h['compared'].get('total') else f'{(h.get("A") or {}).get("card")} after the detour against {(h.get("B") or {}).get("card")} without it') for h in hid_exp_counted) + '.')
if applyres or reopen:
    A(f'- **Saved plans**: the value sets (Download JSON) of {applyres.get("files", len(reopen))} sampled pathways, saved from the readable build, were applied through the Upload path on the minified build. The project\'s own tool (`test-suite/tools/param_sweep.js --applyOnly`) reports {applyres.get("applied")} accepted and {applyres.get("rejected")} rejected' + (f' ({applyres.get("plans_run_again_after_a_page_load_timeout_of_the_tool")} plans were run through the tool a second time after its page load timed out on the loaded machine)' if applyres.get('plans_run_again_after_a_page_load_timeout_of_the_tool') else '') + f'. On a fresh page per plan (`reopen_check.js`), {len(re_ok)} of {len(reopen)} were accepted and {len(re_same)} of {len(reopen)} reopened to the design, status, Total (full precision) and card that the walk recorded.')
A('')

# ---- (a) methods paragraph --------------------------------------------------------------------------------------------------------
A('## (a) Paragraph for the Methods')
A('')
if n_nonok_p == 0:
    s_status = 'Every combination returned a finite total. '
elif len(nonok_kinds) == 1 and nonok_p[0]['mode'] == 'hybrid' and nonok_p[0]['prognosticEndpoint'] == 'mgmt-decision':
    s_status = f'Every combination returned a finite total except one design, the Hybrid workflow with a management-decision reader endpoint ({n_nonok_p} of {n_prim:,}), which SCOPE reports as unsupported with its reason. '
else:
    s_status = f'{stat_p["ok"]:,} combinations returned a finite total; the other {n_nonok_p} returned a stated reason. '
para = (f'The Study design section of SCOPE has ten radio groups: study phase, AI mode, timing, continuous-monitoring method, statistical style, output type, sampling design, primary endpoint metric, the endpoint of a prognostic reader study, and the multiple-testing correction. '
        f'The page hides or disables the options a design cannot use (for example the mode, timing and style cards in the training phases, periodic monitoring and verification of an in vitro diagnostic for a prognostic output, and the imperfect-reference style outside the designs its error model covers), so not every combination can be displayed. '
        f'A script enumerated every combination that can be reached by clicking only visible, enabled options and recorded the result at the default inputs of that combination. '
        f'There are {n_prim:,} combinations of the eight groups that define the design, and {n_full:,} when the choice of monitoring chart (under continuous timing) and of multiplicity procedure (in the designs that can carry a family of claims) is counted. '
        + (f'All {n_full:,} were visited. ' if complete else f'All {n_prim:,} were visited, together with {n_all - n_prim:,} of the chart and procedure variants. ')
        + s_status +
        f'Each combination was assigned to one of {len(eng)} primary calculation engines from its settings and from the identifiers the result carries (the multiplicity, monitoring, planning-interval and budget engines act on top of these). '
        f'A sample of {bc.get("compared", 0)} combinations (five drawn at random from each mode, output and phase group' + (', and every combination without a total' if bc.get('non_ok_compared') else '') + f') gave bit-identical totals on the minified and the readable build, {fresh_same} of {len(fresh)} combinations reached on a fresh page reproduced the totals of the walk, and {len(re_same)} of {len(reopen)} saved plans reopened to the same design and total. '
        f'The census shows that every pathway runs and which engine it uses; it is not evidence that the engine is correct, which the concordance, reproduction and operating-characteristic layers address.')
A(para)
A('')
A('Engines by number of primary pathways (`pathway-counts.csv`): ' + '; '.join(f'{k} {v:,}' for k, v in sorted(eng.items(), key=lambda x: -x[1])) + '.')
A('')

# ---- (b) phase table --------------------------------------------------------------------------------------------------------------
AU = dict(mode='autonomous', outcome='single', perfMetric='sesp')
g = lambda phase, timing, style: one(phase=phase, timing=timing, style=style, **AU)
tr = lambda phase, o='single': one(phase=phase, outcome=o, perfMetric=['sesp', 'n/a', 'tdauc'])
ti = lambda f, phase, **kw: inp(f, phase=phase, **({'outcome': 'single', 'perfMetric': ['sesp', 'n/a']} | kw))
vi = lambda f, phase='validation', timing='initial', style='fda', **kw: inp(f, phase=phase, timing=timing, style=style, **(AU | kw))
A('## (b) What SCOPE plans in each study phase')
A('')
A('Totals are the Total cohort card at the default inputs for an Autonomous, single-label, sensitivity and specificity design with two equal classes under enriched sampling (FDA-style / the default CAP-style, which is CAP-style with an imperfect reference). "Not offered" means the page disables the option. The method cells were checked against the complete Active formula and methods paragraph of the pathways they describe, and the default inputs they quote are the values of the visible input fields of those pathways (`raw/design-texts-index.json`).')
A('')
A('| Phase or timing | What the count is | Method by output type | What differs from the neighbouring row | Total at the defaults (FDA-style / default CAP-style) |')
A('|---|---|---|---|---|')
tc = lambda f, phase: inp(f, phase=phase, outcome='cont-correlation', perfMetric='n/a')
fl = lambda f, phase, o: inp(f, phase=phase, mode='autonomous', timing='initial', style='fda', outcome=o)


def pct(x):
    """A proportion entered as 0.05 written as 5%."""
    try:
        v = float(x) * 100
        return (f'{v:.0f}' if abs(v - round(v)) < 1e-9 else f'{v:g}') + '%'
    except Exception:
        return x


pv = lambda f, phase: inp(f, phase=phase, mode='autonomous', timing='initial', style='fda', outcome='prognostic-time-to-event')
tp = lambda f, phase: inp(f, phase=phase, outcome='prognostic-time-to-event', perfMetric='c-index')
A(f'| **Training from scratch** (whole-slide model; CNN on tiles) | The training set (parts; training patients for a prognostic output) at which the learning curve reaches the target performance. The Mode, Timing and Statistical style cards are hidden: one design per output and sampling design | Single- and multi-label: per class (label) max({ti("lcFloor", "training-wsi")}, (α_LC/(1 − A_target))^(1/β_LC) × τ × M_cap / f_aug) × DEFF, summed over classes (multi-label: divided by the labels per part). Ordinal: the same curve on 1 − κ_w, per level. Binned: one curve shared by the bins. Whole range: one set, minimum {tc("lcFloor", "training-wsi")}. Prognostic: the curve on 1 − C (or 1 − tdAUC), and at least {tp("EPV_min", "training-wsi")} events observed by the horizon after censoring (censoring fraction {tp("C_censor", "training-wsi")}) for each of {tp("K_predictors", "training-wsi")} candidate parameters | No test and no interval: a planning curve with SCOPE\'s illustrative constants. Whole-slide: α_LC {ti("lc_alpha", "training-wsi")}, β_LC {ti("lc_beta", "training-wsi")}; CNN: {ti("lc_alpha", "training-cnn")}, {ti("lc_beta", "training-cnn")}. Target A {ti("Atarget", "training-wsi")}, M_cap {ti("modelCapacity", "training-wsi")}, f_aug {ti("augFactor", "training-wsi")}. Design effect {ti("DEFF", "training-wsi")} with {ti("partsPerPatient", "training-wsi")} parts per patient ({vi("DEFF")} and {vi("partsPerPatient")} in validation) | {tr("training-wsi")} (whole-slide); {tr("training-cnn")} (CNN); style not offered |')
A(f'| **Fine-tuning** (ImageNet-pretrained; pathology foundation model) | As training: the set needed to adapt a pretrained model | The same curve with a minimum of {ti("lcFloor", "fine-tuning-imagenet")} per class ({tc("lcFloor", "fine-tuning-imagenet")} for the whole range). Ordinal {tr("fine-tuning-imagenet", "ordinal")} against {tr("training-wsi", "ordinal")} for whole-slide training, where the minimum sets the count | ImageNet-pretrained: the whole-slide constants (α_LC {ti("lc_alpha", "fine-tuning-imagenet")}, β_LC {ti("lc_beta", "fine-tuning-imagenet")}) with multiplier τ {ti("pretrainMult", "fine-tuning-imagenet")}, so at the defaults it equals whole-slide training wherever the minimum does not bind. Foundation model: α_LC {ti("lc_alpha", "fine-tuning-foundation")}, β_LC {ti("lc_beta", "fine-tuning-foundation")}, τ {ti("pretrainMult", "fine-tuning-foundation")} | {tr("fine-tuning-imagenet")} (ImageNet); {tr("fine-tuning-foundation")} (foundation model); style not offered |')
A(f'| **Validation** | The cases to collect so that the performance claim is supported before first use: the evaluable requirement of the claim, then dropout ({pct(vi("dropRate"))}) and the calibration reservation ({pct(vi("pCalib"))}) | Single-label Se/Sp: one-sided score test per class, sized by exact binomial enumeration of its level and power (FDA-style); Wilson half-width on the estimate corrected for reference error (default CAP-style). Other metrics: their own test or interval. Multi-label: the same per label at α/L. Ordinal: weighted-κ test (at the defaults the minimum counts set the cohort, {one(mode="autonomous", phase="validation", timing="initial", outcome="ordinal", style="fda")}). Binned: exact limits of agreement per bin (FDA) or a t interval for the mean bias (CAP). Whole range: Fisher-z test of the correlation (the minimum count sets the default, {one(mode="autonomous", phase="validation", timing="initial", outcome="cont-correlation", style="fda")}). Prognostic: the largest of the calibration-slope, O/E, C-statistic and events requirements, plus the paired tdAUC test under FDA-style | FDA-style: one-sided α {vi("alpha")}, power {vi("power")}, margin δ {vi("delta")}. CAP-style: {pct(vi("reportedCiLevel", style="cap-imperfect"))} interval of half-width {vi("W", style="cap-imperfect")}, reference error {vi("epsSe", style="cap-imperfect")} | {g("validation", "initial", "fda")} / {g("validation", "initial", "cap-imperfect")} |')
A(f'| **Verification of a SaMD** | The cases to confirm, in the user\'s laboratory, a claim that is already established | The validation engines with the verification defaults; several class, label or bin claims share the significance level as in validation (multi-label: α/L). Binned, FDA-style: two one-sided tests of the mean bias ({one(mode="autonomous", phase="verification-samd", timing="initial", outcome="cont-segmented", style="fda")} against {one(mode="autonomous", phase="validation", timing="initial", outcome="cont-segmented", style="fda")}). Prognostic: O/E precision (half-width {pv("OERatioPrecision", "verification-samd")} against {pv("OERatioPrecision", "validation")}) and at least {pv("n_verify_min", "verification-samd")} events and {pv("n_verify_min", "verification-samd")} non-events, with no calibration-slope or C-statistic criterion ({one(mode="autonomous", phase="verification-samd", timing="initial", outcome="prognostic-time-to-event", style="fda")} patients under FDA-style, {one(mode="autonomous", phase="verification-samd", timing="initial", outcome="prognostic-time-to-event", style="cap-gold")} under CAP-style) | Power {vi("power", phase="verification-samd")}, margin δ {vi("delta", phase="verification-samd")}, calibration reservation {pct(vi("pCalib", phase="verification-samd"))}, reference error {vi("epsSe", phase="verification-samd", style="cap-imperfect")} (so the two CAP styles coincide). Minimum evaluable counts: {vi("positiveDiagnosticUnitFloor", phase="verification-samd")} positive, {vi("negativeDiagnosticUnitFloor", phase="verification-samd")} negative, {vi("diagnosticUnitsTotalCohortFloor", phase="verification-samd")} in total; a continuous output {fl("diagnosticUnitsFloor", "verification-samd", "cont-segmented")} per unit and {fl("diagnosticUnitsTotalCohortFloor", "verification-samd", "cont-segmented")} in total; an ordinal output {fl("ordinalFloor", "verification-samd", "ordinal")} per level and {fl("diagnosticUnitsTotalCohortFloor", "verification-samd", "ordinal")} in total | {g("verification-samd", "initial", "fda")} / {g("verification-samd", "initial", "cap-imperfect")} |')
A(f'| **Verification of an IVD** | As verification of a SaMD | The same engines | Minimum evaluable counts for a binary result: {vi("positiveDiagnosticUnitFloor", phase="verification-ivd")} positive, {vi("negativeDiagnosticUnitFloor", phase="verification-ivd")} negative, {vi("diagnosticUnitsTotalCohortFloor", phase="verification-ivd")} in total. A continuous output ({fl("diagnosticUnitsFloor", "verification-ivd", "cont-segmented")} per unit, {fl("diagnosticUnitsTotalCohortFloor", "verification-ivd", "cont-segmented")} in total) and an ordinal output ({fl("ordinalFloor", "verification-ivd", "ordinal")} per level, {fl("diagnosticUnitsTotalCohortFloor", "verification-ivd", "ordinal")} in total) keep the minimum counts of the SaMD row. Not offered for a prognostic output. For the default Se/Sp design no minimum binds, so the Total equals the SaMD row | {g("verification-ivd", "initial", "fda")} / {g("verification-ivd", "initial", "cap-imperfect")} |')
A(f'| **Periodic monitoring** (timing, in a validation or verification phase) | The cases of each periodic check ("Total cohort per re-validation" or "per re-verification"), sized to detect a drift of Δ_drift = {vi("driftDelta", timing="periodic")} with power {vi("power", timing="periodic")} (FDA-style) or {vi("power", timing="periodic", style="cap-imperfect")} (CAP-style) in the validation phase and {vi("power", phase="verification-samd", timing="periodic")} in a verification phase, plus the check interval | Se/Sp: exact one-sided binomial test on the misses. Other metrics: a large-sample drift check of the metric on its own scale. Ordinal: weighted-κ drift test. Binned: noncentral-t test of a shift of the mean bias. Whole range: Fisher-z at the drift threshold. Not offered for a prognostic output | Tests a decline from the validated value instead of establishing it; calibration reservation {pct(vi("pCalib", timing="periodic"))} | {g("validation", "periodic", "fda")} / {g("validation", "periodic", "cap-imperfect")} in the validation phase; {g("verification-samd", "periodic", "fda")} / {g("verification-samd", "periodic", "cap-imperfect")} in a verification phase |')
A(f'| **Continuous monitoring** (timing) | The window W of most recent cases, with a control chart calibrated to an in-control run length | By default the window is sized as the design\'s own validation (the Validate objective), so W equals the initial count; the chart (CUSUM, SPRT, EWMA or e-process) is drawn on the monitoring card | The chart method changes the chart, not W ({chart_same:,} of {len(chart_rows):,} chart variants keep the Total) | {g("validation", "continuous", "fda")} / {g("validation", "continuous", "cap-imperfect")} (validation phase); {g("verification-samd", "continuous", "fda")} / {g("verification-samd", "continuous", "cap-imperfect")} (verification) |')
A('')
A('Default Totals by output, Autonomous mode, enriched sampling, first metric, FDA-style / CAP-style with an imperfect reference / CAP-style with a gold-standard reference (from `pathway-census.csv`):')
A('')
A('| Output | Training (whole-slide / CNN) | Fine-tuning (ImageNet / foundation) | Validation | Verification SaMD | Verification IVD | Periodic check (validation phase) | Periodic check (verification) |')
A('|---|---|---|---|---|---|---|---|')
names = {'single': 'Single-label (Se/Sp)', 'multi': 'Multi-label (Se/Sp)', 'ordinal': 'Ordinal (weighted κ)', 'cont-segmented': 'Continuous, binned', 'cont-correlation': 'Continuous, whole range', 'prognostic-time-to-event': 'Prognostic'}
OUT = ['single', 'multi', 'ordinal', 'cont-segmented', 'cont-correlation', 'prognostic-time-to-event']
for o in OUT:
    pm = ['sesp', 'n/a', 'tdauc']
    trn = lambda p: one(phase=p, outcome=o, perfMetric=pm)
    tri = lambda p, t: ' / '.join(one(mode='autonomous', phase=p, timing=t, outcome=o, perfMetric=pm, style=s) for s in ['fda', 'cap-imperfect', 'cap-gold'])
    A(f'| {names[o]} | {trn("training-wsi")} / {trn("training-cnn")} | {trn("fine-tuning-imagenet")} / {trn("fine-tuning-foundation")} | {tri("validation", "initial")} | {tri("verification-samd", "initial")} | {tri("verification-ivd", "initial")} | {tri("validation", "periodic")} | {tri("verification-samd", "periodic")} |')
A('')
prog_holm = one(mode='autonomous', phase='validation', timing='initial', outcome='prognostic-time-to-event', style='fda', multTest='holm')
tr_nat = {one(phase=p, outcome='prognostic-time-to-event', perfMetric='tdauc', sampling='natural') for p in TRAIN}
tr_enr = {one(phase=p, outcome='prognostic-time-to-event', perfMetric='tdauc') for p in TRAIN}
cont_eq = all(one(mode='autonomous', phase=p, timing='continuous', outcome=o, perfMetric=['sesp', 'n/a', 'tdauc'], style=s) == one(mode='autonomous', phase=p, timing='initial', outcome=o, perfMetric=['sesp', 'n/a', 'tdauc'], style=s) for o in OUT for p in ('validation', 'verification-samd', 'verification-ivd') for s in ('fda', 'cap-imperfect', 'cap-gold'))
A('Notes. The prognostic rows are at the Bonferroni correction, the procedure the page selects when the design opens' + (f' (with the Holm procedure the FDA-style validation needs {prog_holm} patients)' if prog_holm not in ('not offered',) else '') + f'. The prognostic training counts are for enriched sampling ({", ".join(sorted(tr_enr))}); natural sampling gives {", ".join(sorted(tr_nat))}' + ('; both are the same in all four training and fine-tuning phases' if len(tr_nat) == 1 and len(tr_enr) == 1 else '') + '. ' + ('The continuous window W equals the validation or verification column in every row.' if cont_eq else 'The continuous window W is listed in `pathway-census.csv`.'))
A('')

# ---- (c) role table ---------------------------------------------------------------------------------------------------------------
A('## (c) What SCOPE plans for each AI role')
A('')
A('Validation, initial timing, enriched sampling, default inputs. Totals: FDA-style / default CAP-style (with an imperfect reference where the design offers it, otherwise with a gold-standard reference, marked g).')
A('')
A('| Output | Autonomous: the AI\'s own claim | Assistive: readers with against without AI | Hybrid: both arms, Q = 0.5 |')
A('|---|---|---|---|')


def rolecell(mode, o):
    kw = dict(mode=mode, phase='validation', timing='initial', outcome=o)
    if o in ('single', 'multi'):
        kw['perfMetric'] = 'sesp'
    if o == 'prognostic-time-to-event':
        kw['multTest'] = ['bonferroni', 'n/a']   # the procedure the page selects when the design opens
        if mode != 'autonomous':
            kw['prognosticEndpoint'] = 'delta-c'
    f = one(style='fda', **kw)
    c, which = capdef(**kw)
    return f'{f} / {c}' + (' (g)' if which.startswith('gold') else '')


nread = inp('n_readers', mode='assistive', phase='validation', timing='initial', outcome='single', perfMetric='sesp', style='fda')
nread_w = {'2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven', '8': 'eight'}.get(nread, nread)
meth = {
    ('autonomous', 'single'): 'One-sided score test per class, sized by exact binomial enumeration (FDA); Wilson half-width with the reference-error correction (CAP)',
    ('assistive', 'single'): f'Reader study, Obuchowski-Rockette F test with Hillis degrees of freedom, {nread_w} random readers, sized by the integrated power of that test; Se and Sp as one two-endpoint claim',
    ('hybrid', 'single'): 'The Autonomous design on the AI-only cases and the reader study on the routed cases; each class is recruited to the larger of its two needs, and the total is the sum over the classes',
    ('autonomous', 'multi'): 'The single-label design per label at α/L',
    ('assistive', 'multi'): 'The reader study per label, each label on all cases at α/L',
    ('hybrid', 'multi'): 'Both arms, one claim per label in each',
    ('autonomous', 'ordinal'): 'Weighted-κ test on the ln(1 − κ) scale, planned under a latent-normal table (the minimum counts bind at the defaults)',
    ('assistive', 'ordinal'): 'Reader study with weighted κ as the figure of merit',
    ('hybrid', 'ordinal'): 'The weighted-κ design and the weighted-κ reader study',
    ('autonomous', 'cont-segmented'): 'Per bin: exact limits of agreement (FDA); t interval for the mean bias (CAP)',
    ('assistive', 'cont-segmented'): 'Reader study of the readers\' mean absolute error per bin',
    ('hybrid', 'cont-segmented'): 'The binned design and the binned reader study',
    ('autonomous', 'cont-correlation'): 'Fisher-z test of the Pearson correlation (the minimum count binds at the defaults)',
    ('assistive', 'cont-correlation'): 'Test of two correlated correlations on the Fisher-z scale, random readers',
    ('hybrid', 'cont-correlation'): 'The correlation test and the paired-correlation reader study',
    ('autonomous', 'prognostic-time-to-event'): 'Calibration slope, O/E, C-statistic and events requirements; paired tdAUC test under FDA-style',
    ('assistive', 'prognostic-time-to-event'): 'Paired improvement of the aided risk (ΔC by default; ΔIDI, ΔNRI, ΔtdAUC or a management-decision McNemar study), per risk stratum',
    ('hybrid', 'prognostic-time-to-event'): 'A pooled autonomous claim and one paired claim per routed stratum (with the management-decision endpoint, one pooled McNemar claim on the routed patients)',
}
for o in OUT:
    A(f'| {names[o]} | {meth[("autonomous", o)]}. **{rolecell("autonomous", o)}** | {meth[("assistive", o)]}. **{rolecell("assistive", o)}** | {meth[("hybrid", o)]}. **{rolecell("hybrid", o)}** |')
A('')
A('Notes. Prognostic rows use the Bonferroni correction, the procedure the page selects when the design opens, where the design shows the correction card, and the ΔC endpoint. In a training or fine-tuning phase the Mode card is hidden, so the three roles are one design. Units: parts for Autonomous designs, cases read by every reader for Assistive designs, cases across both arms for Hybrid workflows, patients for prognostic designs.')
A('')

# ---- (d) properties of the defaults -----------------------------------------------------------------------------------------------


def pairs(dim, va, vb, flt=lambda r: True, src=None):
    """Pathways that differ only in `dim` (va against vb): how many pairs, how many share status and Total, how many also the formula."""
    src = prim if src is None else src
    A_ = {tuple(r[x] for x in G if x != dim): r for r in src if r[dim] == va and flt(r)}
    B_ = {tuple(r[x] for x in G if x != dim): r for r in src if r[dim] == vb and flt(r)}
    keys = set(A_) & set(B_)
    same = sum(1 for k in keys if (A_[k]['status'], A_[k]['total_raw'], A_[k]['active_formula_200']) == (B_[k]['status'], B_[k]['total_raw'], B_[k]['active_formula_200']))
    sameT = sum(1 for k in keys if (A_[k]['status'], A_[k]['total_raw']) == (B_[k]['status'], B_[k]['total_raw']))
    return len(keys), sameT, same


def differing(dim, va, vb, flt=lambda r: True, src=None):
    src = prim if src is None else src
    A_ = {tuple(r[x] for x in G if x != dim): r for r in src if r[dim] == va and flt(r)}
    B_ = {tuple(r[x] for x in G if x != dim): r for r in src if r[dim] == vb and flt(r)}
    return [(A_[k], B_[k]) for k in set(A_) & set(B_) if (A_[k]['status'], A_[k]['total_raw']) != (B_[k]['status'], B_[k]['total_raw'])]


fmt = lambda t: f'{t[1]:,} of {t[0]:,}'
addp = lambda ps: (sum(x[0] for x in ps), sum(x[1] for x in ps), sum(x[2] for x in ps))
p_ivd = pairs('phase', 'verification-samd', 'verification-ivd')
p_ivd_init = pairs('phase', 'verification-samd', 'verification-ivd', lambda r: r['timing'] == 'initial' and r['mode'] == 'autonomous')
d_ivd = differing('phase', 'verification-samd', 'verification-ivd')
d_ivd_desc = collections.Counter((a['mode'], a['outcome'], a['perfMetric']) for a, b in d_ivd)
p_img = pairs('phase', 'training-wsi', 'fine-tuning-imagenet')
p_capv = pairs('style', 'cap-imperfect', 'cap-gold', lambda r: r['phase'].startswith('verification'))
p_capc = pairs('style', 'cap-imperfect', 'cap-gold', lambda r: r['outcome'] in ('cont-segmented', 'cont-correlation'))


def pairs_timing_continuous(flt=lambda r: True):
    A_ = {tuple(r[x] for x in G if x not in ('timing', 'continuousMethod')): r for r in prim if r['timing'] == 'initial' and flt(r)}
    B_ = {tuple(r[x] for x in G if x not in ('timing', 'continuousMethod')): r for r in prim if r['timing'] == 'continuous' and flt(r)}
    keys = set(A_) & set(B_)
    return len(keys), sum(1 for k in keys if (A_[k]['status'], A_[k]['total_raw']) == (B_[k]['status'], B_[k]['total_raw'])), 0


p_cont = pairs_timing_continuous()
p_aper = pairs('timing', 'initial', 'periodic', lambda r: r['mode'] == 'assistive')
p_asamp = pairs('sampling', 'enriched', 'natural', lambda r: r['mode'] == 'assistive' and r['outcome'] in ('single', 'multi'))
p_amet = addp([pairs('perfMetric', 'sesp', m, lambda r: r['mode'] == 'assistive') for m in ('ba', 'mcc', 'f1', 'auroc')])
p_afc = pairs('style', 'fda', 'cap-gold', lambda r: r['mode'] == 'assistive' and r['phase'].startswith('verification') and r['outcome'] != 'prognostic-time-to-event')
p_holm = pairs('multTest', 'bonferroni', 'holm', lambda r: r['style'] != 'fda' and r['outcome'] in ('multi', 'cont-segmented') and r['timing'] == 'initial', src=rows)
# the correction card where the design has one claim at the default inputs: all four procedures give one Total
mt_groups = collections.defaultdict(dict)
for r in rows:
    if r['multTest'] != 'n/a' and r['continuousMethod'] in ('n/a', 'cusum'):
        mt_groups[tuple(r[x] for x in G if x != 'multTest')][r['multTest']] = r
mt_full = {k: v for k, v in mt_groups.items() if len(v) == 4}
mt_inert = {k: v for k, v in mt_full.items() if len({(x['status'], x['total_raw']) for x in v.values()}) == 1}
mt_inert_by = collections.Counter((k[1], k[5]) for k in mt_inert)   # (mode, outcome): the key drops multTest, the last group, so the other indices are those of G
mt_all_by = collections.Counter((k[1], k[5]) for k in mt_full)

A('## (d) Properties of the defaults and of the page that the paper should state')
A('')
A('Counts are pairs of primary pathways that differ in one radio only, unless stated.')
A('')
A('1. **Designs that coincide at the default inputs.**')
num = lambda r: float(r['total_raw'])
rng = lambda xs: f'{min(xs):,}' if min(xs) == max(xs) else f'{min(xs):,} to {max(xs):,}'
MET = {'sesp': 'Se/Sp', 'ba': 'balanced accuracy', 'mcc': 'MCC', 'f1': 'F1', 'auroc': 'AUROC', 'auprc': 'AUPRC', 'n/a': 'no metric'}
ONAME = {'single': 'single-label', 'multi': 'multi-label', 'ordinal': 'ordinal', 'cont-segmented': 'continuous binned', 'cont-correlation': 'continuous whole range', 'prognostic-time-to-event': 'prognostic'}
d_ivd_modes = sorted({a['mode'].capitalize() + ' ' + ONAME[a['outcome']] for a, b in d_ivd})
d_ivd_met = collections.Counter(MET[a['perfMetric']] for a, b in d_ivd)
A(f'   - Verification of a SaMD and of an IVD: {fmt(p_ivd)} pairs give the same Total ({fmt(p_ivd_init)} for Autonomous designs at initial timing). The IVD minimum counts for a binary result exceed the SaMD ones, but neither binds where the statistical requirement is larger. The {p_ivd[0] - p_ivd[1]} pairs that differ are ' + ' and '.join(d_ivd_modes) + ' designs with the metrics ' + ', '.join(f'{k} ({v})' for k, v in sorted(d_ivd_met.items(), key=lambda x: (-x[1], x[0]))) + (f': the IVD Total is {rng([math.ceil(num(b)) for a, b in d_ivd])} where the SaMD Total is {rng([math.ceil(num(a)) for a, b in d_ivd])}' if d_ivd else '') + '.')
A(f'   - Whole-slide training and ImageNet fine-tuning: {fmt(p_img)} pairs equal; they differ only where the per-class minimum sets the count.')
A(f'   - CAP-style with an imperfect and with a gold-standard reference: {fmt(p_capv)} verification pairs equal (the reference error defaults to 0 in verification) and {fmt(p_capc)} pairs for continuous outputs (their reference inputs default to an error-free reference).')
A(f'   - Continuous against initial timing: {fmt(p_cont)} pairs equal (the Validate objective sizes the window as the validation). The chart method never moves the Total: {chart_same:,} of {len(chart_rows):,} chart variants equal their CUSUM row.')
A(f'   - Assistive designs: the metric radio leaves the Total unchanged in {fmt(p_amet)} pairs; enriched and natural sampling agree in {fmt(p_asamp)} pairs (equal class shares); periodic and initial timing agree in {fmt(p_aper)} pairs (the drift margin of a reader check defaults to the planned advantage); FDA-style and CAP-style agree in {fmt(p_afc)} verification pairs.')
A(f'   - Holm against Bonferroni in CAP-style interval designs with two labels or two bins at initial timing: {fmt(p_holm)} pairs equal (the Holm-compatible intervals are the Bonferroni intervals).')
cn = jl('correction-note-index.json') or []
_mo = ['autonomous', 'assistive', 'hybrid']
shown_for = '; '.join(f'{m.capitalize()} {ONAME[o]} ({v} of the {sum(1 for r in prim if r["mode"] == m and r["outcome"] == o)} primary pathways)' for (m, o), v in sorted(collections.Counter((r['mode'], r['outcome']) for r in prim if r['multTest'] != 'n/a').items(), key=lambda x: (_mo.index(x[0][0]), OUT.index(x[0][1]))))
txt = (f'2. **The correction card follows the Study design, not the number of claims.** It is shown for ' + shown_for + f'. Of the {len(mt_full):,} designs that show it and were walked under all four procedures (chart method at CUSUM), {len(mt_inert):,} give one Total under all four at the default inputs: ' + '; '.join(f'{k[0].capitalize()} {ONAME[k[1]]} {v} of {mt_all_by[k]}' for k, v in sorted(mt_inert_by.items())) + '.')
if cn:
    one_claim = [c for c in cn if c.get('noteShown')]
    txt += (f' A single-label design with two classes makes one claim, and the page says so under the card: "{one_claim[0]["noteText"]}" (`raw/correction-note-index.json`: the note is shown in {len(one_claim)} of {len(cn)} designs read, and the four procedures give one Total in exactly those {sum(1 for c in cn if c.get("distinctTotals") == 1)}).' if one_claim else '')
A(txt)
A('3. **An output option can be disabled by a card below it.** While the metric is AUROC or AUPRC, the Ordinal, Continuous (binned) and Continuous options of the Output type card are disabled (the page shows a note); the user changes the metric first.')
dt_mt = collections.Counter(t['signature'].split('|')[9] for t in texts.values() if t['signature'].split('|')[9] != 'n/a')
dt_mt_prog = collections.Counter(t['signature'].split('|')[9] for t in texts.values() if t['signature'].split('|')[9] != 'n/a' and t['signature'].split('|')[5] == 'prognostic-time-to-event')
if dt_mt:
    A(f'4. **Every design opens on the first correction, Bonferroni.** Of the {sum(dt_mt.values())} designs read by `design_texts.js` (reached without a click on the correction) that show the correction card, ' + ('all hold Bonferroni' if set(dt_mt) == {'bonferroni'} else 'the page holds ' + ', '.join(f'{k} in {v}' for k, v in dt_mt.most_common())) + f' ({sum(dt_mt_prog.values())} of them prognostic). The primary pathways of the census are therefore the designs as the page opens them; the other procedures are leaf combinations.')
A('')

_exd = [h for h in hid_exp_counted if not h['compared'].get('total')]
if _exd:
    _rrd = (st.get('re_read') or {}).get('different', [])
    A(f'5. **A hidden correction changes the Total of the Hybrid management-decision design** (exploratory). The management-decision endpoint hides the correction card and its workflow uses Bonferroni, but in the Hybrid design under FDA-style validation the Total follows a correction selected earlier for another endpoint and then hidden: ' + '; '.join(f'{(h.get("A") or {}).get("card")} after a Holm selection against {(h.get("B") or {}).get("card")} without it' + (' (natural sampling)' if 'natural' in h['case'] else ' (enriched sampling)') for h in _exd) + f'. The CAP-style Hybrid design and the Assistive design are unchanged by the hidden Holm at the default inputs ({len(hid_exp_counted) - len(_exd)} of {len(hid_exp_counted)} cases). The walk met the same state in the second pass ({len(_rrd)} of its pathways, re-read with the correction at Bonferroni, `census-stats.json`); the census holds the Bonferroni values, which are the totals of the design as it opens.')
    A('')
# ---- text that follows a hidden radio, pathways without a Total, engines, criteria ------------------------------------------------
L2 = []
B = L2.append
if hid and len(hid_same) < len(hid_counted):
    def snip(d, side):
        """About 110 characters of one side around the first difference, cut at word boundaries."""
        t = d[side]
        k = min(40, d['at'])            # the stored window starts up to 40 characters before the difference
        a = t.rfind(' ', 0, max(0, k - 25)) + 1
        b = t.find(' ', min(len(t), k + 85))
        return ('…' if a > 0 or d['at'] > 40 else '') + t[a:(b if b > 0 else len(t))].strip() + '…'
    B(f'{6 if _exd else 5}. **Text that follows a hidden radio.** In {len(hid_counted) - len(hid_same)} of the {len(hid_counted)} hidden-radio cases a text differs from that of the same design reached directly; status, Total, card and sticky Total are identical in ' + ('every one of them' if len(hid_total_same) == len(hid_counted) else f'{len(hid_total_same) - len(hid_same)} of them') + ':')
    for h in hid_counted:
        if not h.get('same'):
            parts = []
            for key, name in (('formulaFirstDifference', 'Active formula'), ('methodsFirstDifference', 'methods paragraph')):
                d = h.get(key)
                if d:
                    parts.append(f'the {name} reads "{snip(d, "A")}" after the detour and "{snip(d, "B")}" without it')
            other = [k for k, v in h['compared'].items() if not v and k not in ('formula', 'methods')]
            if other:
                parts.append('also differs in: ' + ', '.join(other))
            B(f'   - {h["case"]} (the hidden {h["hiddenGroup"]} group holds `{h["valueHeldWhileHidden_afterDetour"]}`; reached directly it holds `{h["valueHeldWhileHidden_direct"]}`): ' + '; '.join(parts) + '.')
    B('')
B('## Pathways without a Total')
B('')
if not nonok_all:
    B('None: every walked pathway returned a finite Total with status `ok`.')
else:
    B(f'{len(nonok_all):,} of the {n_all:,} walked pathways ({n_nonok_p} primary) have a status other than `ok` at the default inputs (`non-ok-pathways.csv`):')
    B('')
    B('| Status | Stated reason | Mode | Output | Endpoint | Phases | Styles | Timings | Primary pathways | With chart and correction |')
    B('|---|---|---|---|---|---|---|---|---|---|')
    kk = collections.defaultdict(list)
    for r in nonok_all:
        kk[(r['status'], r.get('status_reasons', ''), r['mode'], r['outcome'], r['prognosticEndpoint'])].append(r)
    for k, rs in sorted(kk.items(), key=lambda x: -len(x[1])):
        B(f'| {k[0]} | `{k[1]}` | {k[2]} | {k[3]} | {k[4]} | {", ".join(sorted({r["phase"] for r in rs}))} | {", ".join(sorted({r["style"] for r in rs}))} | {", ".join(sorted({r["timing"] for r in rs}))} | {sum(1 for r in rs if r["walk_kind"] == "primary")} | {len(rs)} |')
    B('')
    ex = nonok_p[0] if nonok_p else nonok_all[0]
    B(f'The Results card shows "{ex["total_card"]}" under the label "{ex["total_label"]}", and the Active formula opens: "{(ex["active_formula_200"] or "")[:160]}".')
B('')
B('## Engines')
B('')
sec = collections.Counter()
for r in prim:
    for e in r['engines_table_s1'].split('; ')[1:]:
        sec[e] += 1
B('- Every pathway has one primary engine, the one that sets the cohort of the design named by the radios (`engine_primary`); the engines that act beside it are listed in `engines_table_s1`. Primary pathways in which an engine acts beside the primary one (`pathway-counts.csv`): ' + '; '.join(f'{k} {v:,}' for k, v in sorted(sec.items(), key=lambda x: -x[1])) + '.')
mods = collections.Counter()
for r in prim:
    for e in [m for m in r['modifiers'].split('; ') if m]:
        mods[e] += 1
B('- Engines that act on top of a design: ' + '; '.join(f'{k} {v:,}' for k, v in sorted(mods.items(), key=lambda x: -x[1])) + ' primary pathways. The planning-interval and budget engines apply to every pathway.')
B('- Engines that no Study design radio selects (they are reached through section 02 inputs, so the census does not visit them): units inside a part and the exact clustered check; fixed readers, fixed cases, reader-nested and case-nested designs, and the Hillis approximation to the power of the reader test; calibration and R² with its drift tests, and the reader claim on the mean signed error; multi-rater agreement; the opt-in development criteria; net-benefit precision. The periodic and continuous objectives (Detect, Re-estimate, Re-establish; Validate, Re-test) are also section 02 radios.')
B('')
B('## Criteria of the protocol')
B('')
B('| Measure | Criterion | Measured | Result |')
B('|---|---|---|---|')
for c in crit:
    B('| ' + ' | '.join(c) + ' |')
B('')
B('## Files')
B('')
B(f'`pathway-census.csv` ({n_all:,} rows), `pathway-counts.csv`, `study-design-radios.csv`, `non-ok-pathways.csv`, `leaf-product.csv`, `build-comparison.csv`, `engine-check.csv`, `consistency-check.json`, `consistency-failures.csv`, `census-stats.json`, `protocol.md`, `README.md`, the scripts, and `raw/` (walk files, checks on fresh pages, design texts, logs).')
open(os.path.join(HERE, 'summary.md'), 'w', encoding='utf-8').write('\n'.join(L + L2) + '\n')
print('written summary.md', len(L) + len(L2), 'lines; criteria missed:', [c[0] for c in crit if c[3] != 'met'])
