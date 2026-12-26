#!/usr/bin/env python3
"""#798, 93.40 re-release (coordinator; found by the Portuguese and Hindi agents in their delta passes). Marker scope-fix:798f.
1. The reader-study methods' level phrase (_v9231_a2Txt) was built from pieces the extractor could not translate: "two-sided α = "
   (one word beside a symbol) and ", i.e. ". They are now whole phrases of two listed helpers, _i18n_alpha2 ("two-sided α = ⟦0⟧") and
   _i18n_ie ("⟦0⟧, i.e. ⟦1⟧"), in CONTEXT_TEXTS of internationalization/scripts-v2/lib/units.mjs. English byte-identical.
2. _i18n_period() returns the Devanagari danda "।" on a Hindi page (as "。" on a Chinese or Japanese page), so a sentence the code ends
   after a Hindi reason ends as Hindi prose does. English and every other language unchanged.
  python3 fix-798f-alpha-and-danda.py <calculator source>      (idempotent; apply after fix-798b)
"""
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'scope-fix:798f' in s: print('fix-798f: no change (already applied)'); sys.exit(0)
A_OLD = ("function _v9231_a2Txt(a2,form,dir){\n"
         "  const s='two-sided α = '+_v9231_fx(a2,4);\n")
A_NEW = ("// scope-fix:798f (#798): the level phrase and its 'i.e.' join are whole phrases of listed helpers, so a language page translates\n"
         "// them; English unchanged. Pure.\n"
         "function _i18n_alpha2(v) { return `two-sided α = ${v}`; }\n"
         "function _i18n_ie(a, b) { return `${a}, i.e. ${b}`; }\n"
         "function _v9231_a2Txt(a2,form,dir){\n"
         "  const s=_i18n_alpha2(_v9231_fx(a2,4));\n")
B_OLD = "  return (form==='ie')?(s+', i.e. '+o):(s+' ('+o+')');\n}"
B_NEW = "  return (form==='ie')?_i18n_ie(s,o):(s+' ('+o+')');\n}"
P_OLD = "function _i18n_period() { var L = _I18N_PLURALS && _I18N_PLURALS.lang; return (L && /^(zh|ja)(-|$)/i.test(L)) ? '。' : '.'; }"
P_NEW = ("function _i18n_period() { var L = _I18N_PLURALS && _I18N_PLURALS.lang; return (L && /^(zh|ja)(-|$)/i.test(L)) ? '。' : "
         "((L && /^hi(-|$)/i.test(L)) ? '।' : '.'); }   // scope-fix:798f: the Devanagari danda on a Hindi page")
for old, label in ((A_OLD, 'a2Txt head'), (B_OLD, 'a2Txt join'), (P_OLD, '_i18n_period')):
    if s.count(old) != 1: sys.exit('fix-798f: anchor not found exactly once: ' + label)
s = s.replace(A_OLD, A_NEW).replace(B_OLD, B_NEW).replace(P_OLD, P_NEW)
open(p, 'w', encoding='utf-8').write(s); print('fix-798f: applied 3 edits')
