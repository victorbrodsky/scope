#!/usr/bin/env python3
"""Build the census tables from the raw walk files.

Inputs  : raw/walk-minified.jsonl and raw/walk-minified-leaf.jsonl (the walk on index.html), raw/radios-default.json (dump_radios.js),
          raw/walk-minified-refresh.jsonl and raw/walk-readable-refresh.jsonl (optional: pathways re-read later, refresh_rows.sh),
          raw/walk-readable-sample.jsonl and raw/walk-readable-sample-nonok-rest.jsonl (optional: the build comparison)
Outputs : pathway-census.csv, study-design-radios.csv, pathway-counts.csv, non-ok-pathways.csv, engine-check.csv,
          leaf-product.csv, build-comparison.csv (when the readable-build sample exists), census-stats.json
Run     : python3 build_tables.py
"""
import csv, json, os, re, collections, itertools, sys

HERE = os.path.dirname(os.path.abspath(__file__))
GROUPS = ['phase', 'mode', 'timing', 'continuousMethod', 'style', 'outcome', 'sampling', 'perfMetric', 'prognosticEndpoint', 'multTest']
TRAIN = {'training-wsi', 'training-cnn', 'fine-tuning-imagenet', 'fine-tuning-foundation'}


def load(path):
    """Read a raw walk file (one JSON record per line); the committed copies are gzip-compressed (<name>.gz)."""
    import gzip
    rows = []
    if os.path.exists(path):
        opener = lambda: open(path, encoding='utf-8')
    elif os.path.exists(path + '.gz'):
        opener = lambda: gzip.open(path + '.gz', 'rt', encoding='utf-8')
    else:
        return rows
    with opener() as f:
        for line in f:
            line = line.strip()
            if line:
                try:
                    rows.append(json.loads(line))
                except Exception:
                    pass
    return rows


def phase_group(ph):
    return {'training-wsi': 'training (from scratch)', 'training-cnn': 'training (from scratch)', 'fine-tuning-imagenet': 'fine-tuning', 'fine-tuning-foundation': 'fine-tuning',
            'validation': 'validation', 'verification-samd': 'verification SaMD', 'verification-ivd': 'verification IVD'}[ph]


# ---- engine assignment (rules stated in README.md) -------------------------------------------------------------------------------
def auto_engines(r, ids, formula):
    """Engines of the Autonomous design (also the AI-only arm of a Hybrid workflow)."""
    o, ph, st, pm, tm = r['outcome'], r['phase'], r['style'], r['perfMetric'], r['timing']
    drift = ids.get('driftSized') == 'true'
    E = []
    if ph in TRAIN:
        E.append('Learning curve')
        if o == 'prognostic-time-to-event':
            E.append('Events per parameter in prognostic training')
        return E
    if o in ('single', 'multi'):
        if pm == 'sesp':
            if drift:
                E.append('Exact one-sided binomial design')            # the drift test of a periodic check
            elif st == 'fda':
                E.append('Exact one-sided binomial design')
            else:
                E.append('Wilson half-width')
        elif pm == 'auprc':
            E.append('AUPRC test and interval')
        else:
            E.append('Balanced accuracy, AUROC, MCC, F1 tests' if st == 'fda' else 'Balanced accuracy and metric intervals')   # a CAP-style drift check is sized on the interval (half-width from the drift)
        if ids.get('refModel') not in (None, 'none', 'null'):
            E.append('Imperfect-reference correction')
    elif o == 'ordinal':
        E.append('Ordinal weighted κ')
        if st == 'cap-imperfect':
            E.append('Grade-error correction of a graded output')
    elif o == 'cont-segmented':
        if drift:
            E.append('Mean precision and drift (t)')
        elif st == 'fda':
            E.append('Binned agreement (limits of agreement, TOST)')
        else:
            E.append('Mean precision and drift (t)')
    elif o == 'cont-correlation':
        E.append('Correlation (Fisher-z)')
    elif o == 'prognostic-time-to-event':
        if ph == 'validation':
            E += ['Calibration slope at the horizon', 'O/E ratio', 'C-statistic precision']
            if st == 'fda':
                E.append('Paired tdAUC test')
        else:
            E += ['O/E ratio', 'Verification minimum for a prognostic model']
    return E


def reader_engines(r, ids, formula):
    o, ph = r['outcome'], r['phase']
    if ph in TRAIN:
        return []
    if o in ('single', 'multi', 'ordinal'):
        return [READER_ENGINE]
    if o == 'cont-segmented':
        return ['Binned reader study (mean absolute error)']
    if o == 'cont-correlation':
        return ['Correlation (Fisher-z)']
    ep = r['prognosticEndpoint']
    if ep == 'mgmt-decision':
        return ['Management-decision reader study']
    return ['Uno C and risk-reclassification endpoints']


