#!/usr/bin/env python3
"""Summarize the saved-plan check: the records that `test-suite/tools/param_sweep.js --applyOnly` wrote for the value sets of the
sampled pathways (one NDJSON file per shard) against the list of value-set files.
Run: python3 summarize_apply.py <value-set folder> <output folder of param_sweep.js> [<value-set folder> <output folder> ...]
A later pair replaces the records of an earlier one for the same plan (a plan re-run after a page-load timeout).
Writes raw/apply-only-summary.json."""
import glob, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
files, last, rerun = set(), {}, set()
for vsdir, outdir in zip(sys.argv[1::2], sys.argv[2::2]):
    files |= {os.path.basename(f)[:-5] for f in glob.glob(os.path.join(vsdir, '*.json'))}
    for f in sorted(glob.glob(os.path.join(outdir, '*.ndjson')) + glob.glob(os.path.join(outdir, '*.jsonl'))):
        for line in open(f, encoding='utf-8'):
            line = line.strip()
            if line:
                try:
                    r = json.loads(line)
                    if r['preset'] in last and last[r['preset']].get('error'):
                        rerun.add(r['preset'])
                    last[r['preset']] = r
                except Exception:
                    pass
files = sorted(files)
recs = list(last.values())
applied = sorted({r['preset'] for r in recs if r.get('applied') is True and not r.get('error')})
rejected = sorted({r['preset'] for r in recs if r.get('error') and str(r['error']).startswith('APPLY_REJECTED')})
other = sorted({r['preset'] for r in recs if r.get('error') and not str(r['error']).startswith('APPLY_REJECTED')})
strip = lambda s: s[len('virtual:'):] if s.startswith('virtual:') else s
seen = {strip(x) for x in applied} | {strip(x) for x in rejected} | {strip(x) for x in other}
out = dict(files=len(files), records=len(recs), applied=len(applied), rejected=len(rejected), other_errors=len(other),
           files_without_a_record=sorted(set(files) - seen), plans_run_again_after_a_page_load_timeout_of_the_tool=len(rerun), rejected_list=[(r['preset'], r['error'][:300]) for r in recs if r.get('error') and str(r['error']).startswith('APPLY_REJECTED')],
           other_error_list=[(r['preset'], str(r['error'])[:300]) for r in recs if r.get('error') and not str(r['error']).startswith('APPLY_REJECTED')],
           tool='test-suite/tools/param_sweep.js --applyOnly --html index.html', value_sets_saved_from='pathology-ai-sample-size-calculator.html (window._v9253_collectValueSet)',
           applied_names=applied)
json.dump(out, open(os.path.join(HERE, 'raw', 'apply-only-summary.json'), 'w', encoding='utf-8'), indent=1)
print({k: v for k, v in out.items() if k != 'applied_names'})
