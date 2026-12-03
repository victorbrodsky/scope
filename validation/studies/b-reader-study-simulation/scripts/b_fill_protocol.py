#!/usr/bin/env python3
# Validation study (b): keeps section 7 of protocol.md equal to results/design-table.md (written by b_design.R) and records the SHA-256 of the
# protocol as it stands (run immediately before the main simulation; b_write_summary.py checks it afterwards).
#   - A protocol that is not registered: the design table is put into section 7, between its two markers.
#   - A registered protocol (it holds the section "Registration of the final run"): the protocol is not edited. The design table of this run
#     must equal section 7 in every line but its first ("Produced on <date> ..."); otherwise the script stops and prints the lines that differ.
# Run from the repository root: python3 validation/studies/b-reader-study-simulation/scripts/b_fill_protocol.py
import hashlib, os, datetime, sys
H = 'validation/studies/b-reader-study-simulation'
p = os.path.join(H, 'protocol.md'); s = open(p, encoding='utf-8').read()
a, b = '<!-- design-table:begin -->', '<!-- design-table:end -->'
i, j = s.index(a) + len(a), s.index(b)
table = open(os.path.join(H, 'results', 'design-table.md'), encoding='utf-8').read().rstrip('\n')
registered = '## Registration of the final run' in s
if registered:
    old, new = s[i:j].strip('\n').split('\n'), table.split('\n')
    if old[1:] != new[1:] or not (old[0].startswith('Produced on ') and new[0].startswith('Produced on ')):
        import difflib
        sys.exit('the design table of this run differs from section 7 of the registered protocol:\n' + '\n'.join(difflib.unified_diff(old, new, 'protocol.md section 7', 'results/design-table.md', lineterm='', n=0)))
    note = 'registered, not edited; section 7 equals results/design-table.md in every line but its date'
else:
    s = s[:i] + '\n' + table + '\n' + s[j:]
    open(p, 'w', encoding='utf-8').write(s)
    note = 'section 7 written from results/design-table.md'
h = hashlib.sha256(open(p, 'rb').read()).hexdigest()
open(os.path.join(H, 'results', 'protocol-sha256.txt'), 'w').write('%s  protocol.md  (as it stood at %s, before the main simulation; %s)\n' % (h, datetime.datetime.now().astimezone().strftime('%Y-%m-%d %H:%M:%S %Z'), note))
print(h, note)
