// SCOPE i18n prototype (scripts-v1): find every translatable unit of the English calculator and where it sits in the source.
//
// A "unit" is what a translator sees: a whole sentence or label with its inline markup reduced to short codes
// (<g1>..</g1> for paired inline tags, <x2/> for a void or protected element, ⟦0⟧ for a JavaScript expression).
// Units are keyed by a hash of their English text, so an identical string anywhere in the file has one translation
// (consistency), and a later English release reuses every translation whose text did not change (translation memory).
//
// Kinds:
//   html     a run of text and inline elements inside a block element (paragraph, label, heading, cell, option, ...)
//   attr     a user-visible attribute (title, aria-label, placeholder, alt, data-tip, data-label, value of buttons, meta content)
//   js       a JavaScript string or template literal, or a '+' concatenation of strings and expressions (one sentence, ⟦n⟧ holes)
//
// The source is never re-serialized: the builder splices translations into the original text at the recorded offsets,
// so everything that is not a unit (code, CSS, fonts, numbers) stays byte-identical.

import { parse } from 'parse5';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';
import crypto from 'node:crypto';
import { PLURAL_CALLS, parsePlural } from './plural.mjs';
import { mtextUnits, renderMtext, searchLiterals } from './mathml-units.mjs';   // #767: the words inside MathML <mtext> elements

