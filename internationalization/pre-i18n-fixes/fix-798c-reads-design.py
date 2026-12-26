#!/usr/bin/env python3
"""#798 (coordinator, from the Korean agent's N8): the design and status words beside a reads total in the reader Active formulas
("N_reads_total = 5,364 (fully-crossed)") were the raw radio value of mrmcDesign and the readCountStatus code, which no language page
could translate. They are now chosen by key in a pure helper, _i18n_readsDesign, whose returned texts the extractor translates
(CONTEXT_TEXTS entry in internationalization/scripts-v2/lib/units.mjs). English is byte-identical. Marker scope-fix:798c.
Item 2 (found by agent B): with both fix-798a and fix-798b applied, the page declared _i18n_period twice in one script (fix-798a's
guarded `var` and fix-798b's `function`); the kernel's Web Worker rejects that ("Identifier '_i18n_period' has already been declared"),
so every Monte-Carlo interval lost its worker. The guarded var (and its comment) is removed; fix-798b's function stays.
  python3 fix-798c-reads-design.py <calculator source>      (idempotent; apply after fix-798a and fix-798b)
"""
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
DUP = ("// a full stop that code writes after a value or a fragment: the Chinese and Japanese full stop on a page in those languages, else \".\";\n"
       "// the same helper as fix-798b's _i18n_period (#798 item 5), kept when that one is present (either script may be applied first)\n"
       "var _i18n_period = (typeof _i18n_period === 'function') ? _i18n_period : function () { var L = _I18N_PLURALS && _I18N_PLURALS.lang; return (L && /^(zh|ja)(-|$)/i.test(L)) ? '\\u3002' : '.'; };\n")
changed = False
if s.count(DUP) == 1:
    if s.count('function _i18n_period()') != 1: sys.exit('fix-798c: fix-798b\'s _i18n_period function is missing; apply fix-798b first')
    s = s.replace(DUP, ''); changed = True; print('fix-798c item 2: duplicate _i18n_period declaration removed')
elif 'var _i18n_period' in s: sys.exit('fix-798c: an unexpected _i18n_period var is present')
if 'scope-fix:798c' in s:
    if changed: open(p, 'w', encoding='utf-8').write(s)
    print('fix-798c: reads-design already applied'); sys.exit(0)
OLD = "function _v9336_readsDesignTag(r) { const d = String((r && r.mrmcDesign) || 'fully-crossed'), st = r && r.readCountStatus; return (st && st !== 'exact') ? d + '; ' + st : d; }"
NEW = ("// scope-fix:798c (#798, Korean N8): the design and the status beside a reads total are chosen by key, so a language page translates\n"
       "// them (the returned texts are listed for the extractor); English unchanged. Pure.\n"
       "function _i18n_readsDesign(k) { switch (k) { case 'fully-crossed': return 'fully-crossed'; case 'split-plot': return 'split-plot'; case 'reader-nested': return 'reader-nested'; case 'case-nested-reader': return 'case-nested-reader'; case 'case-nested-test': return 'case-nested-test'; case 'unavailable': return 'unavailable'; default: return String(k); } }\n"
       "function _v9336_readsDesignTag(r) { const d = String((r && r.mrmcDesign) || 'fully-crossed'), st = r && r.readCountStatus; return (st && st !== 'exact') ? _i18n_readsDesign(d) + '; ' + _i18n_readsDesign(st) : _i18n_readsDesign(d); }")
if s.count(OLD) != 1: sys.exit('fix-798c: anchor not found exactly once')
s = s.replace(OLD, NEW); open(p, 'w', encoding='utf-8').write(s); print('fix-798c: applied')