def engines(r, ids, formula):
    m = r['mode']
    if m == 'autonomous':
        E = auto_engines(r, ids, formula)
    elif m == 'assistive':
        E = reader_engines(r, ids, formula) or auto_engines(r, ids, formula)
    else:
        E = auto_engines(r, ids, formula)
        for e in reader_engines(r, ids, formula):
            if e not in E:
                E.append(e)
    primary = E[0] if E else 'unassigned'
    mods = []
    if r['multTest'] != 'n/a':
        mods.append('Multiplicity (each claim\'s own power)')
    if r['timing'] in ('periodic', 'continuous') and r['phase'] not in TRAIN:
        mods.append('Monitoring charts' if r['timing'] == 'continuous' else 'Periodic check and cadence')
    return primary, E, mods


# Primary reference of each engine, as printed in the engine table of the supplement.
# The census leaves the section-02 radios at their defaults, so every reader study on the Obuchowski-Rockette model is sized by the
# integrated power of the planned test (radio Power of the planned reader test = exact; the methods paragraphs in raw/design-texts-index.json say so).
READER_ENGINE = 'Reader study, integrated power of the planned analysis'
ENGINE_REF = {
    'Wilson half-width': 'Wilson 1927; Newcombe 1998',
    'Exact one-sided binomial design': 'Clopper & Pearson 1934',
    'Imperfect-reference correction': 'Gart & Buck 1966; Staquet 1981; Zou & Donner 2008',
    'Balanced accuracy, AUROC, MCC, F1 tests': 'Farrington & Manning 1990; Obuchowski 1998',
    'Balanced accuracy and metric intervals': 'Price & Bonett 2004',
    'AUPRC test and interval': 'Boyd 2013',
    'Reader study, integrated power of the planned analysis': 'Obuchowski & Rockette 1995; Hillis 2007 (the test); Golub & Welsch 1969 (quadrature)',
    'Binned agreement (limits of agreement, TOST)': 'Carkeet 2015; Shieh 2018; Schuirmann 1987',
    'Binned reader study (mean absolute error)': 'Obuchowski & Rockette 1995; folded-normal moments',
    'Mean precision and drift (t)': 't-based methods (SCOPE reference list)',
    'Correlation (Fisher-z)': 'Fisher 1921; Meng, Rosenthal & Rubin 1992',
    'Ordinal weighted κ': 'Cohen 1968; Olsson 1979',
    'O/E ratio': 'Riley 2021 eq 5',
    'Calibration slope at the horizon': 'Riley 2022; Hsieh & Lavori 2000',
    'C-statistic precision': 'Riley 2021 eq 11; Newcombe 2006',
    'Paired tdAUC test': 'Hanley & McNeil 1983',
    'Uno C and risk-reclassification endpoints': 'Uno 2011; Pencina 2008',
    'Learning curve': 'Figueroa 2012 (illustrative constants are SCOPE planning choices)',
    'Management-decision reader study': 'McNemar 1947',
}


def fam(formula):
    """A coarse family key of the Active formula: its first 46 characters without digits."""
    s = re.sub(r'[0-9.,]+', '#', formula or '')
    return s[:46]


