// scope-fix:rtl: the sheets rtl-layout.mjs adds, one per kind of page. Each rule is scoped to :root[dir="rtl"] (a right-to-left language
// page) or to :lang(...) (the font stacks of a script), so a left-to-right English page is not touched by any of them.
// What a logical property cannot express: transforms that slide a box in from its side, floats, glyphs that point a direction, and the
// left-to-right islands (owner, #790): every MathML formula and formula row reads left to right; a value that is only numbers (an
// interval, a count) reads in the direction of its first strong letter (unicode-bidi: plaintext: digits alone read left to right, a
// translated word right to left), so the sticky bar and the cards keep the page's natural right-to-left order around them.

// the fonts of the scripts the embedded fonts (Latin, Greek, Vietnamese; #726) lack: Hebrew, Arabic, Devanagari, Hangul and Chinese take
// the system fonts that read best on each platform, after the page's own Latin font (so digits, Latin acronyms and symbols keep it); the
// mono stack names a proportional face of the script before monospace (the generic monospace draws Arabic letters at a fixed advance, so
// words fall apart: ar NEEDS N7); Cyrillic is embedded by the language build (build.mjs, the cyrillic subsets of fonts/), so ru and uk
// need no stack here. Korean keeps a word (eojeol) whole at a line end on every element (ko NEEDS N1: the page's own word-break rules
// on cards, explainers and formulas win over a rule on body alone, so the rule reaches every descendant).
const FONTS = `
:root:lang(he) {
  --serif: 'Cormorant Garamond', 'Noto Serif Hebrew', 'David', 'Frank Ruehl CLM', 'New Peninim MT', 'Times New Roman', serif;
  --sans: 'Manrope', 'Noto Sans Hebrew', 'Arial Hebrew', 'Segoe UI', 'Rubik', Arial, sans-serif;
  --mono: 'JetBrains Mono', 'Noto Sans Hebrew', 'Arial Hebrew', 'Segoe UI', Arial, monospace;
}
:lang(he) { font-synthesis: weight; }   /* as :lang(ja), :lang(zh), :lang(ko) already: no synthesized slant (Hebrew has no italic) */
:root:lang(ar) {
  --serif: 'Cormorant Garamond', 'Noto Naskh Arabic', 'Geeza Pro', 'Traditional Arabic', 'Times New Roman', serif;
  --sans: 'Manrope', 'Noto Sans Arabic', 'Geeza Pro', 'Segoe UI', Tahoma, Arial, sans-serif;
  --mono: 'JetBrains Mono', 'Noto Sans Arabic', 'Geeza Pro', 'Segoe UI', Tahoma, monospace;
}
:lang(ar) { font-synthesis: weight; }   /* as :lang(he): no synthesized slant (Arabic has no italic) */
:root:lang(hi) {
  --serif: 'Cormorant Garamond', 'Noto Serif Devanagari', 'Kohinoor Devanagari', 'Devanagari MT', 'Nirmala UI', 'Mangal', serif;
  --sans: 'Manrope', 'Noto Sans Devanagari', 'Kohinoor Devanagari', 'Devanagari Sangam MN', 'Nirmala UI', 'Mangal', sans-serif;
  --mono: 'JetBrains Mono', 'Noto Sans Devanagari', 'Kohinoor Devanagari', 'Nirmala UI', 'Mangal', monospace;
}
:lang(hi) { font-synthesis: weight; }   /* as :lang(he): no synthesized slant (Devanagari has no italic) */
:root:lang(ko) {
  --serif: 'Cormorant Garamond', 'AppleMyungjo', 'Nanum Myeongjo', 'Noto Serif KR', 'Noto Serif CJK KR', 'Batang', serif;
  --sans: 'Manrope', 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', 'Noto Sans CJK KR', 'Nanum Gothic', sans-serif;
  --mono: 'JetBrains Mono', 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', 'Noto Sans CJK KR', monospace;
}
:root:lang(ko) body, :root:lang(ko) body * { word-break: keep-all !important; overflow-wrap: break-word; }
:root:lang(zh) {
  --serif: 'Cormorant Garamond', 'Songti SC', 'STSong', 'Noto Serif SC', 'Source Han Serif SC', 'Noto Serif CJK SC', 'SimSun', serif;
  --sans: 'Manrope', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans SC', 'Source Han Sans SC', 'Noto Sans CJK SC', sans-serif;
  --mono: 'JetBrains Mono', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans SC', 'Noto Sans CJK SC', monospace;
}
:root:lang(zh-Hant) {   /* a later page in Traditional characters (yue: zh-Hant-HK) takes the Traditional fonts */
  --serif: 'Cormorant Garamond', 'Songti TC', 'Noto Serif TC', 'Noto Serif CJK TC', 'PMingLiU', serif;
  --sans: 'Manrope', 'PingFang HK', 'PingFang TC', 'Microsoft JhengHei', 'Noto Sans TC', 'Noto Sans CJK TC', sans-serif;
  --mono: 'JetBrains Mono', 'PingFang HK', 'PingFang TC', 'Microsoft JhengHei', 'Noto Sans TC', monospace;
}
`;