// Text fields whose default value is reader-facing words (#749: the pilot-provenance default; a language build also adds its translation to
// _V9339_PILOT_ILLUS_TEXTS, so a plan saved in any built language opens as illustrative).
export const TEXT_VALUE_IDS = new Set(['mrmcPilotProvenance']);
// Texts the code compares only through a list that every language build extends (#749: _V9339_PILOT_ILLUS_TEXTS via _v9323_isIllusPilot):
// their display occurrences are translated, and build.mjs adds each listed language's translation to the list.
export const LISTED_TEXTS = new Set(['Illustrative default set; not pilot data']);
// Texts that the word and code heuristics reject but a person reads, keyed by the function that writes them (the nearest named function,
// or the variable, property or assignment a function expression is stored in) and the text as the extractor sees it (⟦n⟧ for an
// expression). Each was checked by hand in the 93.39 source: it is only shown, never compared or used as a key (#748 extractor fixes).
export const CONTEXT_TEXTS = new Map(Object.entries({
  // English joiners written by code between program values (patch-joiners.mjs, fix id joiners): each helper returns one whole phrase.
  // A list ("a, b and c") is not a text: _i18n_andList joins it with Intl.ListFormat in the page language.
  _i18n_range: ['⟦0⟧ to ⟦1⟧'],                     // a range of values ("0.5 to 2")
  _i18n_rangeAny: ['any'],                          // a missing bound of a field's supported range ("any to 1")
  _i18n_atN: ['⟦0⟧ at ⟦1⟧'],                        // a value at a count ("0.794 at 45", the count one below the solution)
  _i18n_powerAt: ['power ⟦0⟧ at n = ⟦1⟧'],
  _i18n_perUnit: [' per ⟦0⟧'],                     // " per class"
  _i18n_inRow: [' in ⟦0⟧'],                        // " in Class A": the row a value belongs to
  _i18n_floorOf: [' of ⟦0⟧'],                      // "the total-cohort floor of 60 evaluable cases"
  _i18n_assurance: ['assurance ⟦0⟧'],
  _i18n_alpha2: ['two-sided α = ⟦0⟧'],                // #798 (fix-798f): the reader-study level phrase of the methods
  _i18n_ie: ['⟦0⟧, i.e. ⟦1⟧'],                         // #798 (fix-798f): the level phrase and its one-sided reading              // a formula note: the assurance a count achieves
  // #798 item 4: the drift check's probability of c or more misses, whole formula texts (each a unit: "misses" alone is one word)
  // #798 (coordinator, Korean N8): the reader design and the read-count status beside a reads total ("N_reads_total = 5,364 (fully-crossed)")
  _i18n_readsDesign: ['fully-crossed', 'split-plot', 'reader-nested', 'case-nested-reader', 'case-nested-test', 'unavailable'],
  _i18n_missP: ['P(misses ≥ c | p0 = 1 − Se) ≤ α_eff', 'P(misses ≥ c | p0 = 1 − Sp) ≤ α_eff', 'P(misses ≥ c | 1 − Se + Δ_drift) ≥ 1 − β', 'P(misses ≥ c | 1 − Sp + Δ_drift) ≥ 1 − β', 'P(misses ≥ c | 1 − Se = ⟦0⟧) ≤ α_eff = ⟦1⟧', '(c = ⟦0⟧, false alarm = ⟦1⟧, detection = ⟦2⟧)'],
  _i18n_floorRowWord: ['class', 'label', 'ordinal-level', 'segment', 'stratum'],   // the row word of the floor-field labels
  // #767: the label after the last "≈ ⌈n⌉" of a chain that ends at the Total Cohort card; its writers and the #350 rewrite that finds it
  // call the same helper, so the translation of each label is one text (keep its leading space as the language needs it)
  _i18n_chainEnd: [' (procurement total)', ' (matches Total Cohort card)', ' (the exact total behind the Total Cohort card, which marks with ≈ any rounding of each class up to a whole case)'],
  _scopeLssText: ["With the recommended ⟦0⟧, each check detects a shift of ⟦1⟧ in the average measurement with probability ⟦2⟧%. With the available ⟦3⟧, only a shift of ⟦4⟧ or more is detectable; a smaller real shift could go unnoticed.","With the recommended ⟦0⟧, each check detects a performance drop of ⟦1⟧ with probability ⟦2⟧%. With the available ⟦3⟧, only a drop of ⟦4⟧ or more is detectable; a smaller real drop could go unnoticed.","Available: ⟦0⟧.","The design requires ⟦0⟧.","Patient count required by the per-stratum event floors: ⟦0⟧.","Unassigned budget: ⟦0⟧, held in reserve. Pre-specify the analysis at the displayed counts, because the exact rule's power changes in steps.","The learning curve reaches its target for the whole training set.","However, the training set is below its Required count. The plan holds once the set reaches that count.","The study is not adequate for the planned claim.","Every stratum meets its event floor, but the study is not adequate for the planned claim.","⟦0⟧, and ⟦1⟧ more","To keep the planned claim, increase the budget to at least ⟦0⟧. Otherwise, justify in the protocol the weaker claim shown by the cards and trade-off slider.","This budget is the sum of the whole-number Required counts below.","The claims need the per-stratum collection targets; the event floors alone require ⟦0⟧.","No stratum is far below its requirement, but at least one is still below its own target. The study meets its plan only when that stratum reaches its required count. See its card.","This result still meets the planned target.","⟦0⟧: the covered-case claim is met with probability ⟦1⟧%, averaged over the random covered count, against a target of ⟦2⟧%.","⟦0⟧: the available covered-case count is ⟦1⟧; the covered-case accuracy claim requires a count of ⟦2⟧.","Bottom line:","In plain terms:","In plain terms (a slightly weaker claim):","In plain terms (a considerably weaker claim):","In plain terms (a much weaker claim):","With the recommended ⟦0⟧, the planned finding is: ⟦1⟧. With the available ⟦2⟧, ⟦3⟧, the supported finding is: ⟦4⟧.","With the recommended ⟦0⟧, the study would estimate the AI's average measurement error (bias) to within ±⟦1⟧; with the available ⟦2⟧, ⟦3⟧, only to within ±⟦4⟧.","the correlation","the weighted kappa","the ratio of observed to expected events","the calibration slope"," for stratum ⟦0⟧","balanced accuracy","The achievable confidence-interval half-width is ⟦0⟧; the target is ⟦1⟧.","The achievable mean-bias confidence-interval half-width is ⟦0⟧; the target W_bias is ⟦1⟧.","The smallest detectable κ_w − κ₀ gap at the target power is ⟦0⟧; the protocol gap is ⟦1⟧.","The smallest margin supported at the target power is ⟦0⟧; the protocol margin is ⟦1⟧.","The smallest supported measurement tolerance at the target power is ⟦0⟧; the protocol tolerance is ⟦1⟧.","The smallest drift detectable at the target power is ⟦0⟧; the protocol drift is ⟦1⟧.","The smallest detectable reader-study effect is ⟦0⟧; the planned reader effect is ⟦1⟧.","The learning curve predicts an accuracy of ⟦0⟧%; the target is ⟦1⟧%.","The achievable one-sided lower confidence limit is ⟦0⟧; the minimum acceptable value is ⟦1⟧.","The achieved power is ⟦0⟧%; the target is ⟦1⟧%.","The achievable confidence level is ⟦0⟧%; the target is ⟦1⟧%.","The achievable number of events per predictor is ⟦0⟧; the target is ⟦1⟧.","The achievable correlation threshold is ⟦0⟧; the protocol threshold is ⟦1⟧.","The reader-arm claim is met, but the AI-only arm that sets the cohort requirement remains short.","case","cases","patient","patients","sample","samples","evaluable cases","object","objects","cell","cells","image patch","image patches","whole slide image","whole slide images","slide","slides","tissue block","tissue blocks","The probability that the one-sided lower confidence limit exceeds the minimum acceptable value ⟦0⟧ is ⟦1⟧%; the target probability is ⟦2⟧%.","Calibration criterion: ⟦0⟧. The achievable confidence-interval half-width is ⟦1⟧; the target is ⟦2⟧.","The smallest detectable difference in mean signed error is ⟦0⟧; the planned difference is ⟦1⟧.","The smallest detectable drift of the aided mean signed error is ⟦0⟧; the planned drift is ⟦1⟧.","The smallest verification tolerance δ_ver supported at the target power is ⟦0⟧; the protocol tolerance is ⟦1⟧.","Every class meets its own target, so the study can proceed as planned.","Every label meets its own target, so the study can proceed as planned.","Every ordinal level meets its own target, so the study can proceed as planned.","Every bin meets its own target, so the study can proceed as planned.","Every stratum meets its own target, so the study can proceed as planned.","The plan holds once each class reaches its Required count.","The plan holds once each label reaches its Required count.","The plan holds once each ordinal level reaches its Required count.","The plan holds once each bin reaches its Required count.","The plan holds once each stratum reaches its Required count.","The per-class minima sum to ⟦0⟧, before the planning allowances.","The per-label minima sum to ⟦0⟧, before the planning allowances.","The per-ordinal-level minima sum to ⟦0⟧, before the planning allowances.","The per-bin minima sum to ⟦0⟧, before the planning allowances.","The per-stratum minima sum to ⟦0⟧, before the planning allowances.","The learning curve reaches its target in every class.","The learning curve reaches its target in every label.","The learning curve reaches its target in every ordinal level.","The learning curve reaches its target in every bin.","The learning curve reaches its target in every stratum.","Classes below their training floor: ⟦0⟧ (⟦1⟧). This floor is an operational minimum. The plan holds once each class reaches its Required count.","Labels below their training floor: ⟦0⟧ (⟦1⟧). This floor is an operational minimum. The plan holds once each label reaches its Required count.","Ordinal levels below their training floor: ⟦0⟧ (⟦1⟧). This floor is an operational minimum. The plan holds once each ordinal level reaches its Required count.","Bins below their training floor: ⟦0⟧ (⟦1⟧). This floor is an operational minimum. The plan holds once each bin reaches its Required count.","Strata below their training floor: ⟦0⟧ (⟦1⟧). This floor is an operational minimum. The plan holds once each stratum reaches its Required count.","At least one class is below its Required training count. The plan holds once each class reaches its Required count.","At least one label is below its Required training count. The plan holds once each label reaches its Required count.","At least one ordinal level is below its Required training count. The plan holds once each ordinal level reaches its Required count.","At least one bin is below its Required training count. The plan holds once each bin reaches its Required count.","At least one stratum is below its Required training count. The plan holds once each stratum reaches its Required count.","Each class's own claim reaches its target.","Each label's own claim reaches its target.","Each ordinal level's own claim reaches its target.","Each bin's own claim reaches its target.","Each stratum's own claim reaches its target.","At least one class is below its collection target, so the planning allowances for clustering, dropout and the calibration set are not fully covered. The study keeps its claim only if those losses are smaller than planned.","At least one label is below its collection target, so the planning allowances for clustering, dropout and the calibration set are not fully covered. The study keeps its claim only if those losses are smaller than planned.","At least one ordinal level is below its collection target, so the planning allowances for clustering, dropout and the calibration set are not fully covered. The study keeps its claim only if those losses are smaller than planned.","At least one bin is below its collection target, so the planning allowances for clustering, dropout and the calibration set are not fully covered. The study keeps its claim only if those losses are smaller than planned.","At least one stratum is below its collection target, so the planning allowances for clustering, dropout and the calibration set are not fully covered. The study keeps its claim only if those losses are smaller than planned.","Classes below their own minimum: ⟦0⟧ (⟦1⟧).","Labels below their own minimum: ⟦0⟧ (⟦1⟧).","Ordinal levels below their own minimum: ⟦0⟧ (⟦1⟧).","Bins below their own minimum: ⟦0⟧ (⟦1⟧).","Strata below their own requirement: ⟦0⟧ (⟦1⟧).","Classes below their training floor: ⟦0⟧ (⟦1⟧).","Labels below their training floor: ⟦0⟧ (⟦1⟧).","Ordinal levels below their training floor: ⟦0⟧ (⟦1⟧).","Bins below their training floor: ⟦0⟧ (⟦1⟧).","Strata below their training floor: ⟦0⟧ (⟦1⟧).","The available total covers the requirement, but its allocation does not match the design. Give each class at least its Required count; the budget field above can do this. Otherwise, justify in the protocol the weaker claim shown by the cards and trade-off slider.","The available total covers the requirement, but its allocation does not match the design. Give each label at least its Required count; the budget field above can do this. Otherwise, justify in the protocol the weaker claim shown by the cards and trade-off slider.","The available total covers the requirement, but its allocation does not match the design. Give each ordinal level at least its Required count; the budget field above can do this. Otherwise, justify in the protocol the weaker claim shown by the cards and trade-off slider.","The available total covers the requirement, but its allocation does not match the design. Give each bin at least its Required count; the budget field above can do this. Otherwise, justify in the protocol the weaker claim shown by the cards and trade-off slider.","The available total covers the requirement, but its allocation does not match the design. Give each stratum at least its Required count; the budget field above can do this. Otherwise, justify in the protocol the weaker claim shown by the cards and trade-off slider.","The available total covers the requirement, but at these per-class counts the exact rule's power is below target. Pre-specify the analysis at the Required counts and hold the rest in reserve, or increase the counts until every class clears its power step.","The available total covers the requirement, but at these per-label counts the exact rule's power is below target. Pre-specify the analysis at the Required counts and hold the rest in reserve, or increase the counts until every label clears its power step.","The available total covers the requirement, but at these per-ordinal-level counts the exact rule's power is below target. Pre-specify the analysis at the Required counts and hold the rest in reserve, or increase the counts until every ordinal level clears its power step.","The available total covers the requirement, but at these per-bin counts the exact rule's power is below target. Pre-specify the analysis at the Required counts and hold the rest in reserve, or increase the counts until every bin clears its power step.","The available total covers the requirement, but at these per-stratum counts the exact rule's power is below target. Pre-specify the analysis at the Required counts and hold the rest in reserve, or increase the counts until every stratum clears its power step.","Every class has at least its Required count, but at least one card reports a result below target at these per-class counts. See the cards.","Every label has at least its Required count, but at least one card reports a result below target at these per-label counts. See the cards.","Every ordinal level has at least its Required count, but at least one card reports a result below target at these per-ordinal-level counts. See the cards.","Every bin has at least its Required count, but at least one card reports a result below target at these per-bin counts. See the cards.","Every stratum has at least its Required count, but at least one card reports a result below target at these per-stratum counts. See the cards.","Binding class: ⟦0⟧.","Binding label: ⟦0⟧.","Binding ordinal level: ⟦0⟧.","Binding bin: ⟦0⟧.","Binding stratum: ⟦0⟧.","Selective-prediction claims are not met in these classes: ⟦0⟧.","Selective-prediction claims are not met in these labels: ⟦0⟧.","Selective-prediction claims are not met in these ordinal levels: ⟦0⟧.","Selective-prediction claims are not met in these bins: ⟦0⟧.","Selective-prediction claims are not met in these strata: ⟦0⟧.","The improvement of readers using AI can still be shown with the available ⟦0⟧. However, the AI-only claim, whose requirement sets the cohort of ⟦1⟧, cannot be shown as planned. The cards show each class's shortfall.","The improvement of readers using AI can still be shown with the available ⟦0⟧. However, the AI-only claim, whose requirement sets the cohort of ⟦1⟧, cannot be shown as planned. The cards show each label's shortfall.","The improvement of readers using AI can still be shown with the available ⟦0⟧. However, the AI-only claim, whose requirement sets the cohort of ⟦1⟧, cannot be shown as planned. The cards show each ordinal level's shortfall.","The improvement of readers using AI can still be shown with the available ⟦0⟧. However, the AI-only claim, whose requirement sets the cohort of ⟦1⟧, cannot be shown as planned. The cards show each bin's shortfall.","The improvement of readers using AI can still be shown with the available ⟦0⟧. However, the AI-only claim, whose requirement sets the cohort of ⟦1⟧, cannot be shown as planned. The cards show each stratum's shortfall."], // §06 complete messages (#763: one per row kind where a row is named) and explicitly reviewed labels

  // the monitoring event, returned bare or as "per ⟦0⟧" (the cards' "Approx. patients per re-validation", the frequency labels). The callers
  // also write `${eventLabel}s` and n_${eventLabel}: a plural needs the source change of the report (a plural form per language).
  getEventLabel: ['re-validation', 're-verification', 'event', 'per ⟦0⟧', 're-validations', 're-verifications'],   // the plurals: #748 i18n readiness
  _i18n_methodsRowNoun: ["class","label","category","bin","stratum"],
  _i18n_methodsCountNoun: ["patients","cases"],
  _i18n_methodsSamplingName: ["natural","enriched","the specified"],
  _i18n_methodsList: ["⟦0⟧ and ⟦1⟧","⟦0⟧, and ⟦1⟧"],
  _i18n_methodsReasonClause: [", because ⟦0⟧"],
  _i18n_methodsApproximateCount: ["approximately ⟦0⟧"],
  _i18n_methodsMissingTarget: ["the pre-specified target"],
  _v9231_feasibilityAppendix: ["approximately ⟦0⟧","the pre-specified target","The pre-specified minimum above assumes full assembly of the labeled training set.","The pre-specified minimum above assumes full accrual.","At the recorded available sample at least one row is below its Required count, but the binding readout still meets its target","At the recorded available sample the study operates at reduced precision","At the recorded available cohort at least one row is below its Required count, but the binding readout still meets its target","At the recorded available cohort the study operates at reduced precision","⟦0⟧ has power ⟦1⟧ against the ⟦2⟧ target","<g1><g2>Per-stratum power at the entered cohort.</g2> At the entered per-stratum counts, the per-stratum claim in ⟦0⟧. The cohort is sized on the criteria stated above; a stratum below its target power needs the patients its own requirement states.</g1>","<g1><g2>Feasibility under the available sample.</g2> ⟦0⟧ ⟦1⟧⟦2⟧. ⟦3⟧</g1>"],
  _v9325_phaseIntroFor: ['α = ⟦0⟧ one-sided', 'power = ⟦0⟧'], // Display-only preset planning levels.
  _i18n_methodsFeasClause: ['⟦0⟧, in ⟦1⟧'],   // #763 review: the appendix readout's row clause
  _i18n_methodsParen: [' (⟦0⟧)'],   // #763 review: the parentheses around it
  _v9231_ciClause: ['⟦0⟧ of ⟦1⟧'],  // Explicit two-count presentation fragment; never a machine key.
  getEventLabelShort: ['re-val', 're-verif', 'event'],                                // the sticky labels "Total cohort / re-val"
  // the interval in time units ("every 5 months", "q 36 mo"); the unit words are the expressions' choices (pass 3)
  formatIntervalTime: ['q ⟦0⟧ d', 'q ⟦0⟧ w', 'q ⟦0⟧ mo', '< 1 d'],   // "every 5 months" is a plural unit (#752)
  formatIntervalQLong: ['q < 1 day'],
  // the unit line of the Approx. patients card ("at 1 part/patient (m̄)", "at 1 cells/part (m_u), 1 part/patient (m̄)")
  _v9320_patientsUnit: ['at ⟦0⟧/patient (m̄)', 'at ⟦0⟧ ⟦1⟧/part (m_u), ⟦2⟧/patient (m̄)', 'at ⟦0⟧/part (m_u), ⟦1⟧/patient (m̄)'],   // #797: the unit count is one phrase (⟦0⟧)   // "1 part" / "1.5 parts": a plural unit (#752)
  // the tab title's abbreviations ("Min/Class: 151 | Collection/Class: 175"); the class, label or bin word is UNIT9339's
  _v9338_syncTitle: ['Min/⟦0⟧: ⟦1⟧', 'Collection/⟦0⟧: ⟦1⟧'],
  _v9327_renderOpPoint: ['AUROC₁ (user-entered)', 'F1 score'],                         // the operating-point tiles
  landisKochBin: ['poor', 'slight', 'fair', 'moderate', 'substantial'],                // κ "moderate" agreement (Landis-Koch 1977), shown only
  // #780: the unit of the Limited-sample interval what-if ('Actual interval between checks, months' and the field's unit label); the
  // function compares neither word (it reads the boolean months)
  _v9320_renderIntervalWhatIf: ['months', 'parts'],
}).map(([fn, list]) => [fn, new Set(list)]));
// Properties of named tables whose values are prose although the property name usually holds a key (preset evidence sentences: "ref").
// The key is the table's variable or the function it is written in.
export const PROP_TEXT_CONTEXTS = new Map(Object.entries({
  FAMS: ['ref'],                    // the special preset families: the evidence sentence of the reader-with-AI improvement
  _v9222_MARKER_ASSIST: ['ref'],    // the Assistive and Hybrid factory presets: the same sentence per marker
  buildPrognosticTradeoffSlider: ['criterion', 'symbol'],   // §06 "Tradeoff: Peduzzi-EPV-floor-bound · slide w_slope (CI half-width)"
  // #783 (fix-monitor-words.mjs): the monitoring charts' phrases by chart kind and form (a phrase of one word and the row's name, "{1} bias",
  // is a text there), the Hybrid stream prefix, the default row names, the unit tables, and the reader-study rows' phrases by row code
  _I18N_MON_LABELS: ['label', 'aided', 'run', 'runAided', 'runAI'],
  _I18N_MON_UNIT_LABELS: ['label', 'aided', 'run', 'runAided', 'runAI'],
  _I18N_MON_OBS: ['plain', 'ai', 'aided', 'refd'],
  _I18N_MON_UNIT_OBS: ['plain', 'ai', 'aided', 'refd'],
  _I18N_MON_HYB: ['ai', 'aided'],
  _I18N_MON_ROW: ['CLASS', 'LABEL', 'BIN'],
  _I18N_THIS_ROW_POSS: ['CLASS', 'LABEL', 'BIN', 'ORDINAL', 'STRATUM'],
  _I18N_RS_ACH_ROW: ['CLASS', 'LABEL', 'BIN', 'ORDINAL', 'STRATUM'],
  _I18N_THIS_ROWFORM_POSS: ['CLASS', 'LABEL', 'BIN', 'ORDINAL', 'STRATUM'],
  // #798 (agent A, found on the pseudo page): the Limited-sample badge "✕ Underpowered" is a single word the word heuristic keeps English
  _V9300_PILLS: ['bad', 'warn'],
}).map(([v, keys]) => [v, new Set(keys)]));
// Words a person reads that the code parses back, so they stay English wherever they are written as a word of their own: "unbounded",
// the upper limit of an interval ("95% UI: 578 – unbounded"), read by the Download's interval parser and the typed records of #749.
export const KEEP_ENGLISH = new Set(['unbounded']);
// helpers whose arguments are (key, text): the glossary term of running text, _v9318_gt('ciHalfWidth', 'CI half-width')
const TERM_HELPERS = new Set(['_v9318_gt']);
export const TRANSLATABLE_ATTRS = new Set(['title', 'aria-label', 'placeholder', 'alt', 'data-tip', 'data-label', 'aria-roledescription', 'aria-valuetext']);
const META_CONTENT = new Set(['description', 'og:title', 'og:description', 'twitter:title', 'twitter:description', 'og:image:alt', 'twitter:image:alt']);
// inline elements whose text belongs to the surrounding sentence
const TRANSPARENT = new Set(['a', 'abbr', 'b', 'bdi', 'bdo', 'cite', 'data', 'dfn', 'em', 'i', 'mark', 'q', 's', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u', 'var', 'del', 'ins', 'font']);
const VOID_INLINE = new Set(['br', 'wbr', 'img']);
// inline elements kept whole as one code: formulas, code, controls (their own texts are separate units)
const OPAQUE_INLINE = new Set(['math', 'svg', 'code', 'kbd', 'samp', 'input', 'select', 'textarea', 'button', 'iframe', 'canvas', 'video', 'audio', 'object', 'output', 'meter', 'progress']);
const NO_TRANSLATE_SUBTREE = new Set(['script', 'style', 'math', 'svg', 'code', 'pre', 'template', 'noscript', 'kbd', 'samp']);

// A capitalized single word outside a text property is translated only when it is a dictionary word and not an id, name or value of
// the page (num('Atarget') reads a field id: translating it broke the training design in the pseudo build).
import fs from 'node:fs';
let DICT = null;
// Deterministic decisions: lib/single-words.json (written by extract.mjs --freeze-words) decides every capitalized single word seen
// before; only a word it does not list falls back to the operating system's dictionary, and is reported for a person to confirm.
const FROZEN_PATH = new URL('./single-words.json', import.meta.url);
let FROZEN = null;
export const SINGLE_WORD_DECISIONS = new Map();   // word -> true/false, every decision of this run
export const UNDECIDED_SINGLE_WORDS = new Set();  // words the frozen list did not decide
function frozen() {
  if (FROZEN) return FROZEN;
  FROZEN = { accepted: new Set(), rejected: new Set(), present: false };
  try { const j = JSON.parse(fs.readFileSync(FROZEN_PATH, 'utf8')); FROZEN.accepted = new Set(j.accepted || []); FROZEN.rejected = new Set(j.rejected || []); FROZEN.present = true; } catch (e) { /* no frozen list yet */ }
  return FROZEN;
}
function dict() {
  if (DICT) return DICT;
  DICT = new Set();
  for (const f of [process.env.SCOPE_I18N_WORDS, '/usr/share/dict/words'].filter(Boolean)) {
    try { for (const w of fs.readFileSync(f, 'utf8').split('\n')) if (w) DICT.add(w.toLowerCase()); break; } catch (e) { /* next */ }
  }
  return DICT;
}
const osDictWord = (w) => { const D = dict(); if (!D.size) return false; return w.toLowerCase().split('-').every((p) => D.has(p) || (p.endsWith('s') && D.has(p.slice(0, -1))) || (p.endsWith('es') && D.has(p.slice(0, -2)))); };
const isDictWord = (w) => {
  const k = w.toLowerCase(), F = frozen();
  let ok;
  if (F.accepted.has(k)) ok = true; else if (F.rejected.has(k)) ok = false;
  else { ok = osDictWord(w); if (F.present) UNDECIDED_SINGLE_WORDS.add(k); }
  SINGLE_WORD_DECISIONS.set(k, ok);
  return ok;
};
export const sha = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);
export const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
export const keyOf = (text) => sha(norm(text));
// A context variant: the same English in a context that needs another translation (Astra, #748 item 2). The TM may hold
// "<key>@<ctxhash>" beside "<key>"; the builder prefers the variant. Only a reviewer or a person creates one.
export const ctxKeyOf = (u) => u.key + '@' + sha(norm(u.ctx || ''));

// --- what counts as words a reader sees ---------------------------------------------------------------------------
const stripCodes = (t) => t.replace(/<\/?g\d+>|<x\d+\/>|⟦\d+⟧/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[#\w]+;/g, ' ');
// upper-case words of four to seven letters that the page shows as words, not acronyms ("PRESET:", "USING PER-CLASS COLLECTION TARGET,
// SWITCH TO PER-CLASS MINIMUM", "LOW ANNUAL SPECIMEN VOLUME"): a fixed list, so extraction never depends on the machine's dictionary (CAP,
// FDA, MCC, DEFF, AUROC, ISUP, CONSORT, TRIPOD and the product name SCOPE stay as they are; CLASS, LABEL, ORDINAL and STRATUM are row-term
// codes the shortage code compares)
const CAPS_WORDS = new Set(['PRESET', 'USING', 'SWITCH', 'TARGET', 'MINIMUM', 'KEEPING', 'CHECK', 'SIZE', 'EVENTS', 'FLOOR', 'BINDING', 'LOCKED',
  'ANNUAL', 'VOLUME', 'SAMPLE', 'BUDGET', 'RANGE', 'EARLY']);
const capsWord = (t) => CAPS_WORDS.has(t);
export function realWords(text) {
  // words a reader reads: letters (with an apostrophe or hyphen inside), not identifiers (snake_case, camelCase, digits), not acronyms
  const s = stripCodes(text);
  return s.split(/\s+/).map((t) => t.replace(/^[(\[{"'“‘¿¡«]+|[)\]}"'”’»,.;:!?…]+$/g, '')).filter((t) =>
    /^\p{L}[\p{L}\p{M}'’.-]*$/u.test(t) && (t.match(/\p{L}/gu) || []).length >= 2 && !/_/.test(t) &&
    !/\p{Ll}\p{Lu}/u.test(t) && (!/^[A-Z0-9-]{2,7}s?$/.test(t) || capsWord(t)));
}
// one word a person reads, outside subscripts and superscripts (n<sub>floor</sub>, ε<sub>Se</sub> are symbols), of three or more letters
// (not a suffix such as "es" or a symbol such as "Se"), not a roman numeral: the single-word rule of text sinks and of the words chosen
// inside a text's expressions (#748 extractor fixes)
export const subFree = (t) => String(t).replace(/<(sub|sup)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
export function oneWord(text) {
  // a symbol expression (max<sub>g</sub>(N<sub>g</sub>/w<sub>g</sub>), ε<sub>Se</sub>), unless a word of five letters or more stands outside
  // the subscripts ("MAE reduction Δ<sub>i</sub>")
  if (/<(sub|sup)\b/i.test(text) && !realWords(subFree(text)).some((x) => x.length >= 5)) return false;
  // an interval as the cards print it ("95% UI: 578 – unbounded"): its label is the builder's (termbase resources.labels) and the typed
  // record of #749 keeps its prefix and "unbounded" in English (the Download lost the fast interval of five designs when it was translated)
  if (/\b\d+% (?:UI|CI)\b/.test(text)) return false;
  const w = realWords(subFree(String(text).replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, ' ')));   // a linked citation ("Jung 2005") is not a word to translate
  return w.length === 1 && (w[0].match(/\p{L}/gu) || []).length >= 3 && !/^[ivxlcdm]+$/i.test(w[0]) && !KEEP_ENGLISH.has(w[0].toLowerCase());
}
// a count and its unit at the end of a formula or a readout ("… = ⟦4⟧ parts", "… = ⟦2⟧ patients ;"): the one word is a dictionary noun
export function countUnit(text) {
  const m = /⟦\d+⟧\s+(\p{Ll}{3,})\s*[;.,)]?\s*(?:<\/[a-z]+>\s*)*$/u.exec(text);   // also before closing tags ("⟦0⟧ patients</div></td>")
  return !!(m && oneWord(text) && !/^(?:rem|deg|rad|turn|vmin|vmax|ms)$/.test(m[1]));   // not a CSS unit
}
const noLinks = (t) => String(t).replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, ' ');
// a label and its value ("Endpoint: ⟦0⟧ = ⟦1⟧"): one capitalized word, a colon, then an expression
export function labelColon(text) { return /^(?:\s|<[^>]+>|\()*\p{Lu}\p{Ll}{2,}:\s+⟦\d+⟧/u.test(text) && oneWord(text); }   // also "<br><span>(Raw: ⟦0⟧)</span>"
// a symbol and a word make a phrase ("K moves", "N cases", "reader-averaged Δ"): exactly a capital Latin letter or one or two Greek
// letters beside a word of three or more letters, with no markup, number, hole or equation (the Japanese run found "K moves" untranslated
// inside a translated sentence; "P<sub>pred</sub>", "Δβ" and "H 0-99 (negative)" stay as they are)
const SYMBOL_PHRASE = /^\s*(?:(?:[A-Z]|\p{Script=Greek}{1,2})\s+[A-Za-z][a-z'’-]{3,}|[A-Za-z][a-z'’-]{3,}\s+(?:[A-Z]|\p{Script=Greek}{1,2}))\s*[.,;:]?\s*$/u;   // a word of four letters or more ("max N" is a formula)
export function hasWords(text, { single = false } = {}) {
  const w = realWords(text);
  if (w.length >= 2) return true;
  if (w.length === 1 && SYMBOL_PHRASE.test(subFree(text).replace(/<[^>]+>/g, ' '))) return true;   // "<div>Window W</div>", never "P<sub>pred</sub>"
  return single && w.length === 1;
}

// --- inline-tag compression for HTML held inside JS strings (the DOM path builds codes from the parse tree) -------
const TAG_RE = /<\/?([a-zA-Z][\w:-]*)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*\/?>/g;
const ATTR_TEXT_RE = /\s(?:title|aria-label|placeholder|alt|data-tip|data-label|aria-valuetext|aria-roledescription)\s*=\s*("[^"]*"|'[^']*')/i;
export function compressTags(html) {
  // returns { text, codes: {gN: {open, close}, xN: raw} }; a tag that carries a user-visible attribute with words stays raw
  const codes = {}; let n = 0; const stack = []; const out = []; let last = 0; let m;
  TAG_RE.lastIndex = 0;
  const pieces = [];
  while ((m = TAG_RE.exec(html))) {
    pieces.push({ kind: 'text', s: html.slice(last, m.index) });
    if (m[1].toLowerCase() === 'math' && m[0][1] !== '/') {   // a whole MathML formula is one opaque code: the MathML stays as it is (#748)
      const e = html.indexOf('</math>', m.index);
      if (e >= 0) { const raw = html.slice(m.index, e + 7); pieces.push({ kind: 'tag', raw, name: 'math', closing: false, keepRaw: false, selfClose: true }); last = e + 7; TAG_RE.lastIndex = last; continue; }
    }
    const raw = m[0], name = m[1].toLowerCase(), closing = raw[1] === '/';
    const at = ATTR_TEXT_RE.exec(raw);
    const keepRaw = at && hasWords(at[1].slice(1, -1), { single: true });
    pieces.push({ kind: 'tag', raw, name, closing, keepRaw, selfClose: /\/>$/.test(raw) || VOID_INLINE.has(name) || name === 'input' || name === 'hr' });
    last = m.index + raw.length;
  }
  pieces.push({ kind: 'text', s: html.slice(last) });
  // pair open/close tags of the same name
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i]; if (p.kind !== 'tag' || p.keepRaw) continue;
    if (p.selfClose) continue;
    if (!p.closing) stack.push(i);
    else {
      for (let k = stack.length - 1; k >= 0; k--) {
        const o = pieces[stack[k]];
        if (o.name === p.name) { o.pair = i; p.pairOf = stack[k]; stack.splice(k); break; }
      }
    }
  }
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    if (p.kind === 'text') { out.push(p.s); continue; }
    if (p.keepRaw) { out.push(p.raw); continue; }
    if (p.pair !== undefined) { n++; p.code = 'g' + n; codes[p.code] = { open: p.raw, close: pieces[p.pair].raw }; out.push('<' + p.code + '>'); continue; }
    if (p.pairOf !== undefined) { out.push('</' + pieces[p.pairOf].code + '>'); continue; }
    n++; const c = 'x' + n; codes[c] = p.raw; out.push('<' + c + '/>');
  }
  return { text: out.join(''), codes };
}
// the text a person reads in an HTML string: its words and the values of its translatable attributes ('<button aria-label="Dismiss">×</button>',
// `<button title="Delete stratum ${i+1}">×</button>` hold no other words); compressTags keeps such a tag raw, and the validator lets only
// the text attributes of a raw tag change
const ATTR_TEXT_ALL = /\s(?:title|aria-label|placeholder|alt|data-tip|data-label)\s*=\s*("[^"]*"|'[^']*')/gi;
export function withAttrText(text) { const t = String(text); let m, extra = ''; ATTR_TEXT_ALL.lastIndex = 0; while ((m = ATTR_TEXT_ALL.exec(t))) extra += ' ' + m[1].slice(1, -1); return extra ? t + ' ' + extra : t; }
// strings the builder rewrites itself: the lifted interval label of _v9280_uiLabelHtml (build.mjs replaces that line by its exact English)
const BUILDER_OWNED = /class="scope-ui-abbr"/;
// MathML elements outside a complete <math>…</math> formula (a formula assembled in pieces): such a string stays code. Inside a whole
// formula they are protected as one code by compressTags, and the words around the formula are translated ("Divisibility constraint:").
const MATHML_TAG = /<(math|mrow|mi|mo|mn|msub|msup|msubsup|mfrac|msqrt|munder|mover|mtable|mtr|mtd|mtext|mstyle|mspace)\b/;
export function hasLooseMathML(text) { return MATHML_TAG.test(String(text).replace(/<math\b[\s\S]*?<\/math>/g, ' ')); }
export function expandTags(text, codes) {
  return text.replace(/<(\/?)(g\d+)>|<(x\d+)\/>/g, (all, slash, g, x) => {
    if (x) return codes[x] !== undefined ? codes[x] : all;
    const c = codes[g]; if (!c) return all;
    return slash ? c.close : c.open;
  });
}

// --- JS literal helpers ---------------------------------------------------------------------------------------------
export function escapeFor(kind, s) {
  // kind: "'" | '"' | '`'
  let out = s.replace(/\\/g, '\\\\').replace(/\r/g, '\\r').replace(/\n/g, '\\n').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  if (kind === '`') out = out.replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
  else out = out.replace(new RegExp(kind === "'" ? "'" : '"', 'g'), kind === "'" ? '\\u0027' : '\\"');
  return out.replace(/</g, '\\x3c'); // Never permit a translated closing script tag in inline JS.
}

// contexts in which a string literal is code, not text
const CODE_CALLS = new Set(['_v9339_key', 'getElementById', 'querySelector', 'querySelectorAll', 'closest', 'matches', 'getElementsByClassName', 'getElementsByTagName', 'getElementsByName',
  'addEventListener', 'removeEventListener', 'setAttribute', 'getAttribute', 'hasAttribute', 'removeAttribute', 'toggleAttribute', 'createElement', 'createElementNS', 'createEvent',
  'add', 'remove', 'toggle', 'contains', 'getItem', 'setItem', 'removeItem', 'postMessage', 'fetch', 'importScripts', 'getPropertyValue', 'setProperty', 'removeProperty',
  'split', 'indexOf', 'lastIndexOf', 'includes', 'startsWith', 'endsWith', 'replace', 'replaceAll', 'match', 'matchAll', 'search', 'localeCompare', 'has', 'get', 'set', 'delete',
  'insertAdjacentElement', 'insertRule', 'deleteRule', 'scrollIntoView', 'requestAnimationFrame', 'log', 'warn', 'error', 'info', 'debug', 'trace', 'assert', 'time', 'timeEnd', 'group', 'groupEnd',
  'Error', 'TypeError', 'RangeError', 'Event', 'CustomEvent', 'RegExp', 'Worker', 'Blob', 'URL', 'Function', 'eval', 'define', 'require', 'toLocaleString', 'toLocaleDateString', 'toLocaleTimeString',
  'NumberFormat', 'DateTimeFormat', 'PluralRules', 'Collator', 'mark', 'measure', 'observe', 'pushState', 'replaceState', 'open', 'go', 'assign', 'reload', 'execCommand', 'atob', 'btoa', 'encodeURIComponent', 'decodeURIComponent']);
const UI_PROPS = /^(label|labels|title|titles|name|names|text|texts|tip|tips|tooltip|desc|description|note|notes|heading|header|body|intro|message|msg|caption|legend|hint|explainer|summary|why|what|how|unit|units|short|long|plural|singular|placeholder|ariaLabel|aria|subtitle|sub|lede|lead|detail|details|reason|reasons|warning|warn|status|statusText|tag|line|lines|para|paragraph|sentence|html|content|help|helpText|question|answer|q|a|caveat|footnote|tail|head|prefix|suffix|display|displayName|pill|badge|verdict|advice|action|cta|button|link|linkText|optionLabel|fieldLabel|explain|explanation|definition|meaning|example|examples|effect|aliases|alias)$/i;
const TEXT_PROPS = /^(label|title|text|tip|tooltip|desc|description|note|heading|body|intro|message|caption|legend|hint|explainer|summary|singular|plural|placeholder|subtitle|lede|detail|reason|warning|sentence|paragraph|help|helpText|question|answer|caveat|footnote|advice|explanation|definition|meaning)$/i;
const SKIP_PROPS = /^(reference|aliases|alias|symbol|symbols|slug|id|ids|key|keys|cls|className|klass|kind|type|role|icon|ref|refs|href|url|src|selector|sel|field|fieldId|input|inputId|param|var|varName|code|tag|tagName|unicode|lang|status|state|metric|outcome|phase|mode|style|timing)$/;
const UI_SINKS = /^(textContent|innerHTML|outerHTML|innerText|title|placeholder|alt|value|ariaLabel|label|text)$/;
// sinks that show their string as it is: a single word counts there ("Add ⟦0⟧" on the composition table's button); value, label and
// text also hold codes, so they keep the two-word threshold
const TEXT_SINKS = /^(textContent|innerHTML|outerHTML|innerText|title|placeholder|alt|ariaLabel)$/;
// sinks and helpers whose strings are never text: class names ("step-btn step-down" and "composition-row mode-⟦0⟧" were translated),
// ids, inline styles
const CODE_SINKS = /^(className|id|htmlFor|cssText)$/;
const CODE_HELPERS = new Set(['_addClass', '_addClassEl', '_removeClass', '_removeClassEl', '_toggleClass', '_toggleClassEl', '_readClassEl', '_setClassNameEl', '_setStyle', '_setVisible', '_setUrlParam', '_setVal']);
// calls whose string arguments are keys (an id, a selector, an attribute or class name, a storage key): a '+' chain there is code throughout
const KEY_CALLS = new Set(['_v9339_key', 'getElementById', 'querySelector', 'querySelectorAll', 'closest', 'matches', 'getElementsByClassName', 'getElementsByTagName', 'getElementsByName',
  'setAttribute', 'getAttribute', 'hasAttribute', 'removeAttribute', 'toggleAttribute', 'createElement', 'createElementNS', 'add', 'remove', 'toggle', 'contains', 'getItem', 'setItem', 'removeItem',
  'has', 'get', 'set', 'delete', 'getPropertyValue', 'setProperty', 'removeProperty', 'importScripts', 'fetch']);
// render descriptors whose params.value is the text or HTML an element shows: _scheduleRender({ taskType: 'setText', params: { id, value } })
const TEXT_TASKS = new Set(['setText', 'setHTML', 'appendHTML', 'appendHTMLOnce', 'setDocumentTitle']);
const UI_FUNCS = /^(_setText|_setHtml|setText|setHtml|_scopeModal|_showToast|showToast|toast|alert|confirm|prompt|_v\w*_?(set|show|paint|render|write)\w*|insertAdjacentHTML|append|prepend|createTextNode)$/i;

// Prose that a CSS selector never holds (#748 pseudo leftovers): a word ending in a period before a space or at the end ("Approx. patients",
// "S.C.O.P.E. (SCOPE): AI Sample-Size Calculator", "Min. detectable drift (MCC)"), an equation ("interval = 3,940 parts"), a label colon
// ("Split: N_pos"), a parenthesis opened after a space ("reader cases (incl. dropout)"). A selector token that only code writes (an id,
// an attribute selector, an attribute value) keeps the string code even then.
// scope-fix:selector-sentences-803: a selector never ends in a full stop ("Enter a value from 1 to 1,000,000." is a sentence)
const NOT_SELECTOR = /\p{L}\.(?:\s|$)|\.$|\s=\s|:\s|\s\(|\[[^\]=]*\s[^\]=]*\]/u;   // ... or words in brackets ("[n_TN binds]")
const SURE_SELECTOR = /#[A-Za-z_-]|\[[\w-]+(?:[~|^$*]?=|\])|\w=["']/;
function looksLikeCode(s) {
  const t = s.trim();
  if (!t) return true;
  if (/^(https?:|mailto:|data:|blob:|file:|#[\w-]+$|[\w-]+\.(js|json|css|html|png|svg|md|txt|mp3|m4a|woff2?)\b)/i.test(t)) return true;
  // a path or a comment ('./tour/scope-tour.js', '// worker'), not prose that begins at a slash once its expressions are removed
  // ("⟦0⟧ ⟦1⟧ / ⟦2⟧ per part (m_u)" is "350 cells / 1 per part (m_u)", "⟦0⟧/⟦1⟧ draws unattainable")
  if (/^(\.{0,2}\/\S*$|\/\/)/.test(t)) return true;
  if (t.length < 160 && /^[#.\[:]?[\w-]/.test(t) && /^[\w\s.#\[\]:>~+,*="'()-]+$/.test(t) && /[.#\[\]>=]/.test(t) && !/\p{L}{2,}\s+\p{L}{2,}\s+\p{L}{2,}/u.test(t) && (!NOT_SELECTOR.test(t) || SURE_SELECTOR.test(t))) return true; // selectors (linear check)
  if (/^[a-z][a-zA-Z0-9]*([A-Z][a-zA-Z0-9]*)+$/.test(t)) return true; // camelCase identifier
  if (/^[a-z0-9]+([_-][a-z0-9]+)+$/.test(t)) return true;            // kebab/snake keys
  // css declarations: two or more, or one with a unit, a colour or a variable and no run of words (not "em" inside a word: "enriched:
  // Σ N over 2 bins, each recruited to its own requirement")
  if (/^[\w-]+\s*:\s*[^;]+;?(\s*[\w-]+\s*:\s*[^;]+;?)*$/.test(t) && (/;\s*[\w-]+\s*:/.test(t) || (/;$|\d(?:px|r?em|vh|vw|ms|s|deg)\b|\d%|rgba?\(|hsla?\(|var\(/.test(t) && !/\p{L}{2,}\s+\p{L}{2,}\s+\p{L}{2,}/u.test(t)))) return true;
  // code: an object key has no space before its colon ("{ n : P(...) }" and "min{n : power(n) ≥ 0.8}" are set-builder notation in a
  // formula), a return statement ends with a semicolon ("return to original appearance" is prose), a function has a body ("its influence
  // function (derived for this calculator)" is prose)
  if (/=>|function\s*[\w$]*\s*\([^()]*\)\s*\{|\breturn\b(?=[^;]*;)|;\s*\}|\{\s*\w+:/.test(t) && !/<\w/.test(t)) return true;
  // CSS values ('solid 1px var(--border)', 'rgba(0,0,0,.2) 0 2px 4px'), unless the string also carries a sentence
  if (/\d(px|rem|em|vh|vw|ms|deg)\b|var\(--|rgba?\(|hsla?\(|!important|^#[0-9a-f]{3,8}$/i.test(t) && !/<\w/.test(t) && !/\p{L}{3,}\s+\(?\p{L}{3,}\s+\(?\p{L}{3,}/u.test(t)) return true;   // "Readability mode (high contrast + ≥16px text)" is prose
  return false;
}

// --- the extractor ---------------------------------------------------------------------------------------------------
export function extractUnits(src, { withHazards = false } = {}) {
  let singleOk = () => false;
  const units = [];      // { key, kind, text, codes, start, end, wsBefore, wsAfter, ctx, render(get) }
  const hazards = [];    // code that reads English text back or compares it (breaks in a translated build)
  const malformed = [];  // an inline element left open in the source (no end tag): its unit would swallow what the browser repairs after it
  const doc = parse(src, { sourceCodeLocationInfo: true });
  const ctxStack = [];

  const sectionOf = (el) => { for (let e = el; e; e = e.parentNode) { const id = (e.attrs || []).find((a) => a.name === 'id'); if (id && /^section-\d\d$/.test(id.value)) return id.value; } return ''; };
  const attr = (el, n) => { const a = (el.attrs || []).find((x) => x.name === n); return a ? a.value : null; };
  const inRefs = (el) => { for (let e = el; e; e = e.parentNode) { const id = (e.attrs || []).find((a) => a.name === 'id'); if (id && id.value === 'section-09') return true; } return false; };
  const isProtected = (el) => (el.nodeName === 'li' && inRefs(el)) || NO_TRANSLATE_SUBTREE.has(el.nodeName) || attr(el, 'translate') === 'no' || /\bnotranslate\b/.test(attr(el, 'class') || '');

  function attrUnits(el) {
    const loc = el.sourceCodeLocation; if (!loc || !loc.attrs) return;
    const tag = el.nodeName;
    for (const a of el.attrs || []) {
      let wanted = TRANSLATABLE_ATTRS.has(a.name);
      if (tag === 'meta' && a.name === 'content') { const nm = attr(el, 'name') || attr(el, 'property'); wanted = META_CONTENT.has(nm); }
      if (tag === 'input' && a.name === 'value') wanted = /^(button|submit|reset)$/i.test(attr(el, 'type') || '') || TEXT_VALUE_IDS.has(attr(el, 'id') || '');
      if (!wanted || !a.value || !hasWords(a.value, { single: true })) continue;
      const al = loc.attrs[a.name]; if (!al) continue;
      const raw = src.slice(al.startOffset, al.endOffset);
      const m = /^([^=]+=\s*)(["']?)([\s\S]*?)\2$/.exec(raw); if (!m) continue;
      const vStart = al.startOffset + m[1].length + m[2].length, vEnd = vStart + m[3].length;
      const text = src.slice(vStart, vEnd);
      units.push({ kind: 'attr', text, codes: {}, start: vStart, end: vEnd, ctx: `${sectionOf(el)} <${tag} ${a.name}>`, quote: m[2] || '"' });
    }
  }

  function runUnits(parent) {
    const kids = parent.childNodes || [];
    let run = [];
    const flush = () => {
      if (!run.length) return;
      const nodes = run; run = [];
      const startNode = nodes[0], endNode = nodes[nodes.length - 1];
      const s0 = startNode.sourceCodeLocation && startNode.sourceCodeLocation.startOffset;
      const e0 = endNode.sourceCodeLocation && endNode.sourceCodeLocation.endOffset;
      if (s0 == null || e0 == null) return;
      // build the coded text
      const codes = {}; let n = 0; const parts = []; const openEls = [];
      const emit = (node) => {
        if (node.nodeName === '#text') { parts.push(src.slice(node.sourceCodeLocation.startOffset, node.sourceCodeLocation.endOffset)); return; }
        if (node.nodeName === '#comment') { n++; codes['x' + n] = { range: [node.sourceCodeLocation.startOffset, node.sourceCodeLocation.endOffset] }; parts.push('<x' + n + '/>'); return; }
        const L = node.sourceCodeLocation; if (!L) return;
        if (VOID_INLINE.has(node.nodeName) || OPAQUE_INLINE.has(node.nodeName) || isProtected(node) || !TRANSPARENT.has(node.nodeName)) {
          n++; codes['x' + n] = { range: [L.startOffset, L.endOffset] }; parts.push('<x' + n + '/>'); return;
        }
        n++; const c = 'g' + n;
        const st = L.startTag, et = L.endTag;
        if (!et) openEls.push({ tag: node.nodeName, at: st.startOffset });
        codes[c] = { open: [st.startOffset, st.endOffset], close: et ? [et.startOffset, et.endOffset] : null };
        parts.push('<' + c + '>');
        for (const k of node.childNodes || []) emit(k);
        if (et) parts.push('</' + c + '>');
      };
      for (const node of nodes) emit(node);
      let text = parts.join('');
      // trim the whitespace at the ends: it stays in the source untouched
      const lead = /^\s*/.exec(text)[0].length, trail = /\s*$/.exec(text)[0].length;
      if (!hasWords(text, { single: true })) return;
      // the replaced range is the trimmed run; leading/trailing whitespace lives in text nodes at the ends
      const start = s0 + (startNode.nodeName === '#text' ? lead : 0);
      const end = e0 - (endNode.nodeName === '#text' ? trail : 0);
      text = text.slice(lead, text.length - trail);
      // an inline element left open whose repaired extent swallows block markup (a list, a paragraph...): the unit would cut through it
      if (openEls.length && /<(?:ol|ul|li|p|div|table|tr|td|th|h[1-6]|section|nav|dl|dt|dd|pre|blockquote|figure)\b/i.test(src.slice(start, end))) for (const o of openEls) malformed.push({ tag: o.tag, at: o.at, line: src.slice(0, o.at).split('\n').length, text: src.slice(o.at, o.at + 120).split('\n')[0] });
      const blk = parent.nodeName;
      units.push({ kind: 'html', text, codes, start, end, ctx: `${sectionOf(parent)} <${blk}${attr(parent, 'id') ? '#' + attr(parent, 'id') : ''}${attr(parent, 'class') ? '.' + attr(parent, 'class').split(/\s+/)[0] : ''}>` });
    };
    for (const k of kids) {
      const isRunNode = k.nodeName === '#text' || k.nodeName === '#comment' || (k.tagName && (TRANSPARENT.has(k.nodeName) || VOID_INLINE.has(k.nodeName) || OPAQUE_INLINE.has(k.nodeName)) && !containsBlock(k));
      if (isRunNode) { run.push(k); continue; }
      flush();
    }
    flush();
  }
  const BLOCKISH = new Set(['div', 'p', 'ul', 'ol', 'li', 'table', 'tr', 'td', 'th', 'section', 'details', 'summary', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'dl', 'dt', 'dd', 'label', 'fieldset', 'legend', 'form', 'nav', 'header', 'footer', 'figure', 'figcaption', 'blockquote', 'hr', 'option', 'optgroup', 'aside', 'article', 'main', 'caption', 'thead', 'tbody', 'tfoot']);
  const _cb = new WeakMap();
  function containsBlock(el) {
    if (_cb.has(el)) return _cb.get(el);
    let r = false;
    for (const k of el.childNodes || []) { if (k.tagName && (BLOCKISH.has(k.nodeName) || containsBlock(k))) { r = true; break; } }
    _cb.set(el, r); return r;
  }
  function visit(el) {
    if (el.tagName) {
      attrUnits(el);
      if (el.nodeName === 'script') { scriptUnits(el); return; }
      if (el.nodeName === 'style') { styleUnits(el); return; }
      if (isProtected(el)) return;
      if (el.nodeName === 'title' || el.nodeName === 'option' || el.nodeName === 'textarea') { /* fallthrough to runs */ }
      runUnits(el);
      for (const k of el.childNodes || []) {
        if (k.tagName && !(TRANSPARENT.has(k.nodeName) && !containsBlock(k))) visit(k);
        else if (k.tagName) { attrUnitsDeep(k); }
      }
    } else if (el.childNodes) { for (const k of el.childNodes) visit(k); }
  }
  // attributes and controls inside inline runs (a title on a span, the options of an inline select, a button's label)
  function attrUnitsDeep(el) {
    if (!el.tagName) return;
    if (el.nodeName === 'script' || OPAQUE_INLINE.has(el.nodeName)) { visit(el); return; } // visit() reads its attributes too
    attrUnits(el);
    if (isProtected(el)) return;
    for (const k of el.childNodes || []) if (k.tagName) attrUnitsDeep(k);
  }

  // --- stylesheets: text shown by CSS (content: 'RESULT') ----------------------------------------------------------
  function styleUnits(el) {
    const tn = (el.childNodes || [])[0]; if (!tn || !tn.sourceCodeLocation) return;
    const base = tn.sourceCodeLocation.startOffset, css = src.slice(base, tn.sourceCodeLocation.endOffset);
    const re = /content:\s*(['"])((?:(?!\1)[^\\\n]|\\.)*)\1/g; let m;
    while ((m = re.exec(css))) {
      const text = m[2];
      if (!/^\s*\p{Lu}/u.test(text) || !(hasWords(text) || singleOk(text) || /^[A-Z]{3,}$/.test(text) && singleOk(text.charAt(0) + text.slice(1).toLowerCase()))) continue;
      const vStart = base + m.index + m[0].length - 1 - text.length;
      units.push({ kind: 'css', text, codes: {}, start: vStart, end: vStart + text.length, ctx: 'css content', quote: m[1] });
    }
  }

  // --- scripts --------------------------------------------------------------------------------------------------
  function scriptUnits(el) {
    const type = (attr(el, 'type') || 'text/javascript').toLowerCase();
    const tn = (el.childNodes || [])[0]; if (!tn || !tn.sourceCodeLocation) return;
    const base = tn.sourceCodeLocation.startOffset, code = src.slice(base, tn.sourceCodeLocation.endOffset);
    if (type === 'application/ld+json') return ldjsonUnits(code, base);
    if (!/javascript|module|^$/.test(type)) return;
    let ast;
    try { ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true, allowHashBang: true, ranges: true, preserveParens: true }); /* parentheses belong to the hole they enclose */  }
    catch (e) { throw new Error('Cannot extract an invalid executable script at ' + base + ': ' + e.message); }
    jsUnits(ast, code, base);
  }
  function ldjsonUnits(code, base) {
    // translate "description" and "alternateName" only; the builder sets inLanguage
    const re = /"(description|alternateName)"\s*:\s*"((?:[^"\\]|\\.)*)"/g; let m;
    while ((m = re.exec(code))) {
      const vStart = base + m.index + m[0].length - m[2].length - 1, vEnd = vStart + m[2].length;
      units.push({ kind: 'js', text: JSON.parse('"' + m[2] + '"'), codes: {}, start: vStart, end: vEnd, ctx: 'json-ld ' + m[1], lit: 'json' });
    }
  }

  function jsUnits(ast, code, base) {
    const claimed = new Set(); // literal nodes inside a concatenation unit
    // pass 0 (#752): a count plural, _i18n_pl(n, isOne, vals, one, other) or _i18n_pl1(...), is one plural unit made of its two English
    // forms (string literals; {k} is the site's value k, a hole ⟦k⟧ here); the forms are claimed, so no pass below takes them
    walk.fullAncestor(ast, (node, state, anc) => {
      if (node.type !== 'CallExpression' || node.callee.type !== 'Identifier' || !PLURAL_CALLS.has(node.callee.name)) return;
      if (PLURAL_CALLS.has(fnOf(anc))) return;   // the helpers forward their arguments
      const a = node.arguments, where = ' (' + node.callee.name + ' at ' + (base + node.start) + ')';
      if (a.length === 6) throw new Error('A plural site already carries its key: this page is a language build, not the English source' + where);
      const lit = (x) => (x && x.type === 'Literal' && typeof x.value === 'string') ? x.value : ((x && x.type === 'TemplateLiteral' && !x.expressions.length) ? x.quasis[0].value.cooked : null);
      const one = lit(a[3]), other = lit(a[4]);
      if (a.length !== 5 || one == null || other == null) throw new Error('A plural site needs five arguments, its two forms written as string literals' + where);
      const holes = (t) => t.replace(/\{(\d+)\}/g, '⟦$1⟧');
      if (/[{}]/.test(holes(one) + holes(other))) throw new Error('A plural form may hold no brace other than a value {k}' + where);
      const exact = node.callee.name === '_i18n_pl1';
      const c1 = compressTags(holes(one)), c2 = compressTags(holes(other)), codes = Object.assign({}, c1.codes);
      for (const [k, v] of Object.entries(c2.codes)) { if (codes[k] !== undefined && JSON.stringify(codes[k]) !== JSON.stringify(v)) throw new Error('The two plural forms use different markup under one code' + where); codes[k] = v; }
      if (!exact && !c1.text.includes('⟦0⟧')) throw new Error('_i18n_pl: the singular form must show the count {0}; a phrase that means exactly one is _i18n_pl1' + where);
      const text = '{N, plural, ' + (exact ? '=1' : 'one') + ' {' + c1.text + '} other {' + c2.text + '}}';
      if (!parsePlural(text)) throw new Error('A plural form cannot be written as a message' + where);
      claimed.add(a[3]); claimed.add(a[4]);
      units.push({ kind: 'plural', text, codes, exact, start: base + a[3].start, end: base + a[4].end, ctx: 'js plural ' + ctxName(anc) });
    });
    const unitNodes = new Set();   // template, literal and concatenation nodes that became units
    const deferred = [];           // single words inside the expressions of templates and concatenations (pass 3)
    // pass 1: concatenations (outermost '+' chains with at least one natural-language string)
    walk.fullAncestor(ast, (node, state, anc0) => {
      if (node.type !== 'BinaryExpression' || node.operator !== '+') return;
      const anc = anc0.filter((a) => a.type !== 'ParenthesizedExpression' || a === node);
      const parent = anc[anc.length - 2];
      if (parent && parent.type === 'BinaryExpression' && parent.operator === '+' && parent.left === node) return; // not the top of the chain
      const ops = flattenPlus(node);
      const k = ops.findIndex(isStr); if (k < 0) return;
      // operands before the first string evaluate as one value (they may add numbers): one hole
      const parts = []; const holes = [];
      if (k > 0) { holes.push([ops[0].start, ops[k - 1].end, true]); parts.push('⟦0⟧'); }
      for (let i = k; i < ops.length; i++) {
        const o = ops[i];
        if (isStr(o)) parts.push(strVal(o));
        else { parts.push('⟦' + holes.length + '⟧'); holes.push([o.start, o.end, false]); }
      }
      const joined = parts.join('');
      const isListed = listed(anc, joined);   // a listed text needs no word test ('Min/' + u + ': ' + v)
      const anyText = isListed || ops.some((o) => isStr(o) && hasWords(strVal(o, code), { single: true }) && !looksLikeCode(strVal(o, code)));
      if (!anyText) return;
      if (isCodeContext(node, anc, code)) return;
      for (let i = k; i < ops.length; i++) if (isStr(ops[i])) claimed.add(ops[i]);
      if (hasLooseMathML(joined) || BUILDER_OWNED.test(joined)) return;
      const plain = joined.replace(/<math\b[\s\S]*?<\/math>/g, ' ');   // whole formulas are one code (compressTags)
      if (!isListed) {
        if (skipProp(node, anc, plain)) return;
        const uiC = uiContext(node, anc);
        if (!hasWords(withAttrText(plain), { single: uiC === 'text' || (uiC === 'sink' && oneWord(plain)) || countUnit(plain) || labelColon(plain) || (/^\s*(⟦\d+⟧\s*)?\p{Lu}\p{Ll}/u.test(plain) && singleOk(plain.replace(/⟦\d+⟧/g, ' '))) }) || looksLikeCode(plain.replace(/⟦\d+⟧/g, ''))) return;
      }
      // a chain inside a bigger left operand is never the top; record the unit
      const { text, codes } = compressTags(joined);
      unitNodes.add(node);
      units.push({ kind: 'js', text, codes, start: base + node.start, end: base + node.end, holes: holes.map(([s, e, g]) => [base + s, base + e, g]), ctx: 'js ' + ctxName(anc), lit: 'concat', listed: isListed || undefined });
    });
    // pass 2: single literals and templates
    walk.fullAncestor(ast, (node, state, anc0) => {
      const isLit = node.type === 'Literal' && typeof node.value === 'string';
      const anc = anc0.filter((a) => a.type !== 'ParenthesizedExpression' || a === node);
      const isTpl = node.type === 'TemplateLiteral';
      if (!isLit && !isTpl) return;
      if (claimed.has(node)) return;
      const parent = anc[anc.length - 2];
      if (parent && parent.type === 'TaggedTemplateExpression') return;
      // inside a concatenation unit? (claimed literals only; other literals inside holes are their own units)
      let cooked, holes = [];
      if (isLit) cooked = node.value;
      else {
        const parts = [];
        node.quasis.forEach((q, i) => { parts.push(q.value.cooked == null ? q.value.raw : q.value.cooked); if (i < node.expressions.length) { parts.push('⟦' + i + '⟧'); holes.push([base + node.expressions[i].start, base + node.expressions[i].end, false]); } });
        cooked = parts.join('');
      }
      if (!cooked || hasLooseMathML(cooked) || BUILDER_OWNED.test(cooked)) return;
      const plain = cooked.replace(/<math\b[\s\S]*?<\/math>/g, ' ');
      const push = (extra) => { const { text, codes } = compressTags(cooked); unitNodes.add(node); units.push(Object.assign({ kind: 'js', text, codes, start: base + node.start, end: base + node.end, holes, ctx: 'js ' + ctxName(anc), lit: isLit ? code[node.start] : '`' }, extra || {})); };
      if (listed(anc, cooked)) { if (!isCodeContext(node, anc, code)) push({ listed: true }); return; }
      const ui = uiContext(node, anc);
      if (!hasWords(withAttrText(plain), { single: ui === 'text' || (ui === 'sink' && oneWord(plain)) || countUnit(plain) || labelColon(plain) || (/^(?:\s|<[^>]+>)*\p{Lu}\p{Ll}/u.test(noLinks(plain)) && singleOk(noLinks(plain))) })) {   // also '<td>Aggregate</td>', not a linked citation   // a capitalized dictionary word outside code contexts is a label
        // a word or phrase chosen by a condition inside a text's expression ("Add " + (bin ? 'bin' : 'class')): decided once the passes know
        // which templates and concatenations are texts
        if (realWords(subFree(plain)).length === 1) { const h = holeOf(node, anc), g = groupOf(node, anc); if (h || g) deferred.push({ node, anc, h, g, cooked, plain, push }); }
        return;
      }
      if (skipProp(node, anc, plain)) return;
      // the text of a glossary term may be a hyphenated word that looks like a key: _v9318_gt('pCalib', 'calibration-set')
      const termArg = parent && parent.type === 'CallExpression' && TERM_HELPERS.has(parent.callee.name || '') && parent.arguments.indexOf(node) === 1;
      if (looksLikeCode(plain.replace(/⟦\d+⟧/g, ' ')) && !(termArg && /^[a-z]+(?:-[a-z]+)+$/.test(plain.trim()))) return;
      if (isCodeContext(node, anc, code)) { codeTexts.add(norm(cooked)); if (withHazards && /\s\p{L}{3,}/u.test(cooked)) hazards.push({ kind: 'compare-or-code', at: base + node.start, text: cooked.slice(0, 120), ctx: ctxName(anc) }); return; }
      push();
    });
    // pass 3: the words chosen inside the expressions of texts, outside any tag ('class' in "Add ⟦0⟧"; not 'on' in '<span class="' + x + '">')
    // a condition's or lookup table's word beside a text of the same choice ('reader-averaged Δ' beside 'reduction in reader MAE';
    // 'CNN training' beside 'foundation-model fine-tuning' in ({ ... })[phase])
    const leafUnit = (n) => { n = unparen(n); if (!n) return false; if (unitNodes.has(n)) return true; if (n.type === 'ConditionalExpression') return leafUnit(n.consequent) || leafUnit(n.alternate); if (n.type === 'LogicalExpression') return leafUnit(n.right); if (n.type === 'ObjectExpression') return n.properties.some((q) => q.type === 'Property' && leafUnit(q.value)); return false; };
    for (const d of deferred) {
      const { node, anc, h, g } = d;
      const okHole = (x) => !/<[a-zA-Z][^>]*$/.test(x.before)              // not inside a tag: an attribute value or a class name
        && !/<(sub|sup)\b[^>]*>(?:(?!<\/\1>)[\s\S])*$/i.test(x.before)   // not a subscript or superscript of a symbol (N<sub>tol</sub>)
        && !/\p{L}$/u.test(x.before);                                       // not a suffix ("class" + 'es', "claim" + 's detect'): English morphology
      // the container is a text, or (a formula piece) sits itself in a text's expression: `n = … ≈ ${n}${b ? ' [n_TN binds]' : ''}` in a formula
      const textHole = (x, depth) => okHole(x) && (unitNodes.has(x.container) || !!uiContext(x.container, x.anc) || (depth < 3 && (() => { const y = holeOf(x.container, x.anc); return !!y && textHole(y, depth + 1); })()));
      const inText = h && textHole(h, 0);
      if (!inText && !(g && leafUnit(g))) continue;
      if (!oneWord(d.plain)) {   // a two-letter word only beside a longer word of the same condition ('is' : 'are'), never 'a' : 'an' or 'Se' : 'Sp'
        const c = anc[anc.length - 2], sib = c && c.type === 'ConditionalExpression' ? (c.consequent === node ? c.alternate : c.consequent) : null;
        const w = realWords(subFree(d.plain));
        if (!(w.length === 1 && /^\p{Ll}{2}$/u.test(w[0]) && sib && sib.type === 'Literal' && typeof sib.value === 'string' && oneWord(sib.value) && /^\s*\p{Ll}/u.test(sib.value))) continue;
      }
      if (KEEP_ENGLISH.has(d.plain.trim()) || skipProp(node, anc, d.plain) || looksLikeCode(d.plain) || isCodeContext(node, anc, code)) continue;
      if (/^[a-z0-9]+([_-][a-z0-9]+)+$/.test(d.plain.trim())) continue;
      d.push({ inHole: true });
    }
    // pass M (#767): the words a person reads inside the <mtext> elements of the MathML formulas (lib/mathml-units.mjs); the strings that
    // hold MathML are no unit of the passes above, so these units nest in no other
    mtextUnits({ ast, code, base, isCodeContext, inRefTable, fnOf, realWords, units, stats: mtextStats });
    if (withHazards) {
      for (const x of searchLiterals(ast, code, base)) codeSearches.push(x);
      // regular expressions that read English words back from the page
      walk.full(ast, (node) => {
        if (node.type === 'Literal' && node.regex && /[A-Za-z]{4,}\s+[a-z]{3,}|\^[A-Z][a-z]{3,}/.test(node.regex.pattern)) hazards.push({ kind: 'english-regex', at: base + node.start, text: '/' + node.regex.pattern.slice(0, 120) + '/' });
      });
    }
  }
  const ctxName = (anc) => {
    for (let i = anc.length - 1; i >= 0; i--) {
      const a = anc[i];
      if ((a.type === 'FunctionDeclaration' || a.type === 'FunctionExpression') && a.id) return a.id.name;
      if (a.type === 'VariableDeclarator' && a.id && a.id.name) return a.id.name;
      if (a.type === 'Property' && a.key && (a.key.name || a.key.value)) return 'prop ' + (a.key.name || a.key.value);
      if (a.type === 'AssignmentExpression' && a.left && a.left.type === 'MemberExpression' && a.left.property) return '=' + (a.left.property.name || '');
    }
    return '';
  };
  // the function a string is written in: the nearest named function, or the variable, assignment or property that holds a function expression
  const fnOf = (anc) => {
    for (let i = anc.length - 1; i >= 0; i--) {
      const a = anc[i];
      if (!/Function/.test(a.type)) continue;
      if (a.id && a.id.name) return a.id.name;
      const q = anc[i - 1];
      if (q && q.type === 'VariableDeclarator' && q.id && q.id.name) return q.id.name;
      if (q && q.type === 'AssignmentExpression') { const l = q.left; return l.type === 'Identifier' ? l.name : ((l.property && (l.property.name || l.property.value)) || ''); }
      if (q && q.type === 'Property' && q.key) return q.key.name || q.key.value || '';
    }
    return '';
  };
  const listed = (anc, text) => { const l = CONTEXT_TEXTS.get(fnOf(anc)); return !!(l && l.has(text)); };
  const keyName = (prop) => (prop && prop.key && (prop.key.name || prop.key.value)) || '';
  const unparen = (n) => { while (n && n.type === 'ParenthesizedExpression') n = n.expression; return n; };   // the AST keeps parentheses (preserveParens)
  // the top of the '+' chain whose operand anc[i] is: [top node, its index in anc]
  const chainTop = (anc, i) => { let j = i; while (j > 0 && anc[j - 1].type === 'BinaryExpression' && anc[j - 1].operator === '+' && unparen(anc[j - 1].left) === anc[j]) j--; return [anc[j], j]; };
  // the template or concatenation whose expression a literal is (through conditions): { container, anc, before } (the static text before it)
  function holeOf(node, anc) {
    let cur = node;
    for (let i = anc.length - 2; i >= 0; i--) {
      const a = anc[i];
      if (a.type === 'ConditionalExpression' && a.test !== cur) { cur = a; continue; }
      if (a.type === 'LogicalExpression') { cur = a; continue; }
      if (a.type === 'TemplateLiteral') {
        const k = a.expressions.findIndex((x) => unparen(x) === cur); if (k < 0) return null;
        let before = ''; for (let q = 0; q <= k; q++) before += (a.quasis[q].value.cooked == null ? a.quasis[q].value.raw : a.quasis[q].value.cooked) + (q < k ? '⟦⟧' : '');
        return { container: a, anc: anc.slice(0, i + 1), before };
      }
      if (a.type === 'BinaryExpression' && a.operator === '+') {
        const [top, j] = chainTop(anc, i);
        const ops = flattenPlus(top); const k = ops.findIndex((x) => unparen(x) === cur); if (k < 0) return null;
        let before = ''; for (let q = 0; q < k; q++) before += isStr(ops[q]) ? strVal(ops[q]) : '⟦⟧';
        return { container: top, anc: anc.slice(0, j + 1), before };
      }
      return null;
    }
    return null;
  }
  // the choice a literal is one leaf of: the top of its condition chain, or a lookup table indexed where it is written (({ ... })[key])
  function groupOf(node, anc) {
    let cur = node, top = null;
    for (let i = anc.length - 2; i >= 0; i--) {
      const a = anc[i];
      if (a.type === 'ConditionalExpression' && a.test !== cur) { top = cur = a; continue; }
      if (a.type === 'LogicalExpression' && unparen(a.right) === cur) { top = cur = a; continue; }
      if (a.type === 'Property' && unparen(a.value) === cur && !top) { const o = anc[i - 1], m = anc[i - 2]; if (o && o.type === 'ObjectExpression' && m && m.type === 'MemberExpression' && unparen(m.object) === o && m.computed) return o; return null; }
      break;
    }
    if (top) {   // the value of a record's field is data a machine may read (planningApproximation: … 'none'), unless the field is a text
      const i = anc.indexOf(top), pr = anc[i - 1];
      const ob = anc[i - 2], mx = anc[i - 3], lookup = ob && ob.type === 'ObjectExpression' && mx && mx.type === 'MemberExpression' && mx.computed && unparen(mx.object) === ob;
      if (pr && pr.type === 'Property' && unparen(pr.value) === top && !lookup && !(UI_PROPS.test(keyName(pr)) || uiContext(top, anc.slice(0, i + 1)) === 'sink')) return null;
    }
    return top;
  }
  // a property listed for the named table it sits in (PROP_TEXT_CONTEXTS)
  function propTextContext(node, anc) {
    const p = anc[anc.length - 2]; if (!p || p.type !== 'Property' || p.value !== node) return false;
    const k = keyName(p);
    for (let i = anc.length - 3; i >= 0; i--) { const a = anc[i]; if (a.type === 'VariableDeclarator' && a.id && PROP_TEXT_CONTEXTS.has(a.id.name)) return PROP_TEXT_CONTEXTS.get(a.id.name).has(k); }
    const f = PROP_TEXT_CONTEXTS.get(fnOf(anc));
    return !!(f && f.has(k));
  }
  // reference lists, language names, strings already in their language; _V9339_PILOT_ILLUS_TEXTS: the listed languages' pilot-provenance
  // defaults, each in its own language, which an English source carries since D3 (english-languages.mjs) and every build rewrites
  const REF_TABLE = /(_REFS|REFERENCES|_BIB|_NOTRANSLATE|^SCOPE_LANGS|^_V9339_PILOT_ILLUS_TEXTS)$/;
  function inRefTable(anc) {
    for (const a of anc) {
      if (a.type === 'AssignmentExpression' && a.left.type === 'MemberExpression' && REF_TABLE.test(a.left.property.name || '')) return true;
      if (a.type === 'AssignmentExpression' && a.left.type === 'Identifier' && REF_TABLE.test(a.left.name)) return true;
      if (a.type === 'VariableDeclarator' && a.id.type === 'Identifier' && REF_TABLE.test(a.id.name)) return true;
    }
    return false;
  }
  // a glossary "symbol" that is a term: two or more words, one of five letters or more ("Imbalanced training", "Conformal Prediction"), or
  // one dictionary word of five letters or more and nothing else ("Sampling", "multiplicity"); never markup ("rank<sub>Holm</sub>")
  const wordySymbol = (t) => { if (/[<⟦]/.test(t)) return false; const w = realWords(t); return (w.length >= 2 && w.some((x) => x.length >= 5)) || (w.length === 1 && w[0] === t.trim() && /^[A-Za-z][a-z]{4,}$/.test(w[0])) || (w.length === 1 && w[0].length >= 5 && SYMBOL_PHRASE.test(t)); };   // "Phase I"
  function skipProp(node, anc, text) {
    if (inRefTable(anc)) return true;
    if (propTextContext(node, anc)) return false;
    // a value of a key whose strings are identifiers or search keys (glossary aliases, symbols, slugs, statuses); a glossary "symbol" of
    // two or more words is the term a person reads ("Imbalanced training", "Conformal Prediction")
    for (let i = anc.length - 2; i >= 0; i--) {
      const a = anc[i];
      if (a.type === 'Property' && a.value === anc[i + 1]) { const k = keyName(a); if (k === 'symbol' && text != null && wordySymbol(text)) return false; return SKIP_PROPS.test(k); }
      if (!/^(ArrayExpression|ConditionalExpression|LogicalExpression|BinaryExpression|TemplateLiteral)$/.test(a.type)) return false;
    }
    return false;
  }
  const isStr = (o) => (o.type === 'Literal' && typeof o.value === 'string') || (o.type === 'TemplateLiteral' && o.expressions.length === 0);
  const strVal = (o) => (o.type === 'Literal' ? o.value : o.quasis[0].value.cooked);
  function flattenPlus(node) {
    const out = [];
    const rec = (n) => { if (n.type === 'BinaryExpression' && n.operator === '+') { rec(n.left); out.push(n.right); } else out.push(n); };
    // parenthesized right operands stay whole (acorn keeps them as BinaryExpression on the right)
    rec(node.left); out.push(node.right);
    return out;
  }
  function uiContext(node, anc) {
    const p = anc[anc.length - 2]; if (!p) return false;
    if (p.type === 'Property' && p.value === node && keyName(p) === 'value') {   // _scheduleRender({ taskType: 'setText', params: { id, value } })
      const pr = anc[anc.length - 4], d = anc[anc.length - 5];
      if (pr && pr.type === 'Property' && keyName(pr) === 'params' && d && d.type === 'ObjectExpression' && d.properties.some((q) => q.type === 'Property' && keyName(q) === 'taskType' && q.value.type === 'Literal' && TEXT_TASKS.has(q.value.value))) return 'sink';
    }
    if (propTextContext(node, anc)) return 'text';
    if (p.type === 'Property' && p.value === node && keyName(p) === 'symbol' && node.type === 'Literal' && typeof node.value === 'string' && wordySymbol(node.value)) return 'text';
    if (p.type === 'Property' && p.value === node && p.key && UI_PROPS.test(p.key.name || p.key.value || '')) return TEXT_PROPS.test(p.key.name || p.key.value || '') ? 'text' : true;
    if (p.type === 'AssignmentExpression' && p.right === node && p.left.type === 'MemberExpression' && UI_SINKS.test(p.left.property.name || '')) return TEXT_SINKS.test(p.left.property.name || '') ? 'sink' : true;
    if (p.type === 'CallExpression' && p.arguments.includes(node)) { const c = p.callee; const nm = c.type === 'Identifier' ? c.name : (c.property && c.property.name) || ''; if (TERM_HELPERS.has(nm)) return p.arguments.indexOf(node) === 1 ? 'sink' : false;
      // setAttribute('aria-label', 'Decrease'), _setAttrEl(el, 'title', text): the value of a translatable attribute
      const ai = nm === 'setAttribute' ? 1 : (nm === '_setAttrEl' ? 2 : -1), an = ai > 0 ? p.arguments[ai - 1] : null;
      if (ai > 0 && p.arguments.indexOf(node) === ai && an && an.type === 'Literal' && TRANSLATABLE_ATTRS.has(an.value)) return 'sink';
      return UI_FUNCS.test(nm); }
    if (p.type === 'ArrayExpression') { const pp = anc[anc.length - 3]; return pp && pp.type === 'Property' && pp.key && UI_PROPS.test(pp.key.name || pp.key.value || ''); }
    if (p.type === 'ConditionalExpression' && p.test !== node) return uiContext(p, anc.slice(0, -1));
    if (p.type === 'LogicalExpression') return uiContext(p, anc.slice(0, -1));
    return false;
  }
  function isKeyChain(top, anc) {
    const q = anc[anc.length - 2]; if (!q) return false;
    if (q.type === 'MemberExpression' && q.property === top) return true;
    if (q.type === 'Property' && q.key === top) return true;
    if (q.type === 'BinaryExpression' && /^(===|!==|==|!=|in|instanceof)$/.test(q.operator)) return true;
    if (q.type === 'SwitchCase' && q.test === top) return true;
    if (q.type === 'AssignmentExpression' && q.right === top && q.left.type === 'MemberExpression' && CODE_SINKS.test(q.left.property.name || '')) return true;
    if ((q.type === 'CallExpression' || q.type === 'NewExpression') && q.arguments.includes(top)) {
      const c = q.callee; const nm = c.type === 'Identifier' ? c.name : (c.property && (c.property.name || c.property.value)) || '';
      if (KEY_CALLS.has(nm) || CODE_HELPERS.has(nm)) return !((nm === 'setAttribute' || nm === 'replace' || nm === 'replaceAll' || nm === 'set') && q.arguments.indexOf(top) === 1);
    }
    return false;
  }
  // the typed records of #749 (_v9339_ci(..., { pfx, note }), _v9339_put, _v9339_unbNote): their strings are matched against the printed
  // text, so they are data, whether written as an argument or inside such a helper
  function inRecordHelper(node, anc) {
    const REC = /^_v9339_(?!err$)/;   // _v9339_err(code, message): its message is prose a person reads
    if (REC.test(fnOf(anc))) return true;
    for (let i = anc.length - 2; i >= 0; i--) { const a = anc[i]; if (a.type === 'CallExpression') { const c = a.callee, nm = c.type === 'Identifier' ? c.name : ((c.property && c.property.name) || ''); if (REC.test(nm) && a.arguments.some((x) => x.start <= node.start && node.end <= x.end)) return true; } }
    return false;
  }
  function isCodeContext(node, anc) {
    const p = anc[anc.length - 2]; if (!p) return false;
    if (inRecordHelper(node, anc)) return true;
    if (p.type === 'Property' && p.key === node) return true;
    if (p.type === 'MemberExpression' && p.property === node) return true;
    if (p.type === 'ImportDeclaration' || p.type === 'ExportNamedDeclaration') return true;
    if (p.type === 'BinaryExpression' && /^(===|!==|==|!=|in|instanceof)$/.test(p.operator)) return true;
    if (p.type === 'SwitchCase' && p.test === node) return true;
    if (p.type === 'UnaryExpression') return true;
    if (p.type === 'AssignmentExpression' && p.right === node && p.left.type === 'MemberExpression' && CODE_SINKS.test(p.left.property.name || '')) return true;
    // an operand of a '+' chain that is a key as a whole (window.SCOPE[key + 'Enforce'], getElementById('row_' + i), x === 'a' + b); a
    // message built for an Error or the console keeps its pieces translatable, as before
    if (p.type === 'BinaryExpression' && p.operator === '+') { const [top, j] = chainTop(anc, anc.length - 2); return isKeyChain(top, anc.slice(0, j + 1)); }
    if ((p.type === 'CallExpression' || p.type === 'NewExpression') && p.arguments.includes(node)) {
      const c = p.callee; const nm = c.type === 'Identifier' ? c.name : (c.property && (c.property.name || c.property.value)) || '';
      if (CODE_HELPERS.has(nm) || (TERM_HELPERS.has(nm) && p.arguments.indexOf(node) === 0)) return true;
      if (nm === '_setAttrEl') { if (p.arguments.indexOf(node) !== 2) return true; const a1 = p.arguments[1]; return !(a1 && a1.type === 'Literal' && TRANSLATABLE_ATTRS.has(a1.value)); }
      if (CODE_CALLS.has(nm)) {
        // replace(x, 'text'): the second argument may be text; setAttribute('title', 'text') likewise
        if ((nm === 'replace' || nm === 'replaceAll') && p.arguments.indexOf(node) === 1) return false;
        if (nm === 'setAttribute' && p.arguments.indexOf(node) === 1) { const a0 = p.arguments[0]; return !(a0 && a0.type === 'Literal' && TRANSLATABLE_ATTRS.has(a0.value)); }
        if ((nm === 'set') && p.arguments.indexOf(node) === 1) return false;
        if ((nm === 'add' || nm === 'remove' || nm === 'toggle' || nm === 'contains') && c.object && c.object.property && c.object.property.name !== 'classList') return false;
        return true;
      }
    }
    // a string compared through a ternary or logical chain inside a comparison
    if (p.type === 'ConditionalExpression' && p.test === node) return true;
    return false;
  }

  const codeTexts = new Set();
  const codeSearches = [];  // #767: the strings and patterns the scripts search a text for (the read-back check of the formula words)
  const mtextStats = {};    // #767: what pass M kept and why it left the rest as code
  // every id, name, value, for, class token and data-* value of the page is code when a script names it
  const domKeys = new Set();
  (function keys(el) { for (const a of el.attrs || []) { if (/^(id|name|value|for|class|data-[\w-]+|aria-controls|aria-labelledby|aria-describedby)$/.test(a.name)) for (const t of String(a.value).split(/\s+/)) if (t) domKeys.add(t); } for (const k of el.childNodes || []) keys(k); })(doc);
  singleOk = (text) => { const w = realWords(text); return w.length === 1 && isDictWord(w[0]) && !domKeys.has(text.trim()); };
  visit(doc);
  // #752: the sentence each plural phrase sits in (the smallest other unit that holds it), for the translator's grammar
  for (const p of units) {
    if (p.kind !== 'plural') continue;
    let best = null;
    for (const u of units) if (u !== p && u.kind !== 'plural' && u.start <= p.start && p.end <= u.end && (!best || u.end - u.start < best.end - best.start)) best = u;
    if (best) p.sentence = best.text;
  }
  // a text that the code also compares or looks up stays English everywhere, so comparisons keep working
  for (let i = units.length - 1; i >= 0; i--) if (codeTexts.has(norm(units[i].text.replace(/<\/?g\d+>|<x\d+\/>/g, ''))) && !LISTED_TEXTS.has(norm(units[i].text))) {
    // checked by hand (CONTEXT_TEXTS), or a word inside a text's expression: translated, and listed for review
    if (units[i].listed || units[i].inHole) { hazards.push({ kind: 'translated-though-compared-elsewhere', at: units[i].start, text: units[i].text.slice(0, 120), ctx: units[i].ctx }); continue; }
    hazards.push({ kind: 'kept-english-compared', at: units[i].start, text: units[i].text.slice(0, 120) }); units.splice(i, 1);
  }

  // #767: an mtext unit inside a text unit's own text (a whole <math> formula is one code of an HTML string) is left to that unit, which
  // keeps the formula as it is; inside one of its expressions it nests as any unit does
  for (let i = units.length - 1; i >= 0; i--) {
    const u = units[i];
    if (u.leaf) { delete u.leaf; if (units.some((h) => h !== u && h.start === u.start && h.end === u.end)) { units.splice(i, 1); continue; } continue; }
    if (u.kind !== 'mtext') continue;
    const host = units.find((h) => h !== u && h.kind !== 'mtext' && h.start <= u.start && u.end <= h.end && !(h.holes || []).some((x) => x[0] <= u.start && u.end <= x[1]));
    const cross = units.find((h) => h !== u && ((h.start < u.start && u.start < h.end && h.end < u.end) || (u.start < h.start && h.start < u.end && u.end < h.end)));
    // a helper's argument the passes above already made a text unit (mt('model-based false-positive rate')): that unit translates it
    if (host && u.viaHelper) { units.splice(i, 1); mtextStats['helper-argument-already-a-unit'] = (mtextStats['helper-argument-already-a-unit'] || 0) + 1; continue; }
    if (host || cross) { hazards.push({ kind: host ? 'mtext-in-text-unit' : 'mtext-crossing', at: u.start, text: u.text.slice(0, 120) }); units.splice(i, 1); mtextStats.dropped = (mtextStats.dropped || 0) + 1; }
    delete u.viaHelper;
  }
  // #767: code that reads a formula's words back: a code string or a regular expression that holds two or more words of a translated
  // <mtext> text (a translated page would no longer find them); the English source must decide by a key, not by the words
  if (withHazards) {
    const wordsOf = (t) => (t.replace(/⟦\d+⟧/g, ' ').replace(/&#160;|&nbsp;/g, ' ').match(/[A-Za-z][A-Za-z'’-]+/g) || []);
    for (const u of units) {
      if (u.kind !== 'mtext') continue;
      const w = wordsOf(u.text); if (w.length < 3) continue;
      for (let k = 0; k + 2 < w.length; k++) { const tri = w[k] + ' ' + w[k + 1] + ' ' + w[k + 2]; const hit = codeSearches.find((c) => c.t.includes(tri)); if (hit) { hazards.push({ kind: 'formula-words-read-back', at: u.start, text: u.text.slice(0, 120), code: hit.t.slice(0, 160), codeAt: hit.at }); break; } }
    }
    hazards.push({ kind: 'mtext-stats', stats: mtextStats });
  }
  // nested units (an attribute inside an html run, a literal inside a concatenation hole) are rendered by their parent
  units.sort((a, b) => a.start - b.start || b.end - a.end);
  for (const u of units) { u.key = keyOf(u.text); }
  // a unit built over an unclosed inline element follows the browser's repaired tree, not the source: its range then cuts through the
  // markup after it (the manual's table of contents lost its nested lists this way, 2026-12-18). Refuse rather than build it.
  if (malformed.length) throw new Error('extractUnits: inline element(s) without an end tag; close them in the source: ' + malformed.slice(0, 8).map((m) => '<' + m.tag + '> at line ' + m.line + ': ' + m.text).join(' | '));
  return { units, hazards };
}

// Render the source with translations applied. get(unit) returns the translated coded text, or null to keep English.
export function renderSource(src, units, get, { onMissing } = {}) {
  // edits must nest or be disjoint; build a forest
  const sorted = [...units].sort((a, b) => a.start - b.start || b.end - a.end);
  const roots = []; const stack = [];
  for (const u of sorted) {
    u.children = [];
    while (stack.length && stack[stack.length - 1].end <= u.start) stack.pop();
    if (stack.length && u.end <= stack[stack.length - 1].end) stack[stack.length - 1].children.push(u);
    else if (stack.length && u.start < stack[stack.length - 1].end) { throw new Error('Crossing translation ranges at ' + u.start); }
    else roots.push(u);
    stack.push(u);
  }
  const renderRange = (s, e, list) => {
    let out = '', pos = s;
    for (const u of list) {
      if (u.start < s || u.end > e || u.overlap) continue;
      out += src.slice(pos, u.start) + renderUnit(u);
      pos = u.end;
    }
    return out + src.slice(pos, e);
  };
  const sub = (u, s, e) => renderRange(s, e, u.children.filter((c) => c.start >= s && c.end <= e));
  function renderUnit(u) {
    const tr = get(u);
    if (tr == null) { if (onMissing) onMissing(u); return sub(u, u.start, u.end); }
    if (u.kind === 'css') return tr.replace(/\\/g, '\\\\').replace(new RegExp(u.quote, 'g'), '\\' + u.quote);
    if (u.kind === 'mtext') return renderMtext(u, tr, sub, escapeFor);   // #767: the text inside an <mtext>, in place
    if (u.kind === 'plural') {   // #752: the site's own pair (the fallback where the page's table has no entry), then the key into that table
      const P = parsePlural(tr); if (!P) throw new Error('Not a plural message for ' + u.key + ': ' + String(tr).slice(0, 120));
      const back = (t) => "'" + escapeFor("'", expandTags(t, u.codes || {}).replace(/⟦(\d+)⟧/g, '{$1}')) + "'";
      const one = P.forms[u.exact ? '=1' : 'one'] != null ? P.forms[u.exact ? '=1' : 'one'] : P.forms.other;
      return back(one) + ', ' + back(P.forms.other) + ", '" + (u.tableKey || u.key) + "'";
    }
    if (u.kind === 'attr') {
      const q = u.quote || '"';
      return tr.replace(/&/g, (m, i) => (/^&[#\w]+;/.test(tr.slice(i)) ? '&' : '&amp;')).replace(new RegExp(q, 'g'), q === '"' ? '&quot;' : '&#39;');
    }
    if (u.kind === 'html') {
      return tr.replace(/<(\/?)(g\d+)>|<(x\d+)\/>/g, (all, slash, g, x) => {
        const c = u.codes[x || g]; if (!c) return all;
        if (x) return sub(u, c.range[0], c.range[1]);
        if (slash) return c.close ? src.slice(c.close[0], c.close[1]) : '';
        return sub(u, c.open[0], c.open[1]);
      });
    }
    // js
    const expanded = expandTags(tr, u.codes || {});
    if (u.lit === 'json') return JSON.stringify(expanded).slice(1, -1);
    const holes = u.holes || [];
    if (!holes.length && u.lit !== 'concat') {
      const q = u.lit === '`' ? '`' : u.lit;
      return q + escapeFor(q, expanded) + q;
    }
    // Evaluate AND coerce each expression once, in source order, before
    // rearranging the resulting strings. Translation must not reorder effects.
    const values = holes.map((h) => {
      const expression = sub(u, h[0], h[1]);
      return u.lit === 'concat' ? "('' + (" + expression + '))'
        : '`' + '${(' + expression + ')}' + '`';
    });
    const out = expanded.split(/(⟦\d+⟧)/).map((piece) => {
      const m = /^⟦(\d+)⟧$/.exec(piece);
      if (!m) return escapeFor('`', piece);
      if (!holes[+m[1]]) throw new Error('Unknown expression placeholder ' + piece);
      return '${__scopeTextArgs[' + (+m[1]) + ']}';
    }).join('');
    return '((...__scopeTextArgs) => `' + out + '`)(' + values.join(',') + ')';
  }
  return renderRange(0, src.length, roots);
}