def main():
    raw = load(os.path.join(HERE, 'raw', 'walk-minified.jsonl'))
    raw2 = load(os.path.join(HERE, 'raw', 'walk-minified-leaf.jsonl'))   # second pass: the leaf combinations the first pass left out
    for r in raw2:
        if r.get('type') == 'pathway':
            r['kind'] = 'leaf'
    raw = raw + [r for r in raw2 if r.get('type') in ('pathway', 'unreachable', 'target-mismatch')]
    pw, seen = [], set()
    for r in raw:
        if r.get('type') == 'pathway' and r['sig'] not in seen:
            seen.add(r['sig'])
            pw.append(r)
    # rows re-read later (refresh_rows.sh) replace the rows with the same signature; the row keeps its place in the walk (primary or leaf)
    fresh = {r['sig']: r for r in load(os.path.join(HERE, 'raw', 'walk-minified-refresh.jsonl')) if r.get('type') == 'pathway'}
    n_refreshed = 0
    reread = dict(compared=0, identical=0, different=[], hidden_not_default_after=0)
    for i, r in enumerate(pw):
        f = fresh.get(r['sig'])
        if f:
            reread['compared'] += 1
            a, b2 = r['snap'], f['snap']
            if (a.get('nTotal'), a.get('status'), a.get('card')) == (b2.get('nTotal'), b2.get('status'), b2.get('card')):
                reread['identical'] += 1
            else:
                reread['different'].append(dict(signature=r['sig'], first_read=a.get('card'), re_read=b2.get('card'), first_hidden=r.get('hiddenValues'), re_read_hidden=f.get('hiddenValues')))
            hv = f.get('hiddenValues') or {}
            if hv.get('continuousMethod') not in (None, 'cusum') or hv.get('multTest') not in (None, 'bonferroni'):
                reread['hidden_not_default_after'] += 1
            f = dict(f, kind=r.get('kind', 'primary'), group=r.get('group'))
            f.pop('recheck', None)
            pw[i] = f
            n_refreshed += 1
    rr_all = load(os.path.join(HERE, 'raw', 'walk-minified-refresh.jsonl'))
    reread['unreachable_or_on_another_state'] = sum(1 for r in rr_all if r.get('type') in ('unreachable', 'target-mismatch', 'group-error'))
    # rows read again on the frozen build of a later registration round (refresh_round.py, under a dated deviation of protocol.md;
    # raw/rounds.json lists the rounds in order) replace the rows with the same signature, after the re-reads above; each re-read is
    # compared with the row it replaces, and the row records the round it was read on (column read_round)
    rounds_stats, round_raw = [], []
    for rid in (json.load(open(os.path.join(HERE, 'raw', 'rounds.json'))) if os.path.exists(os.path.join(HERE, 'raw', 'rounds.json')) else []):
        recs = load(os.path.join(HERE, 'raw', 'walk-minified-%s.jsonl' % rid)) + load(os.path.join(HERE, 'raw', 'walk-minified-%s-widened.jsonl' % rid))
        round_raw += recs
        layer = {r['sig']: r for r in recs if r.get('type') == 'pathway'}
        rs = dict(round=rid, re_read=0, identical=0, changed_rows=0, changed_fields=collections.Counter(), changed=[],
                  unreachable_or_on_another_state=sum(1 for r in recs if r.get('type') in ('unreachable', 'target-mismatch', 'group-error')))
        for i, r in enumerate(pw):
            f = layer.get(r['sig'])
            if not f:
                continue
            rs['re_read'] += 1
            a, b2 = r['snap'], f['snap']
            d = [k for k in ('nTotal', 'status', 'card', 'label', 'unit', 'formula', 'methods', 'ids') if json.dumps(a.get(k), sort_keys=True) != json.dumps(b2.get(k), sort_keys=True)]
            if d:
                rs['changed_rows'] += 1
                rs['changed_fields'].update(d)
                rs['changed'].append(dict(signature=r['sig'], fields=d, total_before=a.get('nTotal'), total_after=b2.get('nTotal'), card_before=a.get('card'), card_after=b2.get('card')))
            else:
                rs['identical'] += 1
            f = dict(f, kind=r.get('kind', 'primary'), group=r.get('group'), round=rid)
            f.pop('recheck', None)
            pw[i] = f
        rs['changed_fields'] = dict(rs['changed_fields'])
        rounds_stats.append(rs)
    unreach = [r for r in raw if r.get('type') == 'unreachable']
    gdone = {r['group']: r for r in raw if r.get('type') == 'group-done'}
    gerr = [r for r in raw if r.get('type') == 'group-error']
    gstart = {r['group']: r for r in raw if r.get('type') == 'group-start'}
    print('pathways', len(pw), 'groups done', len(gdone), 'group errors', len(gerr), 'unreachable targets', len(unreach))

    order = {g: {v: i for i, v in enumerate(vals)} for g, vals in {
        'phase': ['training-wsi', 'training-cnn', 'fine-tuning-imagenet', 'fine-tuning-foundation', 'validation', 'verification-samd', 'verification-ivd'],
        'mode': ['autonomous', 'assistive', 'hybrid'], 'timing': ['initial', 'periodic', 'continuous'],
        'outcome': ['single', 'multi', 'ordinal', 'cont-segmented', 'cont-correlation', 'prognostic-time-to-event'],
        'style': ['fda', 'cap-imperfect', 'cap-gold'], 'sampling': ['enriched', 'natural'],
        'perfMetric': ['sesp', 'ba', 'mcc', 'f1', 'auroc', 'auprc', 'tdauc', 'c-index'],
        'prognosticEndpoint': ['delta-c', 'delta-idi', 'delta-nri', 'delta-tdauc', 'mgmt-decision'],
        'continuousMethod': ['cusum', 'sprt', 'ewma', 'eprocess'], 'multTest': ['bonferroni', 'bh-fdr', 'holm', 'by-fdr']}.items()}
    key = lambda r: tuple(order[g].get(r['radios'][g], -1) for g in ['mode', 'outcome', 'phase', 'timing', 'style', 'sampling', 'perfMetric', 'prognosticEndpoint', 'continuousMethod', 'multTest'])
    pw.sort(key=key)

    # ---- pathway-census.csv --------------------------------------------------------------------------------------------------
    out = []
    for i, r in enumerate(pw, 1):
        s, rad = r['snap'], r['radios']
        ids = s.get('ids') or {}
        primary, E, mods = engines(rad, ids, s.get('formula'))
        nt = s.get('nTotal')
        out.append(dict(
            id=i, **{g: rad[g] for g in GROUPS}, phase_group=phase_group(rad['phase']),
            status=s.get('status'), status_reasons='; '.join(s.get('reasons') or []), invalid_configs='; '.join(s.get('invalid') or []),
            total_raw=('' if nt is None else (repr(nt) if isinstance(nt, float) else nt)), total_card=s.get('card'), total_label=s.get('label'), total_unit=s.get('unit'),
            engine_primary=primary, primary_reference=ENGINE_REF.get(primary, ''), engines_table_s1='; '.join(E), modifiers='; '.join(mods),
            identifiers='; '.join(f'{k}={str(v)[:90]}' for k, v in ids.items() if v not in (None, 'null', '', 'false') and k not in ('perfMetric', 'aggMethod', 'trainingTarget', 'multMethod')),
            active_formula_200=s.get('formula'), methods_200=s.get('methods'),
            walk_kind=r.get('kind', 'primary'), recheck=('' if r.get('recheck') is None else ('same' if r.get('recheck') == 'same' else 'differs')),
            leaf_options_continuousMethod=(r.get('enabled') or {}).get('continuousMethod', ''), leaf_options_multTest=(r.get('enabled') or {}).get('multTest', ''),
            signature=r['sig'], **({'read_round': r.get('round', 'final')} if rounds_stats else {})))
    # a column of notes that is empty in every row is left out (status_reasons, invalid_configs, recheck when every result is "ok")
    cols = [c for c in out[0].keys() if c not in ('status_reasons', 'invalid_configs', 'recheck') or any(o[c] for o in out)] if out else []
    with open(os.path.join(HERE, 'pathway-census.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction='ignore')
        w.writeheader()
        w.writerows(out)

    # ---- counts ----------------------------------------------------------------------------------------------------------------
    prim = [o for o in out if o['walk_kind'] == 'primary']
    leafw = [o for o in out if o['walk_kind'] == 'leaf']
    # exact count of the full product: every primary pathway times the enabled options of the leaf groups it shows
    full = 0
    leafrows = []
    for o in prim:
        ncm = len([x for x in o['leaf_options_continuousMethod'].split(',') if x]) or 1
        nmt = len([x for x in o['leaf_options_multTest'].split(',') if x]) or 1
        full += ncm * nmt
        leafrows.append((o, ncm, nmt))
    cnt = collections.Counter()
    cntfull = collections.Counter()
    for o, ncm, nmt in leafrows:
        k = (o['mode'], o['phase_group'], o['timing'], o['outcome'])
        cnt[k] += 1
        cntfull[k] += ncm * nmt
    with open(os.path.join(HERE, 'pathway-counts.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(['table', 'mode', 'phase_group', 'timing', 'outcome', 'engine', 'pathways_primary_walked', 'pathways_full_product'])
        for k in sorted(cnt):
            w.writerow(['by design', *k, '', cnt[k], cntfull[k]])
        ce, cef = collections.Counter(), collections.Counter()
        for o, ncm, nmt in leafrows:
            ce[o['engine_primary']] += 1
            cef[o['engine_primary']] += ncm * nmt
        for k in sorted(ce, key=lambda x: -ce[x]):
            w.writerow(['by primary engine', '', '', '', '', k, ce[k], cef[k]])
        ca, caf = collections.Counter(), collections.Counter()
        for o, ncm, nmt in leafrows:
            for e in o['engines_table_s1'].split('; ') + [m for m in o['modifiers'].split('; ') if m]:
                ca[e] += 1
                caf[e] += ncm * nmt
        for k in sorted(ca, key=lambda x: -ca[x]):
            w.writerow(['by engine (any role)', '', '', '', '', k, ca[k], caf[k]])
        for dim in ['mode', 'phase_group', 'phase', 'timing', 'outcome', 'style', 'sampling', 'status']:
            c1, c2 = collections.Counter(), collections.Counter()
            for o, ncm, nmt in leafrows:
                c1[o[dim]] += 1
                c2[o[dim]] += ncm * nmt
            for k in sorted(c1, key=lambda x: -c1[x]):
                w.writerow(['by ' + dim, k if dim == 'mode' else '', k if dim == 'phase_group' else '', k if dim == 'timing' else '', k if dim == 'outcome' else '', (k if dim not in ('mode', 'phase_group', 'timing', 'outcome') else ''), c1[k], c2[k]])

    # ---- leaf-product.csv: the walked leaf combinations against their primary pathway ------------------------------------------
    bysig = {o['signature']: o for o in out}
    with open(os.path.join(HERE, 'leaf-product.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(['primary_signature', 'continuousMethod', 'multTest', 'status', 'total_raw', 'primary_total_raw', 'same_total_as_primary', 'same_total_as_row_with_this_multTest_and_cusum'])
        for o in leafw:
            v = o['signature'].split('|')
            p = v[:]
            if p[3] != 'n/a':
                p[3] = 'cusum'
            if p[9] != 'n/a':
                p[9] = 'bonferroni'
            po = bysig.get('|'.join(p))
            q = v[:]
            if q[3] != 'n/a':
                q[3] = 'cusum'
            qo = bysig.get('|'.join(q))
            w.writerow(['|'.join(p), o['continuousMethod'], o['multTest'], o['status'], o['total_raw'], po['total_raw'] if po else '', (po and po['total_raw'] == o['total_raw']), (qo and qo['total_raw'] == o['total_raw'])])

    # ---- non-ok ------------------------------------------------------------------------------------------------------------------
    with open(os.path.join(HERE, 'non-ok-pathways.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=['id', *GROUPS, 'status', 'status_reasons', 'invalid_configs', 'total_card', 'total_label', 'active_formula_200', 'methods_200'])
        w.writeheader()
        for o in out:
            if o['status'] != 'ok':
                w.writerow({k: o[k] for k in w.fieldnames})

    # ---- engine-check.csv --------------------------------------------------------------------------------------------------------
    ec = collections.Counter((o['engine_primary'], o['mode'], fam(o['active_formula_200'])) for o in out)
    with open(os.path.join(HERE, 'engine-check.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(['engine_primary', 'mode', 'active_formula_family (first 46 characters, digits removed)', 'pathways'])
        for k in sorted(ec):
            w.writerow([*k, ec[k]])

    # ---- study-design-radios.csv -------------------------------------------------------------------------------------------------
    labels = {}
    dj = os.path.join(HERE, 'raw', 'radios-default.json')
    if os.path.exists(dj):
        d = json.load(open(dj, encoding='utf-8'))
        for g in d['groups']:
            for op in g['options']:
                labels[(g['name'], op['value'])] = (op['label'] + ((' (' + op['description'] + ')') if op.get('description') else ''), op['checked'], g.get('section'))
    TRAINING = 'card hidden in the four training and fine-tuning phases'
    RULE = {  # one-line reading of the measured availability (the where_offered column holds the mechanical version)
        ('phase', 'verification-ivd'): 'disabled for a prognostic output; offered otherwise',
        ('mode', '*'): TRAINING + '; offered otherwise',
        ('timing', 'initial'): TRAINING + '; offered otherwise',
        ('timing', 'continuous'): TRAINING + '; offered otherwise',
        ('timing', 'periodic'): TRAINING + '; disabled for a prognostic output; offered otherwise',
        ('continuousMethod', '*'): 'card shown only under continuous timing; all four charts offered there',
        ('style', 'fda'): TRAINING + '; offered otherwise',
        ('style', 'cap-gold'): TRAINING + '; offered otherwise',
        ('style', 'cap-imperfect'): TRAINING + '; offered for Autonomous single-label and multi-label designs (every metric except AUPRC), Autonomous ordinal and continuous designs, and Assistive or Hybrid single-label Se/Sp designs; disabled elsewhere (prognostic output, AUPRC, other reader designs), where a selection moves to the gold-standard variant',
        ('outcome', 'ordinal'): 'disabled while the metric is AUROC or AUPRC (the page shows a note); offered otherwise',
        ('outcome', 'cont-segmented'): 'disabled while the metric is AUROC or AUPRC (the page shows a note); offered otherwise',
        ('outcome', 'cont-correlation'): 'disabled while the metric is AUROC or AUPRC (the page shows a note); offered otherwise',
        ('sampling', '*'): 'card hidden for the continuous (whole range) output; offered otherwise',
        ('perfMetric', 'sesp'): 'offered for single-label and multi-label outputs in validation and verification; hidden for ordinal and continuous outputs and in classification training; disabled for a prognostic output',
        ('perfMetric', 'ba'): 'as Se/Sp', ('perfMetric', 'mcc'): 'as Se/Sp', ('perfMetric', 'f1'): 'as Se/Sp', ('perfMetric', 'auroc'): 'as Se/Sp',
        ('perfMetric', 'auprc'): 'as Se/Sp, and hidden in Assistive mode (the reader study uses AUROC)',
        ('perfMetric', 'tdauc'): 'enabled only for a prognostic output in a training or fine-tuning phase; shown disabled for single-label and multi-label outputs',
        ('perfMetric', 'c-index'): 'enabled only for a prognostic output in a training or fine-tuning phase; shown disabled for single-label and multi-label outputs',
        ('prognosticEndpoint', '*'): 'shown only for a prognostic output in Assistive or Hybrid mode, validation or verification of a SaMD; all five endpoints offered there',
        ('multTest', '*'): 'card shown for Autonomous validation and verification (every timing) with a single-label, multi-label or binned output, Autonomous prognostic FDA-style validation, and Assistive or Hybrid prognostic validation and verification of a SaMD with an endpoint other than the management decision; all four procedures offered there; hidden elsewhere',
    }
    titles = {'phase': 'A. Phase', 'mode': 'B. Mode', 'timing': 'A2. Timing', 'continuousMethod': 'A3. Continuous monitoring method', 'style': 'C. Statistical style', 'outcome': 'D. Output type', 'sampling': 'E. Sampling design', 'perfMetric': 'F. Primary endpoint performance metric', 'prognosticEndpoint': 'F. Prognostic endpoint (reader study)', 'multTest': 'Multiple-testing correction'}
    DIM = ['mode', 'outcome', 'phase', 'timing', 'style', 'perfMetric', 'sampling']
    allvals = {g: sorted({r['radios'][g] for r in pw}) for g in GROUPS}
    rows_out = []
    for g in GROUPS:
        opts = [v for (gg, v) in labels if gg == g] or allvals[g]
        for v in opts:
            stat = []   # per displayed state: enabled / disabled / option hidden / group hidden
            for r in pw:
                if r['radios'][g] == 'n/a':
                    stat.append('group hidden')
                elif v in (r.get('enabled') or {}).get(g, '').split(','):
                    stat.append('enabled')
                elif v in (r.get('disabled') or {}).get(g, '').split(','):
                    stat.append('disabled')
                else:
                    stat.append('option hidden')
            c = collections.Counter(stat)
            n = len(pw)
            sel = sum(1 for r in pw if r['radios'][g] == v)
            # greedy description of where the option is NOT offered: single settings first (phase, output, mode, timing, style, metric,
            # sampling; "n/a" values are never used as a condition), then pairs of settings for what is left
            notok = {i for i in range(n) if stat[i] != 'enabled'}
            conds, covered = [], set()
            PRI = ['phase', 'outcome', 'mode', 'timing', 'style', 'perfMetric', 'sampling']
            if c['enabled'] > 0:
                for d in PRI:
                    if d == g:
                        continue
                    for val in allvals[d]:
                        if val == 'n/a':
                            continue
                        idx = {i for i, r in enumerate(pw) if r['radios'][d] == val}
                        if idx and idx <= notok and not (idx <= covered):
                            kinds = collections.Counter(stat[i] for i in idx)
                            conds.append(f"{d} = {val} ({', '.join(sorted(kinds))})")
                            covered |= idx
            rest = sorted(notok - covered)
            pair, left = [], 0
            if rest and c['enabled'] > 0:
                cand = []
                for d1, d2 in itertools.combinations([d for d in PRI if d != g], 2):
                    seenp = set()
                    for i in rest:
                        a1, b1 = pw[i]['radios'][d1], pw[i]['radios'][d2]
                        if a1 == 'n/a' or b1 == 'n/a' or (a1, b1) in seenp:
                            continue
                        seenp.add((a1, b1))
                        idx = {j for j, r in enumerate(pw) if r['radios'][d1] == a1 and r['radios'][d2] == b1}
                        if idx <= notok:
                            cand.append((len(idx & set(rest)), f"{d1} = {a1} with {d2} = {b1}", idx))
                cand.sort(key=lambda x: -x[0])
                cov2 = set()
                for k, txt, idx in cand:
                    if (idx & set(rest)) <= cov2:
                        continue
                    pair.append(txt)
                    cov2 |= idx
                    if set(rest) <= cov2:
                        break
                left = len(set(rest) - cov2)
                pair = pair[:14]
            if c['enabled'] == 0:
                where = 'never offered in any walked design (' + ', '.join(f'{k} in {v2}' for k, v2 in c.items()) + ')'
            elif c['enabled'] == n:
                where = 'offered in every walked design'
            else:
                where = 'not offered when: ' + '; '.join(conds + pair) + (f'; plus {left} designs not described by one or two settings (see pathway-census.csv)' if left else '')
            lab = labels.get((g, v), ('', False, ''))
            rule = RULE.get((g, v)) or RULE.get((g, '*')) or ('offered in every design' if c['enabled'] == n else '')
            rows_out.append([titles[g], g, v, lab[0], 'yes' if lab[1] else 'no', n, c['enabled'], c['disabled'], c['option hidden'], c['group hidden'], sel, rule, where])
    with open(os.path.join(HERE, 'study-design-radios.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(['group_title', 'radio_name', 'option_value', 'visible_label (with its description)', 'checked_on_default_page', 'designs_walked', 'designs_where_enabled', 'designs_where_shown_but_disabled', 'designs_where_option_hidden', 'designs_where_group_hidden', 'pathways_with_this_option_selected', 'where_offered (reading)', 'where_not_offered (measured: single settings, then pairs)'])
        w.writerows(rows_out)

    # ---- internal checks -----------------------------------------------------------------------------------------------------------
    checks = {}
    # (1) the hidden metric options are the same in every state of a group (so pruning the metric list at the group start lost nothing)
    bad = []
    bygroup = collections.defaultdict(list)
    for r in pw:
        bygroup[r['group']].append(r)
    for g, rs in bygroup.items():
        hs = {(r.get('hiddenOpts') or {}).get('perfMetric', '') + '|' + ('vis' if r['radios']['perfMetric'] != 'n/a' else 'hidden') for r in rs}
        if len(hs) > 1:
            bad.append((g, sorted(hs)))
    checks['groups_where_hidden_metric_options_vary'] = bad
    # confirmation reads of every minified-build walk record (first and second pass and the re-reads), before any row is replaced
    _rc = [r for r in raw + load(os.path.join(HERE, 'raw', 'walk-minified-refresh.jsonl')) + round_raw if r.get('type') == 'pathway' and r.get('recheck') is not None]
    checks['recheck'] = dict(same=sum(1 for r in _rc if r.get('recheck') == 'same'), differs=sum(1 for r in _rc if isinstance(r.get('recheck'), dict)))
    checks['status'] = dict(collections.Counter(o['status'] for o in out))
    checks['status_primary'] = dict(collections.Counter(o['status'] for o in prim))
    checks['pathways_walked'] = len(out)
    checks['pathways_re_read_later'] = n_refreshed
    if n_refreshed:
        checks['re_read'] = reread
    if rounds_stats:
        checks['rounds'] = rounds_stats
    checks['pathways_primary'] = len(prim)
    checks['pathways_leaf_walked'] = len(leafw)
    checks['pathways_full_product'] = full
    checks['leaf_second_pass'] = dict(targets_unreachable=sum(1 for r in raw2 if r.get('type') == 'unreachable'), target_mismatch=sum(1 for r in raw2 if r.get('type') == 'target-mismatch'), pathways=sum(1 for r in raw2 if r.get('type') == 'pathway'))
    walked_sigs = {o['signature'] for o in out}
    exp = set()
    for o in prim:
        cms = [x for x in o['leaf_options_continuousMethod'].split(',') if x] or [None]
        mts = [x for x in o['leaf_options_multTest'].split(',') if x] or [None]
        for cm in cms:
            for mt in mts:
                v = o['signature'].split('|')
                if cm:
                    v[3] = cm
                if mt:
                    v[9] = mt
                exp.add('|'.join(v))
    checks['full_product_walked'] = len(exp & walked_sigs)
    checks['full_product_not_walked'] = len(exp - walked_sigs)
    checks['walked_outside_full_product'] = len(walked_sigs - exp)
    checks['groups_done'] = len(gdone)
    bs = [r for r in raw if r.get('type') == 'base-settled']   # the wait for the deferred minimum counts after the clicks that define a group
    checks['deferred_minimum_counts'] = dict(groups=len(bs), wait_ended_unsettled=sum(1 for r in bs if not r.get('settled')), errors=sum(1 for r in bs if r.get('error')),
                                             longest_wait_ms=max([r.get('waitedMs', 0) for r in bs] or [0]),
                                             groups_with_counts_other_than_default=sorted({r['group'] for r in bs if r.get('deduced') and r.get('deduced') != '30/30/60'}))
    checks['groups_not_offered'] = sorted(g for g, r in gdone.items() if r.get('pathways') == 0)
    checks['group_errors_not_rewalked'] = sorted({g['group'] for g in gerr} - set(gdone))   # a stopped run leaves error records; the groups were walked again
    checks['page_errors'] = {g: r.get('errs') for g, r in gdone.items() if r.get('errs')}
    checks['walk_seconds_sum_over_pages'] = round(sum(r.get('ms', 0) for r in gdone.values()) / 1000)
    checks['versions'] = sorted({r['snap'].get('version') for r in pw if r['snap'].get('version')})
    checks['unreachable_reasons'] = dict(collections.Counter(re.sub(r'\(page keeps [^)]*\)', '(page keeps another value)', u.get('why') or '')[:60] for u in unreach).most_common(40))
    checks['card_vs_sticky_differ'] = sum(1 for r in pw if r['snap'].get('sticky') and r['snap'].get('card') and re.sub(r'[^0-9]', '', r['snap']['sticky']) != re.sub(r'[^0-9]', '', r['snap']['card']))
    checks['pending_at_record'] = sum(1 for r in pw if r['snap'].get('natPending') or r['snap'].get('simPending'))
    lp = list(csv.DictReader(open(os.path.join(HERE, 'leaf-product.csv'), encoding='utf-8')))
    checks['leaf_rows'] = len(lp)
    checks['leaf_rows_same_total_as_cusum_row'] = sum(1 for r in lp if r['same_total_as_row_with_this_multTest_and_cusum'] == 'True')
    checks['leaf_rows_chart_method_changes_total'] = [r['primary_signature'] + ' -> ' + r['continuousMethod'] + '/' + r['multTest'] for r in lp if r['same_total_as_row_with_this_multTest_and_cusum'] != 'True'][:20]

    # ---- build comparison ------------------------------------------------------------------------------------------------------------
    rd = [r for r in load(os.path.join(HERE, 'raw', 'walk-readable-sample.jsonl')) + load(os.path.join(HERE, 'raw', 'walk-readable-sample-nonok-rest.jsonl')) if r.get('type') == 'pathway']
    if rd:
        # confirmation reads of the readable-build walk (the first target of every group, then every 20th)
        checks['readable_recheck'] = dict(same=sum(1 for r in rd if r.get('recheck') == 'same'), differs=sum(1 for r in rd if isinstance(r.get('recheck'), dict)),
                                          differing=[dict(signature=r['sig'], first_card=r['recheck']['first'][2], second_card=r['recheck']['second'][2]) for r in rd if isinstance(r.get('recheck'), dict)])
        rmap = {}
        for r in rd:
            rmap.setdefault(r['sig'], r)
        for r in load(os.path.join(HERE, 'raw', 'walk-readable-refresh.jsonl')):
            if r.get('type') == 'pathway' and r['sig'] in rmap:
                rmap[r['sig']] = r
        for rs in rounds_stats:   # the readable-build sample read again on the build of a later round (refresh_round.py)
            for r in load(os.path.join(HERE, 'raw', 'walk-readable-%s.jsonl' % rs['round'])):
                if r.get('type') == 'pathway' and r['sig'] in rmap:
                    rmap[r['sig']] = dict(r, round=rs['round'])
        mmap = {r['sig']: r for r in pw}
        n_same = n_diff = n_missing = 0
        with open(os.path.join(HERE, 'build-comparison.csv'), 'w', newline='', encoding='utf-8') as f:
            w = csv.writer(f)
            w.writerow(['signature', 'status_minified', 'status_readable', 'total_raw_minified', 'total_raw_readable', 'card_minified', 'card_readable', 'bit_identical'])
            for s, r in sorted(rmap.items()):
                m = mmap.get(s)
                if not m:
                    n_missing += 1
                    continue
                a, b = m['snap'], r['snap']
                same = (a.get('nTotal') == b.get('nTotal')) and (a.get('status') == b.get('status')) and (a.get('card') == b.get('card'))
                n_same += same
                n_diff += (not same)
                w.writerow([s, a.get('status'), b.get('status'), repr(a.get('nTotal')), repr(b.get('nTotal')), a.get('card'), b.get('card'), same])
        checks['build_comparison'] = dict(compared=n_same + n_diff, identical=n_same, different=n_diff, readable_rows_without_minified_row=n_missing,
                                          non_ok_compared=sum(1 for s in rmap if s in mmap and mmap[s]['snap'].get('status') != 'ok'))
        if rounds_stats:
            checks['build_comparison']['readable_read_on'] = dict(collections.Counter(r.get('round', 'final') for r in rmap.values()))
    json.dump(checks, open(os.path.join(HERE, 'census-stats.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(json.dumps({k: v for k, v in checks.items() if k not in ('unreachable_reasons', 'page_errors')}, indent=1, ensure_ascii=False)[:3000])


if __name__ == '__main__':
    main()