const ISLANDS = `
:root[dir="rtl"] math { direction: ltr; }
:root[dir="rtl"] :is(.formula-row, .formula-op) { direction: ltr; unicode-bidi: isolate; }
`;

// Hebrew and Arabic typography on any page (follow-up of the Hebrew review, he NEEDS N4.6, N4.7): letters are never spaced apart (the
// small-caps labels' letter-spacing would break Arabic joining and spaces Hebrew letters, which Hebrew typography never does; in
// Devanagari it separates the vowel signs and conjuncts and Chromium turns off the font's ligatures under it: hi NEEDS N2), and
// emphasis is weight, not slant (Hebrew and Arabic have no italic); the reference lists keep their Latin italics, the brand its look
const RTLTEXT = `
:root:is(:lang(he), :lang(ar), :lang(fa), :lang(hi)) body *:not(.scope-block):not(.scope-block *):not(.sticky-shy-brand) { letter-spacing: normal !important; }
:root:is(:lang(he), :lang(ar), :lang(fa)) em:not(#refsBody *):not(.gloss-ref *):not(.scope-block *) { font-style: normal; font-weight: 600; }
:root:is(:lang(he), :lang(ar), :lang(fa)) :is(h1, h2, h3, cite, .scope-subtitle-line, .scope-ci-inline-label):not(#refsBody *):not(.gloss-ref *) { font-style: normal; }
`;

