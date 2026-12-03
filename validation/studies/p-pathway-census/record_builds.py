#!/usr/bin/env python3
"""Record the SHA-256 and the size of the two builds that a run reads, so that the summary names the files actually measured.
Run: python3 record_builds.py <minified build> <readable build> [--refresh]
Writes raw/builds-read.json (the main run) or, with --refresh, raw/builds-read-refresh.json (a later re-read of some rows)."""
import hashlib, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
out = {}
for role, p in zip(('minified', 'readable'), args):
    b = open(p, 'rb').read()
    out[role] = dict(file=os.path.basename(p), sha256=hashlib.sha256(b).hexdigest(), bytes=len(b))
name = 'builds-read-refresh.json' if '--refresh' in sys.argv else 'builds-read.json'
json.dump(out, open(os.path.join(HERE, 'raw', name), 'w'), indent=1)
print(name, out)