export const RTL_SHEETS = {
  calculator: `/*! scope-fix:rtl (#790): right-to-left layout (dir="rtl") and the font stacks of Hebrew, Arabic, Hindi, Korean and Chinese; no rule applies to an English page */
${FONTS}${ISLANDS}
/* these align to the start of an English page (computed start); plaintext would align digits-only text to the left, so the start of a
   right-to-left page is set explicitly (Chrome does not resolve match-parent against the parent here) */
:root[dir="rtl"] :is(.ci-asymmetric, .ci-symmetric, .sticky-tile-value, .number-card .value) { unicode-bidi: plaintext; text-align: right; }
:root[dir="rtl"] .op-card-formula { direction: ltr; unicode-bidi: isolate; text-align: right; }
:root[dir="rtl"] :is(.bn-formula, .mrmc-eff-formula) { direction: ltr; unicode-bidi: isolate; }
:root[dir="rtl"] :is(.scope-block, .sticky-shy-brand) { unicode-bidi: isolate; direction: ltr; }
/* style attributes inside a translated text keep their physical sides (their text is the unit's key): mirrored here */
:root[dir="rtl"] [style*="padding: 8px 12px;"][style*="border-left: 3px solid var(--link)"] { border-left: 0 !important; border-right: 3px solid var(--link) !important; }
:root[dir="rtl"] [style*="margin-left: 6px; padding: 2px 8px; border-radius: 8px"] { margin-left: 0 !important; margin-right: 6px !important; }
:root[dir="rtl"] #tocPanel { left: auto; right: 0; transform: translateX(100%); }
:root[dir="rtl"] #tocPanel.open { transform: translateX(0); }
:root[dir="rtl"] .notes-list li::before { content: '\\2190'; }
@media (max-width: 480px) { :root[dir="rtl"] #v9259ArmPlanTable td[data-label]::before { float: right; } }
/* follow-up of the Hebrew review (he NEEDS N4) */
/* N4.1: an interval never breaks inside a number; in the sticky bar's row it stays on one line and a long label gives way with an
   ellipsis; on a narrow screen (the label hidden, as in English) it may break at the spaces of its range, never inside a number */
:root[dir="rtl"] :is(.ci-asymmetric, .ci-symmetric) { overflow-wrap: normal; word-break: normal; }
:root[dir="rtl"] .scope-sticky-ci-row :is(.ci-asymmetric, .ci-symmetric) { white-space: nowrap; flex: 0 0 auto; }
:root[dir="rtl"] .scope-sticky-ci-row .scope-ci-inline-label { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
@media (max-width: 540px) { :root[dir="rtl"] #stickyResultsBar .scope-sticky-ci-row :is(.ci-asymmetric, .ci-symmetric) { white-space: normal; flex: 0 1 auto; } }
/* N4.3: the field symbols are Latin and Greek formulas (1 − α_CI): a left-to-right island each (their row pushes them to its end with
   margin-inline-start: auto); glossary terms and effect lines read in the direction of their own first letter */
:root[dir="rtl"] .var-symbol { direction: ltr; unicode-bidi: isolate; }
:root[dir="rtl"] #legendGrid strong { unicode-bidi: plaintext; }
:root[dir="rtl"] .effect-block { unicode-bidi: plaintext; text-align: right; }
/* N4.4: the Active formula is code-like text (one line per step, Hebrew notes inside): left to right and left-aligned, each line taking
   the direction of its first letter; code and companion-script views left to right */
:root[dir="rtl"] :is(#formulaText, #frequencyFormulaText) { direction: ltr; text-align: left; unicode-bidi: isolate; }
:root[dir="rtl"] :is(pre, code, pre[data-code-src], .code-block-mono) { direction: ltr; text-align: left; unicode-bidi: isolate; }
/* N4.2: the brand and the English subtitle line read in the direction of their own first letter */
:root[dir="rtl"] :is(.scope-subtitle-line, #scopeVersionHeader, .toc-manual-label) { unicode-bidi: plaintext; }
/* N4.10: each reference (English) reads left to right with its own punctuation; it starts at its own start */
:root[dir="rtl"] :is(#refsBody li, .gloss-ref, #methodsParagraphText a.cite-link) { unicode-bidi: plaintext; text-align: start; }
${RTLTEXT}`,
  manual: `/*! scope-fix:rtl (#790): right-to-left layout (dir="rtl") and the font stacks of Hebrew, Arabic, Hindi, Korean and Chinese; no rule applies to an English page */
${FONTS}${ISLANDS}
:root[dir="rtl"] :is(pre, code) { direction: ltr; text-align: left; unicode-bidi: isolate; }
${RTLTEXT}`,
  page: `/*! scope-fix:rtl (#790): right-to-left layout (dir="rtl") and the font stacks of Hebrew, Arabic, Hindi, Korean and Chinese; no rule applies to an English page */
${FONTS}${RTLTEXT}`,
  tour: `
/* scope-fix:rtl (#790): right to left (the host inherits the page's dir) */
:host-context([dir="rtl"]) .k, :host-context([dir="rtl"]) kbd { unicode-bidi: isolate; }
`,
};
