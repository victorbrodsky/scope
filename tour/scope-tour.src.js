/*!
 * scope-tour.js: guided product tour for the S.C.O.P.E. calculator.
 * scope-fix:tour-notice (#755 Part A): the notice "Audio content is not available." when the narration cannot be played.
 * No dependencies. Load it next to the calculator's index.html; it reveals the hidden
 * #scopeTourBtn ("Show me!") button and runs the tour when that button is pressed.
 *
 *   Text:  scope-tour.json (same folder). Edit titles, texts and order there. A built-in copy of the
 *          same text below is used only if the JSON cannot be loaded.
 *   Audio: scope-tour.m4a (fallback scope-tour.mp3): one narration file, played segment by
 *          segment using the start/end times in scope-tour.json → audio.segments.
 *
 *   Languages (#748): on a page whose <html lang> names another language (or with data-tour-lang on this
 *          script element) the text is scope-tour.<lang>.json (scope-tour.<lang>.js in a calculator opened as
 *          a file), which names its own audio under <lang>/; scope-tour.json (English) is the fallback.
 *
 * Public API: window.ScopeTour.open() (show the start dialog), .start('auto'|'manual'), .stop(), .lang().
 *   #755: when the narration cannot be played (its files missing or undecodable, playback refused, a clip
 *          failing later), a narrated tour goes on silently on its timed path and says so for 2 seconds
 *          (ui.audioUnavailable, "Audio content is not available."; once per tour, again only after the narration worked since).
 * scope-fix:tour-audio-followups (#771, #772): the tooltip's sound button stays while any narration can play (the per-stop clips when
 *          the combined file is missing); a stop waits at most 3 s for narration still on its way, which then starts late,
 *          and takes that wait off its timed length (never a second full wait).
 *
 * 93.40: stop 50 "Choose your language" lights the language selector (#langBtn), opens its panel (#langPanel) with the page's
 *        own button and closes it again; skipped where the page shows no language button (a page that reaches no other language).
 *
 *   Language menu: the start dialog lists the languages the calculator reaches (window.ScopeLanguages, from the language
 *          selector; none without it) and opens the chosen one on the same dialog (?tour kept).
 *
 * The tour never changes the calculator's code paths: it uses the page's own controls and its
 * exported helpers (applyPreset, _v9253_collectValueSet / _v9253_applyValueSet, showGlossaryTooltip),
 * and it restores the visitor's own inputs when it ends.
 */
(function () {
  'use strict';
  if (window.ScopeTour) return;

  const SCRIPT_BASE = (function () {
    try {
      const s = (document.currentScript && document.currentScript.src) ||
        (function () { const all = document.getElementsByTagName('script'); for (let i = all.length - 1; i >= 0; i--) { if (/scope-tour\.js(\?|#|$)/.test(all[i].src || '')) return all[i].src; } return ''; })();
      return s ? s.replace(/[^/]*([?#].*)?$/, '') : '';
    } catch (e) { return ''; }
  })();
  const ASSET = (name) => SCRIPT_BASE + name;
  const LOCAL = (function () { try { return location.protocol === 'file:'; } catch (e) { return false; } })();
  const TOUR_LANG = (function () {
    try {
      const s = document.currentScript;
      let v = (s && s.getAttribute && s.getAttribute('data-tour-lang')) || document.documentElement.getAttribute('lang') || 'en';
      v = String(v).trim().toLowerCase().split(/[-_]/)[0];
      if (v === 'nb' || v === 'nn') v = 'no';
      return /^[a-z]{2,3}$/.test(v) ? v : 'en';
    } catch (e) { return 'en'; }
  })();

  const DEFAULT_CONTENT = {
 "version": 1,
 "demoPreset": "autonomous-lab-ai-fda-clearance-prostate-01-validation",
 "modal": {
  "title": "Take the tour",
  "intro": "A guided look at S.C.O.P.E., from picking a preset to reading, defending and sharing your results. It takes just under five minutes.",
  "autoLabel": "Play the narrated tour",
  "autoHint": "Sit back. It moves along by itself, with voice narration.",
  "manualLabel": "Step through it myself",
  "manualHint": "No narration. Use Next and Back at your own pace.",
  "soundOn": "Narration sound: on",
  "soundOff": "Narration sound: off",
  "note": "Leave at any time with the ✕ button, the Esc key, or a click on the darkened page. The tour loads a sample preset and puts your own settings back when it ends.",
  "keys": "Keyboard: [[→]] next stop, [[←]] back, [[Esc]] leave. Page Down and Page Up work too.",
  "loadingAudio": "Loading narration…",
  "language": "Language"
 },
 "ui": {
  "next": "Next",
  "back": "Back",
  "finish": "Finish",
  "close": "Exit the tour",
  "pause": "Pause",
  "play": "Resume",
  "mute": "Mute narration",
  "unmute": "Turn narration on",
  "stepOf": "{n} of {total}",
  "audioUnavailable": "Audio content is not available."
 },
 "steps": {
  "welcome": {
   "title": "Welcome to S.C.O.P.E.",
   "text": "S.C.O.P.E. works out how many samples a pathology-AI study needs (to train, validate, verify or monitor a model) and shows the math behind every answer. It works on phones, tablets and desktops.",
   "narration": "[warmly] Welcome to SCOPE! It tells you how many samples your pathology AI study needs, on any device. Let's take a quick tour."
  },
  "preset": {
   "title": "Start with a preset",
   "text": "Type a marker or scenario (HER2, Gleason, prognosis…) and pick a preset. It fills in every field with values from the published literature and cites its sources. For this tour we load a prostate-cancer validation study.",
   "tip": {
    "label": "AI developers",
    "text": "A preset is a defensible starting point. Adjust from there."
   },
   "narration": "Start with a preset: type a marker, like her two, and pick a scenario. Every field fills in with cited values."
  },
  "shyPreset": {
   "title": "Presets follow you",
   "text": "Once you scroll down, this slim bar appears at the top. Its menu switches presets from anywhere on the page.",
   "narration": "Scroll down, and this bar keeps presets one tap away."
  },
  "phase": {
   "title": "Phase",
   "text": "Where is the AI in its life? **Training** or **fine-tuning** a model, **validating** it before clinical use, or **verifying** a manufacturer's claim in your own lab.",
   "tip": {
    "label": "Pathologists",
    "text": "Checking a vendor's AI in your lab? Choose Verification: SaMD for software, IVD for a test kit."
   },
   "narration": "Study design starts with the phase: are you training, validating, or verifying an AI?"
  },
  "mode": {
   "title": "Mode",
   "text": "What the AI does. **Autonomous**: it issues results on its own. **Assistive**: a pathologist reads every case with its help. **Hybrid**: some cases go each way.",
   "narration": "Mode: does the AI work alone, assist a pathologist, or both?"
  },
  "timing": {
   "title": "Timing",
   "text": "A first-time deployment, or ongoing monitoring after launch: periodic re-tests, or continuous case-by-case checks that catch performance drift.",
   "narration": "Timing: first deployment, or ongoing monitoring to catch drift."
  },
  "style": {
   "title": "Statistical style",
   "text": "**FDA-style** asks “Can we prove it is good enough?” (a test against a performance goal). **CAP-style** asks “How precisely can we measure it?” (a confidence-interval estimate).",
   "narration": "FDA style asks, is it good enough? CAP style asks, how precisely can we measure it?"
  },
  "outcome": {
   "title": "Output type",
   "text": "What the AI produces: one diagnosis, several labels, an ordered grade, a continuous score, or a time-to-event (survival) prediction.",
   "narration": "Output type: what the AI produces, from a diagnosis to a survival prediction."
  },
  "sampling": {
   "title": "Sampling design",
   "text": "**Enriched**: deliberately collect extra rare cases. **Natural**: take cases at their real-world frequency. Natural sampling is simpler, but usually needs far more cases.",
   "narration": "Sampling: enrich with rare cases, or take cases as they naturally come."
  },
  "perfMetric": {
   "title": "Performance metric",
   "text": "The yardstick the study is judged by: sensitivity and specificity, balanced accuracy, F1, AUROC and more. This preset uses AUROC.",
   "narration": "Then, the metric your study is judged by…"
  },
  "multTest": {
   "title": "Multiple-testing correction",
   "text": "Testing several claims at once raises the odds of a lucky false positive. A correction keeps the overall error rate where you set it.",
   "narration": "and a correction, shown when applicable, for testing several claims at once."
  },
  "inputs": {
   "title": "§02 · Input parameters",
   "text": "Only the fields your study design uses are shown. They appear and disappear as the design changes. **Reset** restores the preset's values.",
   "tip": {
    "label": "Biostatisticians",
    "text": "α, power, margins and variance inputs map to the standard quantities, and every method is cited."
   },
   "narration": "Input parameters: only the fields your design needs appear."
  },
  "power": {
   "title": "Power",
   "text": "The chance your study succeeds if the AI really performs as expected. 0.90 means a 90% chance. More power needs more samples.",
   "narration": "Power is your study's chance of success. More power means more samples."
  },
  "margin": {
   "title": "Performance-goal margin",
   "text": "How much worse than the benchmark you would still accept (for an AUROC endpoint, the floor AUROC₀ below the anticipated AUROC₁). A tighter (smaller) margin makes a stronger claim and needs more samples.",
   "narration": "The margin is how much worse than the benchmark you'd accept. Tighter margins need more samples."
  },
  "help": {
   "title": "Definitions on demand",
   "text": "Hover over or tap any **?** (or a symbol such as 1 − β) to open its glossary definition. Tap again, or anywhere else, to close it.",
   "narration": "Hover or tap any question mark for a definition."
  },
  "stepper": {
   "title": "Steppers, ranges & checks",
   "text": "Type a value or use **−** and **+**. The note below explains the field and shows its allowed range. Out-of-range entries are kept but flagged, and no result appears until they are fixed.",
   "narration": "Type a value, or use plus and minus. Out-of-range values are flagged, never silently changed."
  },
  "table": {
   "title": "Per-class table",
   "text": "One row per class, label, grade, bin or risk stratum. Name each row and set its prevalence and per-row targets. The title adapts: per-class, per-label, per-ordinal, per-bin or per-stratum.",
   "tip": {
    "label": "Biostatisticians new to pathology",
    "text": "This is the case mix: the familiar prevalence and stratum-weight inputs."
   },
   "narration": "This table sets per-class values, like each class's prevalence."
  },
  "coverage": {
   "title": "Coverage & Q",
   "text": "A coverage below 1 lets the AI skip cases it is unsure about. More columns then appear: margin of error, target accuracy, and **Q**, the share of cases a person re-checks. In Hybrid mode, Q is the share routed to a pathologist.",
   "narration": "Lower coverage, and more columns appear, like Q, the share of cases a person rechecks."
  },
  "uiConfig": {
   "title": "§03 · Uncertainty intervals",
   "text": "Every result comes with a range. Here, advanced users set how uncertain each input is. S.C.O.P.E. then re-runs the calculation hundreds of times to see how far the answer could move.",
   "narration": "Every result comes with a range. Here, experts can tune the uncertainty behind it."
  },
  "stickyBar": {
   "title": "Results stay in view",
   "text": "This bar keeps the key numbers on screen while you change the design or inputs. Tap it to jump to the full results.",
   "narration": "This bar keeps your key numbers in view while you adjust."
  },
  "perClassMin": {
   "title": "§04 · Results: per-class minimum",
   "text": "Results update the moment anything changes. The **per-class minimum** is the fewest cases each class needs for the statistics to hold.",
   "narration": "Results update instantly. The per-class minimum is the fewest cases each class needs…"
  },
  "totalCohort": {
   "title": "Total cohort & its range",
   "text": "The number to plan around: all classes combined, after real-world losses such as dropouts. The **95% UI** range shows how far it could move if your assumptions are off. Its mark shows how it was computed (✓ exact, ~ quick estimate, = simulation).",
   "narration": "and the total cohort is the number to plan around. The range below shows how much it could shift."
  },
  "opPoint": {
   "title": "Operating-point summary",
   "text": "Sensitivity, specificity and prevalence together pin down every other classic metric (PPV, NPV, F1, MCC and more). Each card shows its formula and confidence interval.",
   "narration": "The operating-point summary translates your targets into other familiar metrics."
  },
  "activeFormula": {
   "title": "Active formula",
   "text": "The exact calculation being run, step by step, in plain text.",
   "tip": {
    "label": "Methods reviewers",
    "text": "Every number on the cards can be traced from here."
   },
   "narration": "SCOPE always shows its work: here's the exact formula…"
  },
  "semantic": {
   "title": "Semantic formula",
   "text": "The same math, typeset with meaningful symbols so it reads like a textbook equation.",
   "narration": "the same math in clear symbols…"
  },
  "semanticValues": {
   "title": "Semantic formula with current values",
   "text": "Your numbers plugged in, ending at the exact value on the result card, so anyone can check it.",
   "narration": "and with your numbers plugged in."
  },
  "methodsFields": {
   "title": "§05 · Justification & methods",
   "text": "Optionally add your system's name, the reference standard and whether this is the primary endpoint. These only change the wording, never the numbers.",
   "narration": "Next, SCOPE drafts your methods paragraph…"
  },
  "methodsOut": {
   "title": "Your draft paragraph",
   "text": "A ready-to-review sample-size justification for a protocol or paper. The copy button copies it, with its references, to the clipboard.",
   "narration": "ready to review, and copy in one click."
  },
  "limited": {
   "title": "§06 · Limited-sample scenario",
   "text": "Have fewer samples than recommended? Enter what you actually have, and S.C.O.P.E. works backward to show what you can still claim.",
   "narration": "Have fewer cases? This section works backward from what you have."
  },
  "shortfall": {
   "title": "Enter what you have",
   "text": "We just cut this class's **Available** count in half. The card now flags the shortfall and explains in plain words which claim is still defensible.",
   "narration": "Let's halve this class's count. The card flags the shortfall, and explains what you can still claim."
  },
  "slider": {
   "title": "Margin ↔ power trade-off",
   "text": "With fewer samples, something has to give. The slider shows the margin you can claim (δ) and the power that comes with it.",
   "narration": "This slider trades the margin you can claim against power."
  },
  "sliderMove": {
   "title": "Trade a little power",
   "text": "Accept **80%** power instead of 90% and watch δ shrink: with the same samples, you can claim a tighter margin.",
   "narration": "Accept eighty percent power instead of ninety… and watch the margin tighten."
  },
  "glossary": {
   "title": "§07 · Glossary",
   "text": "Hundreds of terms, each explained in plain language. Expand them all, or open just the one you need.",
   "tip": {
    "label": "Students & newcomers",
    "text": "New to statistics? Start here and with the ? icons."
   },
   "narration": "The glossary explains hundreds of terms in plain language."
  },
  "glossEntry": {
   "title": "Inside an entry",
   "text": "Entries follow one pattern: **What it is**, why it matters (or why the default works), its **effect on n** (the sample size), and **Read more** with a source link.",
   "narration": "Each entry covers what it is, why it matters, its effect on sample size, and where to read more."
  },
  "patients": {
   "title": "§08 · A note for patients",
   "text": "A plain-language explanation of why study size matters to the people whose care these AI tools affect.",
   "narration": "There's even a note for patients, on why these numbers matter."
  },
  "references": {
   "title": "§09 · References",
   "text": "Over 450 numbered references, each followed by a link to the source (PubMed, DOI or publisher).",
   "narration": "Over four hundred fifty references, each linked to its source, back every method."
  },
  "safety": {
   "title": "§10 · Safety notice",
   "text": "S.C.O.P.E. is a planning aid. It does not replace review by a biostatistician, regulatory expert or laboratory director. Read this before relying on a result.",
   "narration": "And remember: SCOPE supports planning, but doesn't replace a biostatistician's review."
  },
  "backTop": {
   "title": "Back to the top",
   "text": "Use this button, or tap **S.C.O.P.E.** in the top bar from anywhere, to return to the top of the page.",
   "narration": "To jump back up, use this button… or tap SCOPE in the top bar, from anywhere."
  },
  "unitSave": {
   "title": "Diagnostic unit & save/load",
   "text": "The **diagnostic unit** sets what one sample means (part, slide, patch, cell, patient…). Presets pick the unit that fits the study. Beside it, **download** your whole setup as a file, or **upload** one to restore it.",
   "narration": "The diagnostic unit sets what one sample means. Beside it, save your setup to a file, or load one."
  },
  "releaseNotes": {
   "title": "Release notes",
   "text": "Every version, newest first, with tagged fixes and features. The notes are large, so they load only when you open them and fold away with one click.",
   "narration": "Release notes list every version, newest first, loading only when opened."
  },
  "annotations": {
   "title": "Hide or show explanations",
   "text": "This button hides most explanatory text for a compact view of just inputs and results. Tap it again to bring the explanations back.",
   "narration": "This button hides the explanations for a compact view, and brings them back."
  },
  "toc": {
   "title": "Table of contents",
   "text": "The menu button opens this panel. Jump straight to any section; collapsed sections open automatically.",
   "narration": "The menu opens the table of contents."
  },
  "readability": {
   "title": "Readability mode",
   "text": "Larger, higher-contrast text. It switches on automatically on phones. On bigger screens, turn it off to fit more on the page.",
   "narration": "Readability mode enlarges text. It's on automatically on phones; turn it off on big screens to see more."
  },
  "liveCi": {
   "title": "Live confidence intervals",
   "text": "When on, the simulated ranges under each result keep updating in the background as you edit. Turn it off for snappier editing on slower devices.",
   "narration": "/laɪv/ intervals keep the ranges updating as you work."
  },
  "tocSaveLoad": {
   "title": "Save & load, here too",
   "text": "The same download and upload buttons. A setup is saved as a small, checksummed **JSON** file that records every input and the results.",
   "narration": "Save and load are here too, as a small JSON file."
  },
  "shareLink": {
   "title": "Share a link",
   "text": "Copies a link that rebuilds this exact setup. Paste it into an email, chat or text message.",
   "tip": {
    "label": "Regulators",
    "text": "Open a submitter's link or value-set file and confirm the same cohort and interval."
   },
   "narration": "Copy a link to your exact setup, for an email, chat, or text."
  },
  "manual": {
   "title": "User manual",
   "text": "The full manual opens in a new tab, with reading paths for students, pathologists, AI developers, biostatisticians and regulators.",
   "narration": "The manual has reading paths for every role, from pathologist to regulator."
  },
  "sharePreview": {
   "title": "Review before you share",
   "text": "Lists exactly which values a shared link will carry, and copies that link too.",
   "narration": "And you can preview exactly what a shared link contains."
  },
  "addToAi": {
   "title": "Add to my AI assistant",
   "text": "Use Claude, ChatGPT, Gemini, Copilot, or another AI assistant? **Add to my AI assistant** shows how to connect S.C.O.P.E. to it in a few steps. No sign-in needed, and every number your assistant reports comes from this calculator.",
   "narration": "One more thing: add SCOPE to your AI assistant, like Claude or ChatGPT, so its numbers come straight from this calculator."
  },
  "language": {
   "title": "Choose your language",
   "text": "Open the calculator in another language. Your plan comes with you: the same inputs, in the language you choose.",
   "narration": "You can also switch languages, right up here."
  },
  "finish": {
   "title": "You're all set!",
   "text": "Replay the tour any time with **Show me!**. Now pick a preset and explore. Every number updates as you go.",
   "narration": "[excited] That's the tour! Replay it any time with Show me. Now pick a preset, and explore!"
  }
 },
 "audio": {
  "sources": [
   {
    "src": "scope-tour.m4a?v=ab0666d412",
    "type": "audio/mp4; codecs=\"mp4a.40.2\""
   },
   {
    "src": "scope-tour.mp3?v=4f2a98557a",
    "type": "audio/mpeg"
   }
  ],
  "voice": "ElevenLabs voice lxYfHSkYm1EzQzGhdbfc, model eleven_v4",
  "segments": {
   "welcome": [
    0.12,
    7.947
   ],
   "preset": [
    8.467,
    16.435
   ],
   "shyPreset": [
    16.955,
    20.914
   ],
   "phase": [
    21.434,
    27.646
   ],
   "mode": [
    28.166,
    33.226
   ],
   "timing": [
    33.746,
    38.643
   ],
   "style": [
    39.163,
    46.635
   ],
   "outcome": [
    47.155,
    53.055
   ],
   "sampling": [
    53.575,
    59.214
   ],
   "perfMetric": [
    59.734,
    62.646
   ],
   "multTest": [
    63.166,
    67.927
   ],
   "inputs": [
    68.447,
    72.703
   ],
   "power": [
    73.223,
    78.493
   ],
   "margin": [
    79.013,
    85.173
   ],
   "help": [
    85.693,
    88.86
   ],
   "stepper": [
    89.38,
    96.831
   ],
   "table": [
    97.351,
    101.826
   ],
   "coverage": [
    102.346,
    108.658
   ],
   "uiConfig": [
    109.178,
    115.052
   ],
   "stickyBar": [
    115.572,
    118.887
   ],
   "perClassMin": [
    119.407,
    125.702
   ],
   "totalCohort": [
    126.222,
    132.385
   ],
   "opPoint": [
    132.905,
    137.716
   ],
   "activeFormula": [
    138.236,
    141.906
   ],
   "semantic": [
    142.426,
    144.817
   ],
   "semanticValues": [
    145.337,
    147.325
   ],
   "methodsFields": [
    147.845,
    150.848
   ],
   "methodsOut": [
    151.368,
    154.432
   ],
   "limited": [
    154.952,
    159.419
   ],
   "shortfall": [
    159.939,
    166.126
   ],
   "slider": [
    166.646,
    170.22
   ],
   "sliderMove": [
    170.74,
    175.65
   ],
   "glossary": [
    176.17,
    180.026
   ],
   "glossEntry": [
    180.546,
    187.084
   ],
   "patients": [
    187.604,
    191.321
   ],
   "references": [
    191.841,
    197.493
   ],
   "safety": [
    198.013,
    204.025
   ],
   "backTop": [
    204.545,
    210.46
   ],
   "unitSave": [
    210.98,
    218.22
   ],
   "releaseNotes": [
    218.74,
    224.038
   ],
   "annotations": [
    224.558,
    229.324
   ],
   "toc": [
    229.844,
    232.331
   ],
   "readability": [
    232.851,
    240.315
   ],
   "liveCi": [
    240.835,
    244.159
   ],
   "tocSaveLoad": [
    244.679,
    248.539
   ],
   "shareLink": [
    249.059,
    253.662
   ],
   "manual": [
    254.182,
    259.208
   ],
   "sharePreview": [
    259.728,
    263.139
   ],
   "addToAi": [
    263.659,
    272.187
   ],
   "language": [
    272.707,
    275.669
   ],
   "finish": [
    276.189,
    281.899
   ]
  },
  "totalSeconds": 282.3
 }
};

  const doc = document;
  const $ = (sel, root) => { try { return (root || doc).querySelector(sel); } catch (e) { return null; } };
  const $$ = (sel, root) => { try { return Array.from((root || doc).querySelectorAll(sel)); } catch (e) { return []; } };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const reducedMotion = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const words = s => {
    const t = String(s || '').replace(/\[[^\]]*\]/g, ' ');
    const n = t.split(/\s+/).filter(Boolean).length;
    const cjk = (t.match(/[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/g) || []).length, th = (t.match(/[\u0e00-\u0e7f]/g) || []).length;
    return n + Math.round(cjk * 0.6 + th * 0.2);
  };
  const vw = () => doc.documentElement.clientWidth || window.innerWidth;
  const vh = () => window.innerHeight || doc.documentElement.clientHeight;
  const isPhone = () => vw() < 600 || (vw() > vh() && vh() < 600);

  function isShown(el) {
    if (!el || !el.isConnected) return false;
    if (el.closest('[hidden]')) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function resolve(spec) {
    if (!spec) return [];
    if (Array.isArray(spec)) return spec.reduce((a, s) => a.concat(resolve(s)), []);
    if (typeof spec === 'function') { try { return resolve(spec()); } catch (e) { return []; } }
    if (spec instanceof Element) return isShown(spec) ? [spec] : [];
    return $$(spec).filter(isShown);
  }
  function rectOf(el) {
    const r = el.getBoundingClientRect();
    const y = (el.tagName === 'INPUT' && el.type === 'range' && isPhone()) ? Math.max(0, (26 - r.height) / 2) : 0;
    return { left: r.left, top: r.top - y, right: r.right, bottom: r.bottom + y, width: r.width, height: r.height + 2 * y };
  }
  function unionRects(rs) {
    if (!rs.length) return null;
    const u = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
    rs.forEach(r => { u.left = Math.min(u.left, r.left); u.top = Math.min(u.top, r.top); u.right = Math.max(u.right, r.right); u.bottom = Math.max(u.bottom, r.bottom); });
    u.width = u.right - u.left; u.height = u.bottom - u.top; return u;
  }
  function pad(r, p) { return { left: r.left - p, top: r.top - p, right: r.right + p, bottom: r.bottom + p, width: r.width + 2 * p, height: r.height + 2 * p }; }
  function tipBeside() { const a = tipEl && $('.arrow', tipEl); return !!(a && !a.hidden && (a.classList.contains('left') || a.classList.contains('right'))); }
  function clipToViewport(r) {
    const W = vw(), H = vh();
    const c = { left: clamp(r.left, -4, W + 4), top: clamp(r.top, -4, H + 4), right: clamp(r.right, -4, W + 4), bottom: clamp(r.bottom, -4, H + 4) };
    c.width = Math.max(0, c.right - c.left); c.height = Math.max(0, c.bottom - c.top); return c;
  }
  function isFixedEl(el) {
    for (let n = el; n && n !== doc.body && n !== doc.documentElement; n = n.parentElement) {
      const p = getComputedStyle(n).position; if (p === 'fixed' || p === 'sticky') return true;
    }
    return false;
  }
  function fire(el, type) { if (el) el.dispatchEvent(new Event(type, { bubbles: true })); }
  function setValue(el, v) { if (!el) return; el.value = String(v); fire(el, 'input'); fire(el, 'change'); }
  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  let CONTENT = DEFAULT_CONTENT;
  let contentPromise = null;
  let jsonOk = false;
  function loadContent() {
    if (contentPromise) return contentPromise;
    if (LOCAL) return (contentPromise = TOUR_LANG === 'en' ? Promise.resolve(CONTENT) : loadLocalLang());
    const getJson = name => fetch(ASSET(name), { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null));
    const valid = j => !!(j && j.steps && typeof j.steps === 'object');
    const first = TOUR_LANG === 'en' ? getJson('scope-tour.json')
      : getJson('scope-tour.' + TOUR_LANG + '.json').catch(() => null).then(j => (valid(j) ? j : getJson('scope-tour.json')));
    contentPromise = first
      .then(j => { if (valid(j)) { CONTENT = mergeContent(DEFAULT_CONTENT, j); jsonOk = true; } return CONTENT; })
      .catch(() => CONTENT);
    return contentPromise;
  }
  function loadLocalLang() {
    return new Promise(res => {
      let done = false;
      const fin = () => {
        if (done) return; done = true;
        const j = window.ScopeTourContent && window.ScopeTourContent[TOUR_LANG];
        if (j && j.steps && typeof j.steps === 'object') CONTENT = mergeContent(DEFAULT_CONTENT, j);
        res(CONTENT);
      };
      try {
        const s = doc.createElement('script'); s.src = ASSET('scope-tour.' + TOUR_LANG + '.js'); s.async = true;
        s.onload = fin; s.onerror = fin; (doc.head || doc.body).appendChild(s); setTimeout(fin, 8000);
      } catch (e) { fin(); }
    });
  }
  function mergeContent(base, j) {
    const out = Object.assign({}, base, j);
    out.modal = Object.assign({}, base.modal, j.modal || {});
    out.ui = Object.assign({}, base.ui, j.ui || {});
    out.audio = Object.assign({}, base.audio, j.audio || {});
    out.steps = j.steps;
    return out;
  }
  const T = (k) => (CONTENT.ui && CONTENT.ui[k]) || (DEFAULT_CONTENT.ui[k]) || k;
  const pageMatch = (k, dflt) => { const m = CONTENT.pageMatch; return (m && typeof m[k] === 'string' && m[k]) || dflt; };

  const Narration = {
    el: null, src: null, blobUrl: null, fetching: null, available: null, segs: {},
    rafId: 0, current: null, tried: [],
    segBlobs: {}, segFetching: null, segErrored: false, muted: false,
    combined: null, segFail: {}, segDone: false, clipErr: 0, clipOk: false, spentMs: 0,
    candidates() {
      const probe = doc.createElement('audio');
      return ((CONTENT.audio && CONTENT.audio.sources) || [])
        .filter(s => s && s.src && (!s.type || probe.canPlayType(s.type)))
        .map(s => ({ src: ASSET(s.src), type: s.type }));
    },
    ensureEl() {
      if (this.el) return this.el;
      const a = new Audio(); a.preload = 'auto'; a.setAttribute('playsinline', '');
      this.el = a; return a;
    },
    verify(a) {
      return new Promise(res => {
        if (a.readyState >= 1 && !a.error) return res(true);
        let done = false;
        const fin = ok => { if (done) return; done = true; a.removeEventListener('loadedmetadata', okH); a.removeEventListener('error', errH); res(ok); };
        const okH = () => fin(true), errH = () => fin(false);
        a.addEventListener('loadedmetadata', okH); a.addEventListener('error', errH);
        setTimeout(() => fin(a.readyState >= 1 && !a.error), 10000);
      });
    },
    preload() {
      if (this.fetching) return this.fetching;
      this.segs = (CONTENT.audio && CONTENT.audio.segments) || {};
      const list = this.candidates();
      if (!Object.keys(this.segs).length || !list.length) { this.noCombined(); return (this.fetching = Promise.resolve(false)); }
      const conn = navigator.connection || {};
      const lite = !!(conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''));
      const self = this;
      const tryAt = i => {
        if (i >= list.length) return Promise.resolve(self.noCombined());
        const src = list[i].src;
        return (LOCAL ? Promise.resolve({ ok: true, local: true }) : fetch(src, { cache: 'force-cache' })).then(r => {
          if (r.local) return src;
          if (!r.ok) throw new Error('HTTP ' + r.status);
          if (lite) { try { r.body && r.body.cancel && r.body.cancel(); } catch (e) {} return src; }
          return r.blob().then(b => URL.createObjectURL(list[i].type ? new Blob([b], { type: String(list[i].type).split(';')[0].trim() }) : b));
        }).then(url => {
          const a = self.ensureEl();
          if (self.blobUrl && self.blobUrl !== url) { try { URL.revokeObjectURL(self.blobUrl); } catch (e) {} }
          if (url.indexOf('blob:') === 0) self.blobUrl = url;
          if (a.src !== url && !self.current) { a.src = url; a.load(); }
          self.src = src;
          return self.verify(a).then(ok => { if (ok) { self.available = true; self.combined = true; return true; } return tryAt(i + 1); });
        }).catch(() => tryAt(i + 1));
      };
      this.fetching = tryAt(0);
      return this.fetching;
    },
    segExt() {
      if (!this._segExt) { const probe = doc.createElement('audio'); this._segExt = (probe.canPlayType && probe.canPlayType('audio/mp4; codecs="mp4a.40.2"')) ? 'm4a' : 'mp3'; }
      return this._segExt;
    },
    segUrl(id) {
      const cfg = CONTENT.audio || {}, base = (cfg.clips || {})[id];
      if (!base || !cfg.clipDir) return null;
      const ext = this.segExt();
      const v = (cfg.clipVersions || {})[id];
      return ASSET(cfg.clipDir + '/' + ext + '/' + base + '.' + ext) + (v ? '?v=' + encodeURIComponent(v) : '');
    },
    preloadSegments() {
      if (this.segFetching) return this.segFetching;
      if (LOCAL) { this.segErrored = true; this._combinedWarmed = true; return (this.segFetching = this.preload()); }
      const cfg = CONTENT.audio || {}, ids = Object.keys(cfg.clips || {});
      if (!ids.length || !cfg.clipDir) return (this.segFetching = Promise.resolve(false));
      const self = this; this.segBlobs = this.segBlobs || {};
      const ext = this.segExt(), mime = ext === 'm4a' ? 'audio/mp4' : 'audio/mpeg';
      const fetchOne = id => {
        const url = self.segUrl(id); if (!url) { self.segErrored = true; return Promise.resolve(false); }
        return fetch(url, { cache: 'force-cache' }).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); })
          .then(b => { self.segBlobs[id] = URL.createObjectURL(new Blob([b], { type: mime })); return true; })
          .catch(() => { self.segErrored = true; self.segFail[id] = true; return false; });
      };
      const warmCombinedIfNeeded = () => { if (self.segErrored && !self._combinedWarmed) { self._combinedWarmed = true; try { return self.preload(); } catch (e) {} } return null; };
      this.segFetching = fetchOne(ids[0]).then(first => {
        const w = first ? null : warmCombinedIfNeeded();
        const verdict = first ? Promise.resolve(true) : ((w && w.then) ? w.then(ok => ok === true) : self.preload());
        const rest = (k, failed) => ((k >= ids.length || (failed >= 2 && failed === k)) ? Promise.resolve()
          : fetchOne(ids[k]).then(ok => rest(k + 1, ok ? failed : failed + 1)));
        verdict.then(ok => (ok ? rest(1, first ? 0 : 1) : null)).then(() => { self.segDone = true; return warmCombinedIfNeeded(); });
        if (first) { self.available = true; return true; }
        return verdict;
      });
      return this.segFetching;
    },
    unlock() {
      const a = this.ensureEl();
      if (!a.src) {
        const firstId = Object.keys((CONTENT.audio && CONTENT.audio.clips) || {})[0];
        const seg0 = firstId && this.segBlobs && this.segBlobs[firstId];
        if (seg0) a.src = seg0; else { const c = this.candidates()[0]; if (c) a.src = c.src; }
      }
      try { a.muted = false; const p = a.play(); if (p && p.catch) p.catch(() => {}); if (!this.current) a.pause(); } catch (e) {  }
    },
    has(id) {
      if (!(this.segs && this.segs[id])) return false;
      if (this.segBlobs && this.segBlobs[id]) return true;
      if (this.mayArrive(id)) return true;
      return !!(this.available !== false && this.el && this.el.src && !this.el.error);
    },
    mayArrive(id) {
      const clip = !LOCAL && !!this.segFetching && !this.segDone && !!this.segUrl(id) && !(this.segBlobs || {})[id] && !this.segFail[id];
      return clip || (this.combined === null && !!this.fetching);
    },
    isClip(u) { return !!u && Object.keys(this.segBlobs || {}).some(k => this.segBlobs[k] === u); },
    clipsUsable() { return Object.keys(this.segBlobs || {}).length > 0 && !(this.clipErr && !this.clipOk); },
    noCombined() { this.combined = false; if (!Object.keys(this.segs || {}).length || !this.clipsUsable()) this.available = false; return false; },
    play(id, isCancelled, isPaused) {
      this.stop();
      this.spentMs = 0;
      const seg = this.segs[id]; const a = this.ensureEl();
      if (!seg || !a) return Promise.resolve(false);
      const self = this, LATE_MS = 3000, bad = {};
      const padL = (CONTENT.audio && typeof CONTENT.audio.clipPadL === 'number') ? CONTENT.audio.clipPadL : 0.12;
      const pick = () => {
        const clip = self.segBlobs && self.segBlobs[id];
        if (clip && !bad[clip]) return { src: clip, rank: 2, clip: true, start: 0, end: (seg[1] - seg[0]) + padL + 0.20 };
        if (self.combined === false) return null;
        const s = self.blobUrl || self.src || (a.src && !a.error ? a.src : '');
        return (s && !bad[s] && !self.isClip(s)) ? { src: s, rank: self.blobUrl ? 1 : 0, start: seg[0], end: seg[1] } : null;
      };
      const first = pick();
      if (!first && !this.mayArrive(id)) return Promise.resolve(false);
      a.muted = this.muted;
      return new Promise(resolve => {
        let done = false, started = false, requested = false, iv = 0, cur = null, gen = 0;
        let budget = (first ? first.end - first.start : seg[1] - seg[0]) * 1000 + 4000, last = performance.now();
        const budget0 = budget;
        const clock = () => { const now = performance.now(); if (!(isPaused && isPaused())) budget -= now - last; last = now; };
        const off = () => {
          a.removeEventListener('ended', onEnd); a.removeEventListener('error', onErr); a.removeEventListener('timeupdate', check);
          a.removeEventListener('playing', onPlaying); a.removeEventListener('pause', onPauseEv); a.removeEventListener('play', onPlayEv);
          a.removeEventListener('loadedmetadata', check);
        };
        const finish = ok => { if (done) return; done = true; clock(); self.spentMs = Math.max(0, budget0 - budget); cancelAnimationFrame(self.rafId); clearInterval(iv); off(); try { a.pause(); } catch (e) {} self.current = null; resolve(ok); };
        const begin = () => { if (started) return; started = true; self.available = true; if (cur && cur.clip) self.clipOk = true; };
        const onEnd = () => finish(true);
        const onErr = () => {
          if (done || !cur || !a.error || a.src !== cur.src) return;
          if (started) return finish(false);
          bad[cur.src] = true;
          if (cur.clip) { self.clipErr++; if (self.combined === false && !self.clipsUsable()) self.available = false; }
          cur = null; requested = false; check();
        };
        const onPlaying = () => { if (requested) begin(); };
        const atOwnEnd = () => !!(a.ended || (isFinite(a.duration) && a.duration > 0 && a.currentTime >= a.duration - 0.25));
        const onPauseEv = () => { if (!done && started && !atOwnEnd() && !(isPaused && isPaused()) && a.currentTime < cur.end - 0.1 && self.onExternal) self.onExternal(true); };
        const onPlayEv = () => { if (!done && requested && isPaused && isPaused() && self.onExternal) self.onExternal(false); };
        const use = s => { cur = s; requested = false; gen++; self.current.requested = false; if (a.src !== s.src) { a.src = s.src; a.load(); } };
        const go = () => {
          if (done || requested || !cur) return;
          try { a.currentTime = cur.start; } catch (e) {}
          requested = true; self.current.requested = true; self.current.end = cur.end;
          const g = gen;
          let p;
          try { p = a.play(); } catch (e) { return finish(false); }
          if (p && p.then) p.then(() => { if (g === gen) begin(); }).catch(err => {
            if (err && err.name === 'AbortError') return;
            if (g === gen) finish(false);
          });
          else begin();
        };
        function check() {
          if (done) return;
          if (isCancelled && isCancelled()) return finish(false);
          clock();
          if (!started) {
            const late = budget0 - budget >= LATE_MS;
            if (!late) { const nx = pick(); if (nx && (!cur || nx.rank > cur.rank)) use(nx); }
            if (!requested) {
              if (cur && a.error && a.src === cur.src) return onErr();
              if (late || (!cur && !self.mayArrive(id))) return finish(false);
              if (cur && a.readyState >= 1 && !(isPaused && isPaused())) go();
            }
          }
          if (started && (a.ended || a.currentTime >= cur.end - 0.03)) return finish(true);
          if (budget <= 0) return finish(started);
        }
        const tick = () => { check(); if (!done) self.rafId = requestAnimationFrame(tick); };
        self.current = { id, finish, end: NaN, requested: false };
        a.addEventListener('ended', onEnd); a.addEventListener('error', onErr); a.addEventListener('timeupdate', check);
        a.addEventListener('playing', onPlaying); a.addEventListener('pause', onPauseEv); a.addEventListener('play', onPlayEv);
        a.addEventListener('loadedmetadata', check);
        iv = setInterval(check, 250);
        check();
        if (!done) self.rafId = requestAnimationFrame(tick);
      });
    },
    pause() { if (this.el && this.current) this.el.pause(); },
    resume() { if (this.el && this.current && this.current.requested !== false) { const p = this.el.play(); if (p && p.catch) p.catch(() => {}); } },
    stop() { if (this.current) this.current.finish(false); },
    remainingMs() { try { const c = this.current, a = this.el; if (!c || !a || !isFinite(c.end)) return NaN; return Math.max(0, (c.end - a.currentTime) * 1000 / (a.playbackRate || 1)); } catch (e) { return NaN; } },
    setMuted(m) { this.muted = !!m; if (this.el) this.el.muted = this.muted; },
    onExternal: null
  };

  const Page = {
    presetSelect: () => $('#presetSelect'),
    currentPreset() { const s = this.presetSelect(); return s ? s.value : ''; },
    hasPreset(id) { const s = this.presetSelect(); return !!(id && s && $$('option', s).some(o => o.value === id)); },
    applyPresetQuiet(id) {
      const s = this.presetSelect();
      if (!s || !this.hasPreset(id) || typeof window.applyPreset !== 'function') return false;
      s.value = id; fire(s, 'change');
      try { window.applyPreset(id); } catch (e) { return false; }
      const inp = $('#presetComboboxInput'); const opt = $$('option', s).find(o => o.value === id);
      if (inp && opt) inp.value = opt.textContent.trim();
      const clr = $('#presetComboboxClear'); if (clr) clr.hidden = false;
      return true;
    },
    collect() {
      try { if (typeof window._v9253_collectValueSet === 'function') return window._v9253_collectValueSet(); } catch (e) {}
      return null;
    },
    sameInputs(a, b) { try { return JSON.stringify(a && a.inputs) === JSON.stringify(b && b.inputs); } catch (e) { return false; } },
    expanded(btnSel) { const b = $(btnSel); return !b || b.getAttribute('aria-expanded') !== 'false'; },
    shyVisible() { const s = $('#stickyShyHeader'); return !!s && !s.hidden && isShown(s); },
    stickyBarHeight() { const b = $('#stickyResultsBar'); return b && isShown(b) ? b.getBoundingClientRect().height : 0; },
    tocOpen() { const p = $('#tocPanel'); return !!p && p.classList.contains('open'); },
    setToc(open) { if (this.tocOpen() !== !!open) { const b = $('#tocBurger'); if (b) b.click(); } },
    annotationsOn() { return !doc.body.classList.contains('annotations-hidden'); },
    setAnnotations(on) { if (this.annotationsOn() !== !!on) { const b = $('#annotationsToggle'); if (b) b.click(); } },
    capped: [],
    cap(sel, h) {
      const el = $(sel); if (!el || this.capped.some(c => c[0] === el)) return;
      this.capped.push([el, el.style.maxHeight, el.style.overflowY]);
      el.style.maxHeight = h + 'px'; el.style.overflowY = 'auto';
    },
    uncap() { this.capped.forEach(([el, mh, oy]) => { el.style.maxHeight = mh; el.style.overflowY = oy; }); this.capped = []; }
  };
  const dropRoom = () => clamp(Math.round(vh() * 0.3), 120, 260);

  function hrefWithTour(on) {
    try {
      const u = new URL(location.href);
      const name = s => { try { return decodeURIComponent(s.split('=')[0].replace(/\+/g, ' ')); } catch (e) { return s; } };
      const parts = u.search.replace(/^\?/, '').split('&').filter(s => s && name(s) !== 'tour');
      if (on) parts.push('tour');
      u.search = parts.length ? '?' + parts.join('&') : '';
      if (/^#?tour$/.test(u.hash)) u.hash = '';
      return u.toString();
    } catch (e) { return location.href; }
  }
  function setTourFlag(on) { try { if (history.replaceState) history.replaceState(history.state, '', hrefWithTour(on)); } catch (e) {} }

  let saved = null;
  function snapshot() {
    saved = {
      preset: Page.currentPreset(),
      values: Page.collect(),
      href: hrefWithTour(false),

      scrollBehavior: doc.documentElement.style.scrollBehavior,
      annotations: Page.annotationsOn(),
      toc: Page.tocOpen(),
      sections: ['#ciConfigSectionToggle', '#legendSectionToggle', '#patientFooterToggle', '#refsSectionToggle', '#safetyNoticeToggle']
        .map(s => [s, Page.expanded(s)]),
      sharePreview: !!($('#sharePreview') || {}).open,
      aiPanel: ($('#addToAiBtn') || { getAttribute: () => 'false' }).getAttribute('aria-expanded') === 'true',
      langPanel: ($('#langBtn') || { getAttribute: () => 'false' }).getAttribute('aria-expanded') === 'true',
      releaseNotes: ($('#releaseNotesToggle') || { getAttribute: () => 'false' }).getAttribute('aria-expanded') === 'true',
      legendOpen: $$('#legendGrid .legend-item.open'),
      changedInputs: false
    };
  }
  function restore() {
    if (!saved) return;
    const s = saved; saved = null;
    try { Narration.stop(); } catch (e) {}
    try { Page.uncap(); } catch (e) {}
    try { if (typeof window.hideGlossaryTooltip === 'function') window.hideGlossaryTooltip(); } catch (e) {}
    try { const l = $('#stickyShyList'); if (l && !l.hidden) $('#stickyShyPresetBtn').click(); } catch (e) {}
    try { const l = $('#presetComboboxList'); if (l && !l.hidden) l.hidden = true; } catch (e) {}
    try { Page.setToc(s.toc); } catch (e) {}
    try { Page.setAnnotations(s.annotations); } catch (e) {}
    try { s.sections.forEach(([sel, open]) => { if (Page.expanded(sel) !== open) { const b = $(sel); if (b) b.click(); } }); } catch (e) {}
    try { const d = $('#sharePreview'); if (d && d.open !== s.sharePreview) d.open = s.sharePreview; } catch (e) {}
    try { const b = $('#addToAiBtn'); if (b && (b.getAttribute('aria-expanded') === 'true') !== s.aiPanel) b.click(); } catch (e) {}
    try { const b = $('#langBtn'); if (b && (b.getAttribute('aria-expanded') === 'true') !== s.langPanel) b.click(); } catch (e) {}
    try {
      const t = $('#releaseNotesToggle');
      if (t && (t.getAttribute('aria-expanded') === 'true') !== s.releaseNotes) t.click();
    } catch (e) {}
    try { $$('#legendGrid .legend-item.open').forEach(it => { if (s.legendOpen.indexOf(it) < 0) { const b = $('.legend-toggle', it); if (b) b.click(); } }); } catch (e) {}
    if (s.changedInputs) {
      try {
        if (s.preset) Page.applyPresetQuiet(s.preset);
        else {
          const sel = Page.presetSelect(); if (sel) { sel.value = ''; fire(sel, 'change'); }
          const inp = $('#presetComboboxInput'); if (inp) inp.value = '';
          const clr = $('#presetComboboxClear'); if (clr) clr.hidden = true;
          const def = $('#presetDefinition'); if (def) def.style.display = 'none';
          if (typeof window._SCOPE_resetToDefaults === 'function') window._SCOPE_resetToDefaults();
        }
        const now = Page.collect();
        if (s.values && now && !Page.sameInputs(s.values, now) && typeof window._v9253_applyValueSet === 'function') {
          window._v9253_applyValueSet(s.values);
        }
      } catch (e) {  }
    }
    try { if (location.href !== s.href && history.replaceState) history.replaceState(history.state, '', s.href); } catch (e) {}
    doc.documentElement.style.scrollBehavior = s.scrollBehavior || '';
  }

  const sel = s => () => $(s);
  const firstRow = () => $('#compositionRows .composition-row');
  const shortageCard = () => $('#shortageCards .shortage-card[data-bin-idx="0"]') || $('#shortageCards .shortage-card');
  const requiredCell = c => {
    let n = c && $('input[id^="shortageAvail_"]', c);
    while (n && n.parentElement && !n.parentElement.classList.contains('shortage-card-grid')) n = n.parentElement;
    const nx = n && n.parentElement ? n.nextElementSibling : null;
    return nx ? $('strong', nx) : null;
  };
  const countOf = t => { const d = normDigits(t).replace(/\D/g, ''); return d ? parseFloat(d) : NaN; };
  const tradeBlock = () => { const s = $('#section-06 input[type="range"]'); return s ? (s.closest('.tradeoff-block') || s.parentElement) : null; };
  const tradeTop = () => { const b = tradeBlock(); if (!b) return null; const parts = ['.tradeoff-label', '.tradeoff-live-pair', 'input[type="range"]', '.tradeoff-axis'].map(q => $(q, b)).filter(Boolean); return parts.length ? parts : b; };
  const tradeCore = () => { const b = tradeBlock(); if (!b) return null; const parts = ['.tradeoff-live-pair', 'input[type="range"]'].map(q => $(q, b)).filter(Boolean); return parts.length ? parts : b; };
  const tradeAim = () => (isPhone() ? tradeCore() : tradeTop());
  const tradeKeep = () => { const b = tradeBlock(); if (!b) return null; return $$('.live-cell-value', b).concat([$('input[type="range"]', b)]).filter(Boolean); };
  const aiBtnParts = () => { const b = $('#addToAiBtn'); if (!b) return []; const v = [$('.eyebrow-print-label', b), $('svg', b), $('.eyebrow-ai-chev', b)].filter(x => x && isShown(x)); return v.length ? v : [b]; };
  const langBtnParts = () => { const b = $('#langBtn'); if (!b) return []; const v = [$('svg', b), $('.eyebrow-lang-name', b), $('.eyebrow-ai-chev', b)].filter(x => x && isShown(x)); return v.length ? v : [b]; };
  const langHead = () => { const btn = langBtnParts(), eb = $('#langBtn') && $('#langBtn').parentElement; return eb && eb.classList.contains('eyebrow') && isShown(eb) && btn[0] && rectOf(btn[0]).left > eb.getBoundingClientRect().left + 2 ? [eb].concat(btn) : btn; };
  const langState = () => (run && run.stepCtx && run.stepCtx.state) || {};
  const uiLegendItem = () => $$('#legendGrid .legend-item').find(d => /^\s*95%\s*UI/.test(($('.legend-toggle', d) || {}).textContent || '')) || legendByLabel(pageMatch('glossEntryLabel', '')) || $('#legendGrid .legend-item');
  const legendByLabel = l => (l ? $$('#legendGrid .legend-item').find(d => String(($('.legend-toggle', d) || {}).textContent || '').trim().indexOf(l) === 0) : null);
  const firstLegendRow = () => {
    const items = $$('#legendGrid .legend-item').slice(0, 12).filter(isShown);
    if (!items.length) return [];
    const top = items[0].getBoundingClientRect().top;
    return items.filter(i => Math.abs(i.getBoundingClientRect().top - top) < 4);
  };
  const ensureExpanded = (ctx, btnSel) => {
    if (!Page.expanded(btnSel)) { const b = $(btnSel); if (b) { b.click(); return true; } }
    return false;
  };
  const DIGIT0 = [0x0660, 0x06F0, 0x0966, 0x09E6, 0x0E50];
  const normDigits = s => String(s || '').replace(/[\u0660-\u0669\u06F0-\u06F9\u0966-\u096F\u09E6-\u09EF\u0E50-\u0E59]/g, c => { const k = c.charCodeAt(0); return String(k - DIGIT0.find(b => k >= b && k <= b + 9)); }).replace(/\u066B/g, '.').replace(/\u066A/g, '%');
  const parsePct = el => {
    const s = normDigits(el && el.textContent);
    const m = /(-?\d+(?:[.,]\d+)?)\s*%/.exec(s) || /%\s*(-?\d+(?:[.,]\d+)?)/.exec(s);
    return m ? parseFloat(m[1].replace(',', '.')) : NaN;
  };

  const STEPS = {
    welcome: { el: () => vw() < 700 ? ['.masthead-title-row'] : ['.masthead-title-row', 'header .lede'] },

    preset: {
      el: '#presetCombobox', extra: ['#presetComboboxList', '#presetDefinition'],
      keep: '#presetCombobox',
      when: () => !!$('#presetComboboxInput'),
      reserve: () => dropRoom() + 4,
      enter() { Page.cap('#presetComboboxList', dropRoom()); return true; },
      async act(ctx) {
        const id = CONTENT.demoPreset;
        if (!Page.hasPreset(id)) return;
        const inp = $('#presetComboboxInput');
        if (Page.currentPreset() === id && !ctx.firstVisit) return;
        const word = pageMatch('demoPresetQuery', 'Prostate Algorithm 01');
        ctx.state.prevText = inp.value; ctx.state.typing = true;
        inp.value = '';
        for (let i = 1; i <= word.length; i++) {
          if (!(await ctx.wait(i === 1 ? 500 : 65))) return;
          inp.value = word.slice(0, i); fire(inp, 'input');
        }
        if (!(await ctx.wait(700))) return;
        const li = $$('#presetComboboxList li[data-value]').find(l => l.getAttribute('data-value') === id);
        markChanged(); ctx.state.applied = true; ctx.state.typing = false;
        if (li) li.click(); else Page.applyPresetQuiet(id);
        const list = $('#presetComboboxList'); if (list) list.hidden = true;
        if (isPhone()) { await dismissPresetToast(ctx, 650); if (ctx.alive()) await keepInView(ctx, STEPS.preset); if (!ctx.alive()) return; }
        await ctx.wait(400);
      },
      leave(ctx) {
        const l = $('#presetComboboxList'); if (l && !l.hidden) { l.hidden = true; const i = $('#presetComboboxInput'); if (i) i.setAttribute('aria-expanded', 'false'); }
        Page.uncap();
        if (!run) {
          if (ctx.state.typing && !ctx.state.applied) { const i = $('#presetComboboxInput'); if (i) i.value = ctx.state.prevText || ''; }
          return;
        }
        const id = CONTENT.demoPreset;
        if (!ctx.state.applied && Page.hasPreset(id) && Page.currentPreset() !== id) { markChanged(); Page.applyPresetQuiet(id); }
      }
    },

    shyPreset: {
      el: '#stickyShyPresetBtn', extra: ['#stickyShyBrandBtn', '#stickyShyList'],
      when: () => !!$('#stickyShyHeader'),
      async enter(ctx) {
        $$('.preset-toast .preset-toast-close').forEach(b => { try { b.click(); } catch (e) {} });
        if (!Page.shyVisible()) {
          const s1 = $('#section-01');
          if (s1) await ctx.scrollTo(window.scrollY + s1.getBoundingClientRect().top - 70);
          for (let i = 0; i < 20 && !Page.shyVisible(); i++) await ctx.wait(50);
        }
        return Page.shyVisible();
      },
      async act(ctx) {
        if (!(await ctx.wait(700))) return;
        Page.cap('#stickyShyList', dropRoom());
        const l = $('#stickyShyList'); if (l && l.hidden) { const b = $('#stickyShyPresetBtn'); if (b) b.click(); }
      },
      leave() { const l = $('#stickyShyList'); if (l && !l.hidden) { const b = $('#stickyShyPresetBtn'); if (b) b.click(); } Page.uncap(); }
    },

    phase: { el: '#selPhase' },
    mode: { el: '#selMode' },
    timing: { el: '#selTiming' },
    style: { el: '#selStyle' },
    outcome: { el: '#selOutcome' },
    sampling: { el: '#selSampling' },
    perfMetric: { el: '#selPerfMetric' },
    multTest: {
      el: '#selMultTest',
      enter(ctx) {
        const p = $('#selMultTest');
        if (!p) return false;
        if (isShown(p)) return true;
        ctx.state.temp = { display: p.style.display, hidden: p.classList.contains('hidden'), opacity: p.style.opacity, transition: p.style.transition };
        p.classList.remove('hidden'); p.style.display = '';
        if (!reducedMotion()) { p.style.opacity = '0'; p.style.transition = 'opacity 280ms ease'; void p.offsetHeight; p.style.opacity = '1'; }
        return true;
      },
      leave(ctx) {
        const st = ctx.state.temp;
        if (!st) return;
        ctx.state.temp = null;
        const p = $('#selMultTest');
        if (!p) return;
        const put = () => { p.style.transition = st.transition; p.style.opacity = st.opacity; p.style.display = st.display; if (st.hidden) p.classList.add('hidden'); };
        if (!run || reducedMotion()) { put(); return; }
        p.style.transition = 'opacity 220ms ease'; p.style.opacity = '0';
        return new Promise(res => setTimeout(() => { put(); res(); }, 230));
      }
    },

    inputs: { el: ['#section-02 > .section-title', '#resetInputsBtn'], keep: ['#section-02 > .section-title .section-num', '#section-02 > .section-title [data-i18n="section.inputParams"]'] },
    power: { el: '#grp_power' },
    margin: { el: () => [$('#grp_delta'), $('#grp_W'), $('#grp_AUROC_0'), $('#grp_AUPRC_0')].find(isShown) },
    help: {
      el: () => $('#grp_power .help-icon') || $('#grp_power .var-symbol'),
      extra: '#glossaryTooltip', separate: true,
      async act(ctx) {
        if (!(await ctx.wait(350))) return;
        const icon = $('#grp_power .help-icon') || $('#grp_power .var-symbol');
        if (icon && typeof window.showGlossaryTooltip === 'function') window.showGlossaryTooltip(icon, icon.getAttribute('data-gloss') || 'power', true);
      },
      leave() { try { if (typeof window.hideGlossaryTooltip === 'function') window.hideGlossaryTooltip(); } catch (e) {} }
    },
    stepper: {
      el: ['#grp_power .num-stepper', '#grp_power .explain:not(.hidden)', '#grp_power .range'],
      pulse: ['#grp_power .step-btn', '#grp_power .range']
    },

    table: { el: () => [$('#strataTablePanel'), $('#compositionPanel')].find(isShown) },
    coverage: {
      el: () => { const r = firstRow(); return r ? ($('.comp-cp-cells', r) || r) : null; },
      pulse: () => { const r = firstRow(); return r ? $('[data-field="qa_quota"]', r) : null; },
      when: () => { const r = firstRow(); return !!(r && $('input[data-field="c_cov"]', r)); },
      async enter(ctx) {
        const r = firstRow(); const c = r && $('input[data-field="c_cov"]', r);
        if (!c) return false;
        ctx.state.prev = c.value;
        if (parseFloat(c.value) >= 0.999 || c.value === '') { markChanged(); setValue(c, '0.95'); await ctx.wait(450); }
        return true;
      },
      leave(ctx) {
        const r = firstRow(); const c = r && $('input[data-field="c_cov"]', r);
        if (c && ctx.state.prev !== undefined && c.value !== ctx.state.prev) setValue(c, ctx.state.prev === '' ? '1' : ctx.state.prev);
      }
    },

    uiConfig: {
      el: ['#section-03 .section-heading-wrap', '#ciConfigBody .ci-config-intro'],
      when: () => !!$('#ciConfigSectionToggle'),
      async enter(ctx) { if (ensureExpanded(ctx, '#ciConfigSectionToggle')) { ctx.state.opened = true; await ctx.wait(250); } return true; },
      leave(ctx) { if (ctx.state.opened && Page.expanded('#ciConfigSectionToggle')) { const b = $('#ciConfigSectionToggle'); if (b) b.click(); } }
    },
    stickyBar: { el: '#stickyResultsBar' },

    perClassMin: { el: '#perClassMinCard' },
    totalCohort: { el: '#totalCohortCard', pulse: ['#totalCohortCard .scope-ci-inline-label', '#nTotalCIValue'], pulseUnion: true },
    opPoint: { el: '#opPointSummaryCallout' },
    activeFormula: { el: () => { const f = $('#formulaText'); return f ? f.closest('.formula-box') : null; } },
    semantic: { el: '#semanticFormulaBox' },
    semanticValues: { el: '#semanticFormulaWithValuesBox' },

    methodsFields: { el: ['#section-05 .section-header', '#section-05 .methods-reporting-details'] },
    methodsOut: { el: '#section-05 .methods-output', pulse: '#methodsCopyBtn' },

    limited: { el: ['#section-06 > .section-title', '#shortageModeToggle', '#resetShortageBtn'] },
    shortfall: {
      el: shortageCard,
      pulse: () => { const c = shortageCard(); if (!c) return null; const st = run && run.stepCtx && run.stepCtx.state; if (st && st.typing) { const i = $('input[id^="shortageAvail_"]', c); return i ? [i.closest('.num-stepper') || i] : null; } return [$('.shortage-card-title', c), $('.shortage-card-interp', c)]; }, pulseUnion: true,
      when: () => !!$('#shortageCards input[id^="shortageAvail_"]'),
      async act(ctx) {
        if (!(await ctx.wait(900))) return;
        await typeShortageSlowly(ctx);
      },
      leave(ctx) { ctx.state.typing = false; try { const ae = doc.activeElement; if (ae && /^shortageAvail_/.test(ae.id || '')) ae.blur(); } catch (e) {} if (run && !ctx.state.halved) halveFirstShortage(ctx); }
    },
    slider: {
      dynamic: true, el: tradeAim, keep: tradeKeep, keepBottom: true, pulse: () => { const b = tradeBlock(); return b ? $('.tradeoff-live-pair', b) : null; },
      when: () => !!$('#shortageCards input[id^="shortageAvail_"]'),
      async enter(ctx) { for (let i = 0; i < 30 && !tradeBlock(); i++) if (!(await ctx.wait(60))) return false; return !!tradeBlock(); }
    },
    sliderMove: {
      dynamic: true, el: tradeAim, keep: tradeKeep, keepBottom: true, pulse: () => { const b = tradeBlock(); return b ? [$('.tradeoff-live-pair', b), $('input[type="range"]', b)] : null; }, pulseUnion: true,
      when: () => !!($('#bindingSlider') && $('#livePowerSingle')),
      async act(ctx) {
        if (!(await ctx.wait(1300))) return;
        const s = $('#bindingSlider'), pw = () => parsePct($('#livePowerSingle'));
        if (!s) return;
        const set = v => { s.value = String(v); fire(s, 'input'); };
        const v0 = parseFloat(s.value), lo0 = parseFloat(s.min), step = parseFloat(s.step) || 0.001;
        let p0 = pw(); if (!isFinite(p0)) { set(v0); p0 = pw(); }
        if (!isFinite(p0) || p0 <= 80.5) return;
        let lo = lo0, hi = v0;
        for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; set(mid); if (pw() > 80) hi = mid; else lo = mid; }
        let target = Math.round(hi / step) * step; set(target);
        if (pw() < 80) target += step;
        set(v0);
        const dur = 1600, t0 = performance.now();
        markChanged();
        while (true) {
          const t = Math.min(1, (performance.now() - t0) / dur);
          set((v0 + (target - v0) * ease(t)).toFixed(4));
          if (t >= 1) break;
          if (!(await ctx.frame())) return;
        }
        set(target.toFixed(4));
      }
    },

    glossary: {
      el: ['#section-07 .section-heading-wrap', () => ($('#legendExpandAll') || {}).parentElement, firstLegendRow],
      async enter(ctx) { if (ensureExpanded(ctx, '#legendSectionToggle')) await ctx.wait(200); return true; }
    },
    glossEntry: {
      el: uiLegendItem, when: () => !!$('#legendGrid .legend-item'),
      async enter(ctx) {
        if (ensureExpanded(ctx, '#legendSectionToggle')) await ctx.wait(200);
        const it = uiLegendItem(); if (!it) return false;
        if (!it.classList.contains('open')) { const b = $('.legend-toggle', it); if (b) { b.click(); ctx.state.opened = it; } }
        return true;
      },
      leave(ctx) { const it = ctx.state.opened; if (it && it.classList.contains('open')) { const b = $('.legend-toggle', it); if (b) b.click(); } }
    },
    patients: {
      el: ['#section-08 .section-heading-wrap', '#patientFooterBody > p:first-of-type'],
      async enter(ctx) { if (ensureExpanded(ctx, '#patientFooterToggle')) await ctx.wait(200); return true; }
    },
    references: {
      el: ['#section-09 .section-heading-wrap', () => $$('#refsBody ol > li').slice(0, 3)],
      pulse: () => { const a = $$('#refsBody ol > li:first-child a'); return a.length ? a[a.length - 1] : null; },
      async enter(ctx) { if (ensureExpanded(ctx, '#refsSectionToggle')) await ctx.wait(200); return true; }
    },
    safety: {
      el: ['#section-10 .section-heading-wrap', () => $('#safetyNoticeBody > p') || $('#safetyNoticeBody')],
      async enter(ctx) { if (ensureExpanded(ctx, '#safetyNoticeToggle')) await ctx.wait(200); return true; }
    },
    backTop: { el: '#backToTopLink', extra: () => (Page.shyVisible() ? $('#stickyShyBrandBtn') : null), separate: true },

    unitSave: { el: ['.dx-unit-row', '#dxUnitDefinition'], pulse: ['#diagnosticUnit', '.value-set-btns'] },
    releaseNotes: {
      el: '#releaseNotesToggle', extra: ['#scopeVersionHeaderLine', () => $('#releaseNotesContent .release-version-header') || $('#releaseNotesStatus')],
      when: () => { const v = $('#releaseNotesToggle'); return !!(v && isShown(v)); },
      async act(ctx) {
        if (!(await ctx.wait(800))) return;
        const t = $('#releaseNotesToggle');
        if (t && t.getAttribute('aria-expanded') !== 'true') { t.click(); ctx.state.opened = true; }
      },
      leave(ctx) { const t = $('#releaseNotesToggle'); if (ctx.state.opened && t && t.getAttribute('aria-expanded') === 'true') t.click(); }
    },
    annotations: {
      el: '#annotationsToggle',
      async act(ctx) {
        ctx.state.was = Page.annotationsOn();
        if (!(await ctx.wait(1100))) return;
        Page.setAnnotations(!ctx.state.was);
        if (!(await ctx.wait(2300))) return;
        Page.setAnnotations(ctx.state.was);
      },
      leave(ctx) { if (ctx.state.was !== undefined) Page.setAnnotations(ctx.state.was); }
    },
    toc: { el: '#tocPanel ol', extra: '#tocBurger', toc: true },
    readability: { el: '#readabilityToggle', toc: true },
    liveCi: { el: '#liveCiToggle', toc: true },
    tocSaveLoad: { el: ['#downloadValueSetBtnToc', '#uploadValueSetBtnToc'], toc: true },
    shareLink: { el: '#shareValueSetBtnToc', toc: true },
    manual: { el: 'a.toc-manual-link', toc: true, when: () => { const a = $('a.toc-manual-link'); return !!a && a.style.display !== 'none'; } },
    sharePreview: {
      el: '#sharePreview',
      async enter(ctx) { const d = $('#sharePreview'); if (!d) return false; if (!d.open) { d.open = true; ctx.state.opened = true; await ctx.wait(250); } return true; },
      leave(ctx) { const d = $('#sharePreview'); if (d && ctx.state.opened) d.open = false; }
    },
    addToAi: {
      el: () => {
        const p = $('#addToAiPanel'); if (!p) return [];
        const btn = aiBtnParts(), eb = $('#addToAiBtn') && $('#addToAiBtn').parentElement;
        const head = eb && eb.classList.contains('eyebrow') && isShown(eb) && btn[0] && rectOf(btn[0]).left > eb.getBoundingClientRect().left + 2 ? [eb].concat(btn) : btn;
        const rest = [$('#addToAiTitle'), $('.ai-add-intro', p), $('.ai-add-group', p), $('.ai-add-list > li', p)].filter(x => x && isShown(x));
        const room = vh() - Page.stickyBarHeight() - (tipEl ? tipEl.offsetHeight : 0) - 48;
        let n = rest.length;
        while (n > 1) { const u = unionRects(head.concat(rest.slice(0, n)).map(rectOf)); if (u && u.height <= room) break; n--; }
        if (n === 3 && rest.length === 4) n = 2;
        return head.concat(rest.slice(0, n));
      },
      pulse: () => aiBtnParts(), pulseUnion: true, padTop: 3,
      when: () => { const b = $('#addToAiBtn'); return !!(b && $('#addToAiPanel') && isShown(b)); },
      async enter(ctx) {
        const b = $('#addToAiBtn'), p = $('#addToAiPanel');
        if (!b || !p) return false;
        if (p.hidden) { b.click(); ctx.state.opened = true; await ctx.wait(250); }
        return true;
      },
      leave(ctx) { const b = $('#addToAiBtn'), p = $('#addToAiPanel'); if (ctx.state.opened && b && p && !p.hidden) b.click(); }
    },
    language: {
      el: () => { const p = $('#langPanel'), l = $('#langList'); return langState().listOnly && p && !p.hidden && l ? [l] : langHead(); },
      extra: () => { const p = $('#langPanel'); return p && !p.hidden && !langState().listOnly ? [p] : []; },
      pulse: () => (langState().listOnly ? [] : langBtnParts()), pulseUnion: true, padTop: 3,
      when: () => { const b = $('#langBtn'); return !!(b && $('#langPanel') && isShown(b)); },
      async act(ctx) {
        if (!(await ctx.wait(800))) return;
        const b = $('#langBtn'), p = $('#langPanel');
        if (!b || !p) return;
        if (p.hidden) {
          const y0 = window.scrollY;
          b.click(); ctx.state.opened = true; focusNext();
          if (!(await ctx.frame())) return;
          const U = unionRects(langHead().concat([p]).map(rectOf)), th = tipEl ? tipEl.offsetHeight : 0;
          if (U && U.height + 12 + th + 30 > vh()) {
            const l = $('#langList');
            if (l) { ctx.state.listOnly = true; ctx.state.y0 = y0; await ctx.scrollTo(window.scrollY + l.getBoundingClientRect().top - insets(false).top - 8); if (!ctx.alive()) return; }
          }
        }
        if (!(await ctx.wait(1900))) return;
        if (ctx.state.opened && !p.hidden) {
          b.click(); ctx.state.opened = false; focusNext();
          if (ctx.state.listOnly) { ctx.state.listOnly = false; await ctx.scrollTo(ctx.state.y0); if (!ctx.alive()) return; }
        }
        await ctx.wait(350);
      },
      leave(ctx) { const b = $('#langBtn'), p = $('#langPanel'); if (ctx.state.opened && b && p && !p.hidden) b.click(); ctx.state.opened = false; ctx.state.listOnly = false; }
    },
    finish: {
      el: '#onboardingCallout',
      async enter() { Page.setAnnotations(true); return true; }
    }
  };
  function markChanged() { if (saved) saved.changedInputs = true; }
  function freeBand() {
    const H = vh(), ins = insets(false);
    let top = ins.top, bottom = H - ins.bottom;
    if (tipEl && tipEl.classList.contains('show')) {
      const r = tipEl.getBoundingClientRect();
      if (r.height > 0) { if (r.top + r.height / 2 < H / 2) top = Math.max(top, r.bottom + 10); else bottom = Math.min(bottom, r.top - 10); }
    }
    return { top, bottom };
  }
  async function settleScroll(ctx) {
    let last = window.scrollY, stable = 0;
    for (let i = 0; i < 12 && ctx.alive(); i++) {
      if (!(await ctx.wait(100))) return false;
      const y = window.scrollY;
      if (y === last) { if (++stable >= 2) return true; } else { stable = 0; last = y; }
    }
    return ctx.alive();
  }
  async function revealShortageInput(ctx, mode) {
    for (let k = 0; k < 4; k++) {
      const c = shortageCard(); const inp = c && $('input[id^="shortageAvail_"]', c);
      if (!inp || !ctx.alive()) return;
      const b = (mode === 'center') ? centerBand() : freeBand(), r = inp.getBoundingClientRect();
      if (r.top >= b.top && r.bottom <= b.bottom) return;
      const want = b.top + Math.max(0, (b.bottom - b.top - r.height) / 2);
      const ok = await ctx.scrollTo(window.scrollY + (r.top - want));
      if (!ctx.alive()) return;
      if (!ok) { if (!(await settleScroll(ctx))) return; continue; }
      if (!(await ctx.wait(160))) return;
    }
  }
  function keepBand(K) {
    const H = vh(), shy = $('#stickyShyHeader');
    let top = (shy && !shy.hidden && isShown(shy)) ? shy.getBoundingClientRect().bottom + 6 : 8;
    let bottom = H - Page.stickyBarHeight() - 6;
    if (tipEl) {
      const r = tipEl.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.right > K.left && r.left < K.right) {
        if (r.top + r.height / 2 < (K.top + K.bottom) / 2) top = Math.max(top, r.bottom + 18); else bottom = Math.min(bottom, r.top - 18);
      }
    }
    return { top, bottom };
  }
  async function keepInView(ctx, def) {
    if (!def || !def.keep || !isPhone()) return;
    for (let k = 0; k < 3 && ctx.alive(); k++) {
      for (let f = 0; f < 120 && scrollAnim && !scrollAnim.done && ctx.alive(); f++) if (!(await ctx.frame())) return;
      for (let i = 0; i < 4 && run && run.current && tipEl; i++) { const y0 = tipEl.getBoundingClientRect().top; run.current.drawSig = ''; layoutCurrent(false); if (Math.abs(tipEl.getBoundingClientRect().top - y0) < 0.5) break; }
      const ks = resolve(def.keep); if (!ks.length) return;
      const K = unionRects(ks.map(rectOf)), b = keepBand(K);
      if (K.top >= b.top - 0.5 && K.bottom <= b.bottom + 0.5) return;
      const fits = K.height <= b.bottom - b.top;
      const dy = fits ? (K.bottom > b.bottom ? K.bottom - b.bottom : K.top - b.top) : (def.keepBottom ? K.bottom - b.bottom : K.top - b.top);
      if (Math.abs(dy) < 1) return;
      const ok = await ctx.scrollTo(window.scrollY + dy);
      if (!ctx.alive()) return;
      if (!ok) { if (!(await settleScroll(ctx))) return; continue; }
      if (!(await ctx.wait(120))) return;
    }
  }
  async function dismissPresetToast(ctx, showMs) {
    let t = null;
    for (let i = 0; i < 60; i++) { t = $('.preset-toast.show'); if (t) break; if (!(await ctx.wait(25))) return; }
    if (!t || !(await ctx.wait(showMs))) return;
    const x = t.isConnected ? $('.preset-toast-close', t) : null;
    if (x) { try { x.click(); } catch (e) {} }
  }
  function focusNext() { try { if (run && tipEl && tipEl.classList.contains('show')) { const nx = $('.nx', tipEl); if (nx) nx.focus({ preventScroll: true }); } } catch (e) {} }
  function refocusNextAfterRebuild() {
    let done = false, mo = null, t = 0;
    const fin = () => { if (done) return; done = true; try { if (mo) mo.disconnect(); } catch (e) {} clearTimeout(t); setTimeout(focusNext, 30); };
    try { const cards = $('#shortageCards'); if (cards && window.MutationObserver) { mo = new MutationObserver(fin); mo.observe(cards, { childList: true }); } } catch (e) {}
    t = setTimeout(fin, 900);
  }
  function centerBand() {
    const H = vh(), ins = insets(false), b = freeBand();
    const th = (tipEl && tipEl.classList.contains('show')) ? (tipEl.offsetHeight || 0) : 0;
    const top = Math.max(b.top, ins.top, 8 + th + 14 + 10), bottom = Math.min(b.bottom, H - ins.bottom, H - 8 - th - 14 - 10);
    return (bottom - top >= 60) ? { top, bottom } : b;
  }
  function shortageInput() { const c = shortageCard(); return c ? $('input[id^="shortageAvail_"]', c) : null; }
  function waitForCardsRebuild(ctx, maxMs) {
    return new Promise(res => {
      let done = false, mo = null, t = 0;
      const fin = () => { if (done) return; done = true; try { if (mo) mo.disconnect(); } catch (e) {} clearTimeout(t); res(ctx.alive()); };
      try { const cards = $('#shortageCards'); if (cards && window.MutationObserver) { mo = new MutationObserver(fin); mo.observe(cards, { childList: true }); } } catch (e) {}
      t = setTimeout(fin, maxMs || 1200);
    });
  }
  async function typeShortageSlowly(ctx) {
    if (ctx.state.halved) return;
    if (run && run.halvedOnce) { ctx.state.halved = true; return; }
    let inp = shortageInput(); const c = shortageCard();
    if (!inp || !c) return;
    const reqEl = $$('strong', c).find(s => /Required/i.test((s.parentElement || {}).textContent || '')) || requiredCell(c);
    const req = reqEl ? countOf(reqEl.textContent) : NaN;
    const cur = parseFloat(inp.value);
    const base = isFinite(req) && req > 0 ? req : cur;
    if (!isFinite(base) || base < 2) return;
    const target = Math.max(1, Math.round(base / 2));
    if (isFinite(cur) && cur <= target) return;
    ctx.state.halved = true; markChanged(); if (run) run.halvedOnce = true;
    ctx.state.typing = true;
    const suppress = () => { try { if (window.SCOPE) window.SCOPE._suppressShortageAutofocusUntil = Date.now() + 6000; } catch (e) {} };
    const placeCaret = (el) => { try { el.focus({ preventScroll: true }); const L = String(el.value || '').length; el.setSelectionRange(L, L); } catch (e) {} };
    suppress();
    await revealShortageInput(ctx, 'center');
    if (!ctx.alive()) { ctx.state.typing = false; return; }
    placeCaret(inp);
    const digits = String(target).split('');
    for (let i = 0; i < digits.length; i++) {
      if (!(await ctx.wait(i === 0 ? 350 : 200))) { ctx.state.typing = false; return; }
      inp = shortageInput() || inp;
      setValue(inp, digits.slice(0, i + 1).join(''));
      placeCaret(inp);
    }
    if (!(await waitForCardsRebuild(ctx, 1200))) { ctx.state.typing = false; return; }
    if (!(await ctx.wait(60))) { ctx.state.typing = false; return; }
    inp = shortageInput();
    if (inp) placeCaret(inp);
    await revealShortageInput(ctx, 'center');
    if (!ctx.alive()) { ctx.state.typing = false; return; }
    if (inp) placeCaret(inp);
    const narrated = !!(run && run.mode === 'auto' && run.audio);
    const deadline = performance.now() + 1600;
    while (ctx.alive()) {
      let left;
      if (narrated) { const r = Narration.remainingMs(); left = isFinite(r) ? (r - 1000) : (deadline - performance.now()); }
      else left = deadline - performance.now();
      if (left <= 0) break;
      if (!(await ctx.wait(Math.min(200, left)))) { ctx.state.typing = false; return; }
    }
    ctx.state.typing = false;
    try { const ae = doc.activeElement; if (ae && /^shortageAvail_/.test(ae.id || '')) ae.blur(); } catch (e) {}
    try { if (window.SCOPE) { window.SCOPE.focusedShortageBinIdx = null; window.SCOPE.focusedShortageCaret = null; } } catch (e) {}
    focusNext();
  }
  function halveFirstShortage(ctx) {
    if (ctx.state.halved) return; ctx.state.halved = true;
    if (run && run.halvedOnce) return;
    const c = shortageCard(); const inp = c && $('input[id^="shortageAvail_"]', c);
    if (!inp) return;
    const reqEl = $$('strong', c).find(s => /Required/i.test((s.parentElement || {}).textContent || '')) || requiredCell(c);
    const req = reqEl ? countOf(reqEl.textContent) : NaN;
    const cur = parseFloat(inp.value);
    const base = isFinite(req) && req > 0 ? req : cur;
    if (!isFinite(base) || base < 2) return;
    const target = Math.max(1, Math.round(base / 2));
    if (isFinite(cur) && cur <= target) return;
    markChanged(); if (run) run.halvedOnce = true;
    try { if (window.SCOPE) window.SCOPE._suppressShortageAutofocusUntil = Date.now() + 1800; } catch (e) {}
    setValue(inp, target);
    try { inp.blur(); } catch (e) {}
    try { if (window.SCOPE) { window.SCOPE.focusedShortageBinIdx = null; window.SCOPE.focusedShortageCaret = null; } } catch (e) {}
    refocusNextAfterRebuild();
  }

  const TOUR_CSS = `
:host{all:initial}
*{box-sizing:border-box}
/* #272: iOS Safari enlarges the text of some blocks after a turn to landscape (legacy text autosizing, applied while
   text-size-adjust is auto, the initial value). The tour sizes its own text, so it opts out on every element. */
.layer,.layer *{-webkit-text-size-adjust:100%;text-size-adjust:100%}
.layer{position:fixed;inset:0;pointer-events:none;font-family:var(--sans,'Manrope',system-ui,sans-serif);color:var(--ink,#1C1B17);-webkit-font-smoothing:antialiased}
svg.dim{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}
svg.dim path{pointer-events:auto;cursor:pointer;fill:rgba(var(--ink-deep-rgb,28,21,20),.66)}
.ring{position:fixed;border-radius:8px;pointer-events:none;box-shadow:0 0 0 2px rgba(var(--tan-lt-rgb,217,167,122),.95),0 0 0 7px rgba(var(--tan-lt-rgb,217,167,122),.22),0 0 26px rgba(var(--tan-lt-rgb,217,167,122),.35)}
.bridge{position:fixed;pointer-events:none;background:rgba(var(--tan-lt-rgb,217,167,122),.95)}
.pulse{position:fixed;border-radius:6px;pointer-events:none;border:2px dashed rgba(var(--tan-gold-rgb,212,168,92),1);animation:pl 1.5s ease-in-out infinite}
@keyframes pl{0%,100%{box-shadow:0 0 0 0 rgba(var(--tan-gold-rgb,212,168,92),.55)}50%{box-shadow:0 0 0 6px rgba(var(--tan-gold-rgb,212,168,92),0)}}
.tip{position:fixed;z-index:3;left:0;top:0;pointer-events:auto;background:var(--surface-2,#FBF8F1);color:var(--ink,#1C1B17);border:1px solid var(--border,#D4C9B3);border-top:3px solid var(--accent,#6B1E2A);border-radius:6px;box-shadow:0 22px 60px rgba(0,0,0,.42),0 6px 16px rgba(0,0,0,.22);padding:14px 16px 12px;opacity:0;transition:opacity .22s ease;max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);display:flex;flex-direction:column}
.tip.show{opacity:1}
.tip:not(.show){pointer-events:none}
.tip.glide{transition:opacity .22s ease,transform .28s ease}
.tip .arrow{position:absolute;width:12px;height:12px;background:var(--surface-2,#FBF8F1);border:1px solid var(--border,#D4C9B3);transform:rotate(45deg)}
.tip .arrow.up{top:-8px;border-right:none;border-bottom:none;border-color:var(--accent,#6B1E2A);background:var(--accent,#6B1E2A)}
.tip .arrow.down{bottom:-7px;border-left:none;border-top:none}
.tip .arrow.left{left:-7px;border-right:none;border-top:none}
.tip .arrow.right{right:-7px;border-left:none;border-bottom:none}
.tip .arrow[hidden]{display:none}
.head{display:flex;align-items:flex-start;gap:10px;margin:0 0 6px}
.kicker{font-family:var(--mono,'JetBrains Mono',monospace);font-size:11px;letter-spacing:.09em;text-transform:uppercase;color:var(--accent,#6B1E2A);font-weight:600;margin:2px 0 4px}
h2{font-family:var(--serif,'Cormorant Garamond',Georgia,serif);font-style:italic;font-weight:600;font-size:21px;line-height:1.15;margin:0;color:var(--ink,#1C1B17)}
.titles{flex:1;min-width:0}
.x{flex:none;width:30px;height:30px;margin-block: -4px 0; margin-inline: 0 -6px;border:1px solid transparent;border-radius:4px;background:transparent;color:var(--ink-2,#4A4840);display:grid;place-items:center;cursor:pointer;padding:0}
.x:hover{background:var(--accent-soft,#F0E4E0);color:var(--accent,#6B1E2A)}
.x svg{width:16px;height:16px}
.body{overflow:auto;min-height:0}
.text{font-size:14.5px;line-height:1.55;margin:0;color:var(--ink,#1C1B17)}
.text strong{color:var(--accent,#6B1E2A);font-weight:700}
.aud{margin:9px 0 0;padding:7px 9px;border-inline-start:3px solid var(--warm-tan,#6F4F2A);background:rgba(var(--tan-lt-rgb,217,167,122),.16);border-start-start-radius: 0; border-start-end-radius: 4px; border-end-end-radius: 4px; border-end-start-radius: 0;font-size:13px;line-height:1.45;color:var(--ink-1,#2C2A22)}
.aud b{font-family:var(--mono,'JetBrains Mono',monospace);font-size:10.5px;letter-spacing:.07em;text-transform:uppercase;color:var(--accent,#6B1E2A);margin-inline-end:6px;font-weight:700}
.prog{height:3px;background:rgba(var(--ink-rgb,28,27,23),.1);border-radius:2px;margin:10px 0 9px;overflow:hidden}
.prog i{display:block;height:100%;background:var(--accent,#6B1E2A);width:0;transition:width .3s ease}
.foot{display:flex;align-items:center;gap:6px;flex-wrap:nowrap}
.foot .sp{flex:1}
.count{font-family:var(--mono,'JetBrains Mono',monospace);font-size:11px;color:var(--ink-3,#807D72);letter-spacing:.04em;white-space:nowrap}
button.b{font-family:var(--mono,'JetBrains Mono',monospace);font-size:11px;letter-spacing:.08em;text-transform:uppercase;font-weight:600;padding:8px 12px;border-radius:3px;cursor:pointer;border:1px solid var(--border-strong,#A89A7E);background:transparent;color:var(--ink,#1C1B17);white-space:nowrap;min-height:34px}
button.b:hover{border-color:var(--accent,#6B1E2A);color:var(--accent,#6B1E2A)}
button.b.primary{background:var(--accent,#6B1E2A);border-color:var(--accent,#6B1E2A);color:var(--surface,#fff)}
button.b.primary:hover{filter:brightness(1.15);color:var(--surface,#fff)}
button.b[disabled]{opacity:.38;cursor:default}
button.ic{width:34px;height:34px;border-radius:50%;border:1px solid var(--border-strong,#A89A7E);background:transparent;color:var(--ink,#1C1B17);display:grid;place-items:center;cursor:pointer;padding:0;flex:none}
button.ic:hover{border-color:var(--accent,#6B1E2A);color:var(--accent,#6B1E2A)}
button.ic svg{width:16px;height:16px}
button.ic[hidden],button.b[hidden]{display:none}
button:focus-visible{outline:2px solid var(--accent,#6B1E2A);outline-offset:2px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
/* start dialog */
.backdrop{position:fixed;z-index:4;inset:0;cursor:pointer;background:rgba(var(--ink-deep-rgb,28,21,20),.6);pointer-events:auto;opacity:0;transition:opacity .2s ease}
.backdrop.show{opacity:1}
.modal{position:fixed;z-index:5;left:50%;top:50%;transform:translate(-50%,-50%) scale(.97);width:min(460px,calc(100vw - 24px));max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);overflow:auto;background:var(--surface,#fff);border:1px solid var(--border,#D4C9B3);border-top:3px solid var(--accent,#6B1E2A);border-radius:6px;box-shadow:0 24px 64px rgba(0,0,0,.34),0 6px 16px rgba(0,0,0,.18);padding:22px 24px 18px;pointer-events:auto;opacity:0;transition:opacity .2s ease,transform .2s ease}
.modal.show{opacity:1;transform:translate(-50%,-50%) scale(1)}
.modal h2{font-size:25px;font-weight:500}
.modal h2::before{content:'';display:inline-block;width:22px;height:1px;background:var(--accent,#6B1E2A);vertical-align:middle;margin-inline-end:10px;margin-bottom:4px}
.modal .intro{font-size:14.5px;line-height:1.55;color:var(--ink-2,#4A4840);margin:10px 0 16px}
.opts{display:grid;gap:10px}
.opt{display:flex;align-items:center;gap:12px;width:100%;text-align:start;padding:12px 14px;border-radius:5px;cursor:pointer;border:1px solid var(--border-strong,#A89A7E);background:var(--surface-2,#FBF8F1);color:var(--ink,#1C1B17);font:inherit}
.opt:hover{border-color:var(--accent,#6B1E2A)}
.opt.primary{background:var(--accent,#6B1E2A);border-color:var(--accent,#6B1E2A);color:var(--surface,#fff)}
.opt.primary:hover{filter:brightness(1.12)}
.opt .oi{flex:none;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;border:1px solid currentColor;opacity:.95}
.opt .oi svg{width:16px;height:16px}
.opt .ol{display:block;font-family:var(--mono,'JetBrains Mono',monospace);font-size:12px;letter-spacing:.08em;text-transform:uppercase;font-weight:700}
.opt .oh{display:block;font-size:13px;line-height:1.4;margin-top:3px;opacity:.88}
.soundrow{display:flex;align-items:center;gap:10px;margin:12px 0 0}
.soundrow .lbl{font-size:13px;color:var(--ink-2,#4A4840)}
/* Narration toggle greyed out when the audio file is not reachable (tour still runs, timed and silent). */
.soundrow.snd-unavailable .snd{opacity:.4;cursor:not-allowed}
.soundrow.snd-unavailable .lbl{opacity:.55}
button.ic[aria-pressed="false"]{color:var(--ink-3,#807D72)}
.modal .keys{display:none;font-size:13px;line-height:1.5;color:var(--ink-2,#4A4840);margin:6px 0 0}.modal .keys kbd{font-family:var(--mono,'JetBrains Mono',monospace);font-size:11.5px;border:1px solid var(--border-strong,#A89A7E);border-bottom-width:2px;border-radius:3px;padding:0 4px;background:var(--surface-2,#FBF8F1)}
@media (hover:hover) and (pointer:fine){.modal .keys{display:block}}
.rm .modal .keys{font-size:14px}
.modal .note{font-size:13px;line-height:1.5;color:var(--ink-2,#4A4840);margin:14px 0 0;padding-top:12px;border-top:1px solid var(--border,#D4C9B3)}
.modal .x{position:absolute;inset-inline-end:12px;top:12px;margin:0}
@media (max-height:520px){.modal{width:min(680px,calc(100vw - 24px));padding:14px 20px 12px}.modal h2{font-size:22px}.modal .intro{margin:6px 0 10px}.opts{grid-template-columns:1fr 1fr;gap:8px}.opt{padding:9px 11px;gap:10px}.opt .oi{width:32px;height:32px}.soundrow{margin-top:8px}.modal .note{margin-top:8px;padding-top:8px}.modal .x{top:8px;inset-inline-end:8px}}
/* readability mode and small screens */
.rm .text{font-size:16px}.rm .aud{font-size:15px}.rm h2{font-size:23px}.rm button.b{font-size:12.5px}.rm .count{font-size:12.5px}.rm .kicker{font-size:12px}
.rm .modal .intro,.rm .opt .oh{font-size:16px}.rm .modal .note{font-size:14px}.rm .opt .ol{font-size:13px}
.tight .tip{padding:11px 13px 10px}.tight h2{font-size:19px}.tight .text{font-size:14px;line-height:1.48}.tight.rm .text{font-size:15.5px}
.tight .aud{font-size:13px;margin-top:7px;padding:5px 8px}.tight.rm .aud{font-size:14px}.tight .prog{margin:8px 0 7px}
.tight button.b{padding:7px 10px;min-height:32px}.tight button.ic{width:32px;height:32px}
@media (prefers-reduced-motion: reduce){.tip,.tip.glide,.modal,.backdrop{transition:none}.pulse{animation:none}}
/* #755: "Audio content is not available.", 2 s, centred on the top or bottom edge (placeToast), never over the tooltip */
.toast{position:fixed;z-index:6;left:50%;transform:translateX(-50%);width:max-content;max-width:min(420px,calc(100vw - 32px));padding:9px 16px 10px;border:1px solid var(--border,#D4C9B3);border-top:3px solid var(--accent,#6B1E2A);border-radius:6px;background:var(--surface-2,#FBF8F1);color:var(--ink,#1C1B17);font-size:14px;line-height:1.45;font-weight:600;text-align:center;box-shadow:0 14px 40px rgba(0,0,0,.42),0 4px 12px rgba(0,0,0,.22);opacity:0;pointer-events:none;transition:opacity .2s ease}
.toast.at-bottom{bottom:calc(12px + env(safe-area-inset-bottom,0px))}.toast.at-top{top:calc(12px + env(safe-area-inset-top,0px))}
.toast.show{opacity:1;pointer-events:auto}
.rm .toast{font-size:16px}
@media (prefers-reduced-motion: reduce){.toast{transition:none}}
.nols :is(.kicker,.aud b,.count,button.b,.opt .ol){letter-spacing:normal}.nols h2{font-style:normal}
/* Language menu: the start dialog's language menu (two or more reachable languages only) */
.langrow{margin:12px 0 0;padding-top:10px;border-top:1px solid var(--border,#D4C9B3)}
.langbtn{display:inline-flex;align-items:center;gap:7px;min-height:34px;max-width:100%;padding:6px 10px;border:1px solid var(--border-strong,#A89A7E);border-radius:3px;background:transparent;color:var(--ink,#1C1B17);font:inherit;font-size:13px;line-height:1.3;cursor:pointer}
@media (hover:hover){.langbtn:hover{border-color:var(--accent,#6B1E2A);color:var(--accent,#6B1E2A)}.langopt:hover{background:rgba(var(--tan-lt-rgb,217,167,122),.2)}}
.langbtn svg{width:15px;height:15px;flex:none}.langbtn .ln{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.langbtn .cv{font-size:.8em;transition:transform .15s ease}.langbtn[aria-expanded="true"] .cv{transform:rotate(180deg)}
.langlist{list-style:none;margin:8px 0 0;padding:4px;border:1px solid var(--border,#D4C9B3);border-radius:5px;background:var(--surface-2,#FBF8F1);display:grid;grid-template-columns:repeat(var(--lang-cols,2),minmax(0,1fr));gap:2px;box-sizing:border-box}
.langlist li{display:flex;min-width:0}
.langlist.scrolls{overflow-y:auto;overscroll-behavior:contain}
.langlist.scrolls::-webkit-scrollbar{width:9px}.langlist.scrolls::-webkit-scrollbar-track{background:transparent}.langlist.scrolls::-webkit-scrollbar-thumb{background:var(--border-strong,#A89A7E);border:2px solid var(--surface-2,#FBF8F1);border-radius:5px}
.langmore{position:relative;height:0;pointer-events:none;display:none}.langmore.on{display:block}
.langmore::before{content:'';position:absolute;inset-inline-start:1px;inset-inline-end:1px;bottom:1px;height:10px;border-radius:0 0 4px 4px;background:linear-gradient(to bottom,transparent,var(--surface-2,#FBF8F1))}
.langmore svg{position:absolute;left:50%;bottom:-11px;width:24px;height:24px;margin-inline-start:-12px;padding:3px;box-sizing:border-box;border-radius:50%;background:var(--surface,#fff);border:1px solid var(--border-strong,#A89A7E);box-shadow:0 1px 4px rgba(0,0,0,.18);color:var(--accent,#6B1E2A);animation:langbob 1.5s ease-in-out 3}
@keyframes langbob{50%{transform:translateY(3px)}}
.langopt{display:block;flex:1 1 auto;min-width:0;width:100%;min-height:34px;padding:7px 10px;border:0;border-radius:3px;background:transparent;color:var(--accent,#6B1E2A);font:inherit;font-size:14px;line-height:1.3;text-align:start;cursor:pointer}
.langlist.measure{display:block}.langlist.measure li{display:block}.langlist.measure .langopt{width:max-content}.langlist.measure.min .langopt{width:min-content}
.langopt.opp{text-align:end}
.langopt[aria-current="true"]{color:var(--ink,#1C1B17);font-weight:700}.langopt[disabled]{opacity:.5;cursor:default}
.langmsg{margin:8px 0 0;font-size:13px;line-height:1.45;color:var(--accent,#6B1E2A)}.langmsg:empty{display:none}
.rm .langbtn{font-size:15px}.rm .langopt{font-size:16px}.rm .langmsg{font-size:14.5px}
@media (max-height:520px){.langrow{margin-top:8px;padding-top:8px}}
.langrow.split{margin:0;padding:0;border:0}.soundrow .langbtn.inline{margin-inline-start:auto}
.modal.langview>:not(.x):not(.langrow){display:none}
.modal.langview{width:min(680px,calc(100vw - 24px))}
.modal.langview .langrow{margin:0;padding:0;border:0}.modal.langview .langbtn{max-width:calc(100% - 52px)}.modal.langview .langlist{margin-top:10px}
@media (pointer:coarse){.langbtn,.langopt{min-height:44px}}
@media (prefers-reduced-motion: reduce){.langbtn .cv{transition:none}.langmore svg{animation:none}}
@media print{.layer{display:none}}

/* scope-fix:rtl (#790): right to left (the host inherits the page's dir) */
:host-context([dir="rtl"]) .k, :host-context([dir="rtl"]) kbd { unicode-bidi: isolate; }
`;
  const ICON = {
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/></svg>',
    x: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>',
    play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.8v10.4L13 8z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.8h2.8v10.4H4zM9.2 2.8H12v10.4H9.2z" fill="currentColor"/></svg>',
    steps: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8h9M8 4.5L11.5 8 8 11.5M14 3v10"/></svg>',
    soundOn: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6h2.4L8.5 3v10L4.9 10H2.5z" fill="currentColor" stroke="none"/><path d="M10.6 5.6a3.4 3.4 0 010 4.8M12.4 3.8a6 6 0 010 8.4"/></svg>',
    soundOff: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M2.5 6h2.4L8.5 3v10L4.9 10H2.5z" fill="currentColor" stroke="none"/><path d="M10.6 6l3.6 4M14.2 6l-3.6 4"/></svg>'
  };

  const RTLDIR = () => { try { return getComputedStyle(document.documentElement).direction === 'rtl'; } catch (e) { return false; } };
  let host = null, root = null, layer = null, svg = null, pathEl = null, tipEl = null, liveEl = null;
  let rings = [], pulses = [], bridges = [];
  function buildUI() {
    if (host) return;
    host = doc.createElement('div');
    host.id = 'scope-tour-host';
    host.setAttribute('data-scope-tour', '');
    try {
      const pl = String(doc.documentElement.getAttribute('lang') || '').toLowerCase(), cl = String(CONTENT.htmlLang || CONTENT.lang || 'en');
      if ((CONTENT.lang || (pl && pl.split('-')[0] !== 'en')) && cl.toLowerCase() !== pl) host.setAttribute('lang', cl);
    } catch (e) {  }
    host.style.cssText = 'position:fixed;inset:0;z-index:2147483000;pointer-events:none;';
    root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
    const style = doc.createElement('style'); style.textContent = TOUR_CSS; root.appendChild(style);
    layer = doc.createElement('div'); layer.className = 'layer'; root.appendChild(layer);
    liveEl = doc.createElement('div'); liveEl.className = 'sr'; liveEl.setAttribute('aria-live', 'polite'); layer.appendChild(liveEl);
    doc.body.appendChild(host);
    syncLayerClasses();
  }
  function syncLayerClasses() {
    if (!layer) return;
    layer.classList.toggle('rm', doc.body.classList.contains('readability-mode'));
    layer.classList.toggle('tight', vh() < 560 || vw() < 380);
    layer.classList.toggle('nols', /^(ar|he|fa|hi)(-|$)/i.test(String(doc.documentElement.getAttribute('lang') || '')));
  }
  function ensureOverlay() {
    if (svg) return;
    svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'dim'); svg.setAttribute('aria-hidden', 'true');
    pathEl = doc.createElementNS('http://www.w3.org/2000/svg', 'path'); pathEl.setAttribute('fill-rule', 'evenodd'); pathEl.setAttribute('data-act', 'dim'); pathEl.onclick = () => {};
    svg.appendChild(pathEl); layer.insertBefore(svg, layer.firstChild);
  }
  function roundedRectPath(r, rad) {
    const x = r.left, y = r.top, w = Math.max(0, r.width), h = Math.max(0, r.height), k = Math.min(rad, w / 2, h / 2);
    return `M${x + k},${y}H${x + w - k}A${k},${k} 0 0 1 ${x + w},${y + k}V${y + h - k}A${k},${k} 0 0 1 ${x + w - k},${y + h}H${x + k}A${k},${k} 0 0 1 ${x},${y + h - k}V${y + k}A${k},${k} 0 0 1 ${x + k},${y}Z`;
  }
  function holesPath(holes, rad) {
    const ov = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const groups = [];
    holes.filter(h => h && h.width > 0 && h.height > 0).forEach(r => {
      const hit = groups.filter(g => g.some(q => ov(q, r)));
      if (!hit.length) { groups.push([r]); return; }
      const merged = hit.reduce((a, g) => a.concat(g), []).concat([r]);
      hit.forEach(g => groups.splice(groups.indexOf(g), 1));
      groups.push(merged);
    });
    return groups.map(g => (g.length === 1 ? roundedRectPath(g[0], rad) : unionOutline(g, rad))).join('');
  }
  function unionOutline(rs, rad) {
    const xs = [...new Set([].concat(...rs.map(r => [r.left, r.right])))].sort((a, b) => a - b);
    const ys = [...new Set([].concat(...rs.map(r => [r.top, r.bottom])))].sort((a, b) => a - b);
    const nx = xs.length - 1, ny = ys.length - 1;
    const cov = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && rs.some(r => { const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2; return cx > r.left && cx < r.right && cy > r.top && cy < r.bottom; });
    const out = new Map(), key = (x, y) => x + ',' + y;
    const add = (x1, y1, x2, y2) => { const k = key(x1, y1); if (!out.has(k)) out.set(k, []); out.get(k).push([x1, y1, x2, y2]); };
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      if (!cov(i, j)) continue;
      const L = xs[i], R = xs[i + 1], T = ys[j], B = ys[j + 1];
      if (!cov(i, j - 1)) add(L, T, R, T);
      if (!cov(i + 1, j)) add(R, T, R, B);
      if (!cov(i, j + 1)) add(R, B, L, B);
      if (!cov(i - 1, j)) add(L, B, L, T);
    }
    const take = (k, dx, dy) => {
      const list = out.get(k); if (!list) return null;
      let i = 0;
      if (list.length > 1) i = Math.max(0, list.findIndex(e => dx * (e[3] - e[1]) - dy * (e[2] - e[0]) > 0));
      const e = list.splice(i, 1)[0]; if (!list.length) out.delete(k);
      return e;
    };
    let d = '';
    while (out.size) {
      const k0 = out.keys().next().value;
      let e = take(k0, 0, 0); const sx = e[0], sy = e[1], pts = [[e[0], e[1]]];
      for (let n = 0; n < 4096 && !(e[2] === sx && e[3] === sy); n++) {
        const nxt = take(key(e[2], e[3]), e[2] - e[0], e[3] - e[1]); if (!nxt) break;
        pts.push([nxt[0], nxt[1]]); e = nxt;
      }
      const v = pts.filter((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], c = pts[(i + 1) % pts.length]; return (p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0]) !== 0; });
      if (v.length < 4) continue;
      v.forEach((p, i) => {
        const a = v[(i + v.length - 1) % v.length], c = v[(i + 1) % v.length];
        const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(c[0] - p[0], c[1] - p[1]);
        const convex = (p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0]) > 0;
        const k = convex ? Math.min(rad, l1 / 2, l2 / 2) : 0;
        const ax = p[0] - (p[0] - a[0]) / l1 * k, ay = p[1] - (p[1] - a[1]) / l1 * k;
        const bx = p[0] + (c[0] - p[0]) / l2 * k, by = p[1] + (c[1] - p[1]) / l2 * k;
        d += (i ? 'L' : 'M') + ax + ',' + ay + (k > 0 ? `A${k},${k} 0 0 1 ${bx},${by}` : '');
      });
      d += 'Z';
    }
    return d;
  }
  function drawHoles(holes) {
    ensureOverlay();
    const W = vw(), H = vh();
    let d = `M0,0H${W}V${H}H0Z`;
    d += holesPath(holes, 8);
    pathEl.setAttribute('d', d);
    while (rings.length < holes.length) { const r = doc.createElement('div'); r.className = 'ring'; layer.appendChild(r); rings.push(r); }
    rings.forEach((r, i) => {
      const h = holes[i];
      if (!h || h.width <= 0) { r.style.display = 'none'; return; }
      r.style.display = ''; r.style.left = h.left + 'px'; r.style.top = h.top + 'px'; r.style.width = h.width + 'px'; r.style.height = h.height + 'px';
    });
    const br = [];
    for (let i = 0; i < holes.length; i++) for (let j = i + 1; j < holes.length; j++) {
      const a = holes[i], b = holes[j]; if (!a || !b || a.width <= 0 || a.height <= 0 || b.width <= 0 || b.height <= 0) continue;
      const l = Math.max(a.left, b.left), r = Math.min(a.right, b.right), t = Math.max(a.top, b.top), bt = Math.min(a.bottom, b.bottom);
      if (r <= l || bt <= t) continue;
      const ea = pad(a, -6), eb = pad(b, -6);
      if (ea.left < eb.right && eb.left < ea.right && ea.top < eb.bottom && eb.top < ea.bottom) continue;
      br.push({ left: l, top: t, width: r - l, height: bt - t });
    }
    while (bridges.length < br.length) { const e = doc.createElement('div'); e.className = 'bridge'; layer.appendChild(e); bridges.push(e); }
    bridges.forEach((e, i) => { const q = br[i]; if (!q) { e.style.display = 'none'; return; } e.style.display = ''; e.style.left = q.left + 'px'; e.style.top = q.top + 'px'; e.style.width = q.width + 'px'; e.style.height = q.height + 'px'; });
  }
  function drawPulses(rs) {
    while (pulses.length < rs.length) { const p = doc.createElement('div'); p.className = 'pulse'; layer.appendChild(p); pulses.push(p); }
    pulses.forEach((p, i) => {
      const r = rs[i];
      if (!r) { p.style.display = 'none'; return; }
      const q = pad(r, 3);
      p.style.display = ''; p.style.left = q.left + 'px'; p.style.top = q.top + 'px'; p.style.width = q.width + 'px'; p.style.height = q.height + 'px';
    });
  }
  function clearHighlights() {
    rings.forEach(r => r.remove()); rings = [];
    pulses.forEach(p => p.remove()); pulses = [];
    bridges.forEach(b => b.remove()); bridges = [];
    if (svg) { svg.remove(); svg = null; pathEl = null; }
  }

  function richText(parent, s) {
    String(s || '').split(/(\*\*[^*]+\*\*)/).forEach(part => {
      if (/^\*\*[^*]+\*\*$/.test(part)) { const b = doc.createElement('strong'); b.textContent = part.slice(2, -2); parent.appendChild(b); }
      else if (part) parent.appendChild(doc.createTextNode(part));
    });
  }
  function button(cls, act, label, html) {
    const b = doc.createElement('button'); b.type = 'button'; b.className = cls; b.setAttribute('data-act', act);
    if (label) b.setAttribute('aria-label', label);
    if (html) b.innerHTML = html;
    return b;
  }

  function buildTooltip() {
    if (tipEl) return tipEl;
    tipEl = doc.createElement('div'); tipEl.className = 'tip'; tipEl.setAttribute('role', 'dialog'); tipEl.setAttribute('aria-modal', 'false');
    tipEl.innerHTML = '<div class="arrow" hidden></div><div class="head"><div class="titles"><div class="kicker"></div><h2 id="sct-title"></h2></div></div><div class="body"><p class="text" id="sct-text"></p><p class="aud" hidden></p></div><div class="prog"><i></i></div><div class="foot"></div>';
    tipEl.setAttribute('aria-labelledby', 'sct-title');
    const x = button('x', 'close', T('close'), ICON.x); x.title = T('close') + ' (Esc)'; x.setAttribute('aria-keyshortcuts', 'Escape');
    $('.head', tipEl).appendChild(x);
    const foot = $('.foot', tipEl);
    const pp = button('ic', 'pause', T('pause'), ICON.pause); pp.classList.add('pp'); pp.title = T('pause');
    const mu = button('ic', 'mute', T('mute'), ICON.soundOn); mu.classList.add('mu'); mu.title = T('mute');
    const cnt = doc.createElement('span'); cnt.className = 'count';
    const sp = doc.createElement('span'); sp.className = 'sp';
    const back = button('b', 'back', null); back.textContent = T('back'); back.classList.add('bk'); back.title = T('back') + (RTLDIR() ? ' (\u2192)' : ' (\u2190)'); back.setAttribute('aria-keyshortcuts', RTLDIR() ? 'ArrowRight PageUp' : 'ArrowLeft PageUp');
    const next = button('b primary', 'next', null); next.textContent = T('next'); next.classList.add('nx'); next.title = T('next') + (RTLDIR() ? ' (\u2190)' : ' (\u2192)'); next.setAttribute('aria-keyshortcuts', RTLDIR() ? 'ArrowLeft PageDown' : 'ArrowRight PageDown');
    [pp, mu, cnt, sp, back, next].forEach(n => foot.appendChild(n));
    layer.appendChild(tipEl);
    return tipEl;
  }
  function fillTooltip(stepId, idx, total) {
    const c = (CONTENT.steps && CONTENT.steps[stepId]) || {};
    const t = buildTooltip();
    $('.kicker', t).textContent = T('stepOf').replace('{n}', idx + 1).replace('{total}', total);
    $('h2', t).textContent = c.title || '';
    const p = $('.text', t); p.textContent = ''; richText(p, c.text || '');
    const aud = $('.aud', t); aud.textContent = '';
    if (c.tip && c.tip.text) { const b = doc.createElement('b'); b.textContent = c.tip.label || ''; aud.appendChild(b); richText(aud, c.tip.text); aud.hidden = false; } else aud.hidden = true;
    $('.prog i', t).style.width = (((idx + 1) / total) * 100).toFixed(1) + '%';
    $('.count', t).textContent = '';
    const back = $('.bk', t), next = $('.nx', t);
    back.disabled = idx === 0;
    next.textContent = idx === total - 1 ? T('finish') : T('next');
    const auto = run && run.mode === 'auto';
    $('.pp', t).hidden = !auto; $('.mu', t).hidden = !auto || !run.audio || Narration.available === false;
    updateTransportButtons();
    liveEl.textContent = (c.title || '') + '. ' + String(c.text || '').replace(/\*\*/g, '');
  }
  function updateTransportButtons() {
    if (!tipEl || !run) return;
    const pp = $('.pp', tipEl), mu = $('.mu', tipEl);
    pp.innerHTML = run.paused ? ICON.play : ICON.pause; pp.setAttribute('aria-label', run.paused ? T('play') : T('pause')); pp.title = pp.getAttribute('aria-label');
    mu.innerHTML = run.muted ? ICON.soundOff : ICON.soundOn; mu.setAttribute('aria-label', run.muted ? T('unmute') : T('mute')); mu.title = mu.getAttribute('aria-label');
  }

  function placeTooltip(avoid, force) {
    const t = tipEl; if (!t) return;
    const W = vw(), H = vh(), M = 8, G = 14;
    const shortLandscape = W > H && H < 600;
    const maxW = Math.min(W - 2 * M, shortLandscape ? 540 : (layer.classList.contains('rm') ? 420 : 380));
    t.style.width = maxW + 'px';
    let tw = maxW, th = t.offsetHeight;
    const A = avoid ? clipToViewport(avoid) : null;
    const arrow = $('.arrow', t);
    let pos = null;
    if (A && A.width > 0 && A.height > 0) {
      const cx = A.left + A.width / 2, cy = A.top + A.height / 2;
      const measure = w => { t.style.width = w + 'px'; const h = t.offsetHeight; t.style.width = tw + 'px'; return h; };
      const minSide = layer.classList.contains('rm') ? 250 : 230;
      const sideFor = room => clamp(Math.floor(room), minSide, Math.min(maxW, 340));
      const roomR = W - A.right - G - M, roomL = A.left - G - M;
      const wR = sideFor(roomR), wL = sideFor(roomL);
      const hR = measure(wR), hL = wL === wR ? hR : measure(wL);
      const cands = {
        below: () => ({ left: clamp(cx - tw / 2, M, W - tw - M), top: A.bottom + G, w: tw, side: 'below' }),
        above: () => ({ left: clamp(cx - tw / 2, M, W - tw - M), top: A.top - G - th, w: tw, side: 'above' }),
        right: () => ({ left: A.right + G, top: clamp(cy - hR / 2, M, H - hR - M), w: wR, side: 'right', h: hR }),
        left: () => ({ left: A.left - G - wL, top: clamp(cy - hL / 2, M, H - hL - M), w: wL, side: 'left', h: hL })
      };
      const fits = p => { const h = p.h || th; return p.left >= M - 0.5 && p.top >= M - 0.5 && p.left + p.w <= W - M + 0.5 && p.top + h <= H - M + 0.5; };
      const landscape = W > H && H < 600;
      let order = landscape ? ['right', 'left', 'below', 'above'] : ['below', 'above', 'right', 'left'];
      if (force && order.indexOf(force) >= 0) order = [force].concat(order.filter(o => o !== force));
      for (const k of order) { const p = cands[k](); if (fits(p)) { pos = p; break; } }
      if (!pos) {
        const spots = [];
        [M, H - th - M].forEach(top => [M, (W - tw) / 2, W - tw - M].forEach(left => spots.push({ left: clamp(left, M, W - tw - M), top: clamp(top, M, H - th - M), w: tw, side: 'float' })));
        const overlap = p => { const x = Math.max(0, Math.min(p.left + p.w, A.right) - Math.max(p.left, A.left)); const y = Math.max(0, Math.min(p.top + th, A.bottom) - Math.max(p.top, A.top)); return x * y; };
        spots.sort((a, b) => overlap(a) - overlap(b) || Math.abs(a.left + a.w / 2 - W / 2) - Math.abs(b.left + b.w / 2 - W / 2));
        pos = spots[0];
      }
      t.style.width = pos.w + 'px';
      arrow.className = 'arrow'; arrow.hidden = pos.side === 'float';
      if (!arrow.hidden) {
        const h = pos.h || th;
        if (pos.side === 'below') { arrow.classList.add('up'); arrow.style.left = clamp(cx - pos.left - 6, 14, pos.w - 26) + 'px'; arrow.style.top = '-8px'; }
        if (pos.side === 'above') { arrow.classList.add('down'); arrow.style.left = clamp(cx - pos.left - 6, 14, pos.w - 26) + 'px'; arrow.style.top = ''; }
        if (pos.side === 'right') { arrow.classList.add('left'); arrow.style.top = clamp(cy - pos.top - 6, 14, h - 26) + 'px'; arrow.style.left = ''; }
        if (pos.side === 'left') { arrow.classList.add('right'); arrow.style.top = clamp(cy - pos.top - 6, 14, h - 26) + 'px'; arrow.style.left = ''; }
      }
    } else {
      pos = { left: (W - tw) / 2, top: (H - th) / 2, w: tw, side: 'center' }; arrow.hidden = true;
    }
    const finalH = t.offsetHeight;
    pos.top = clamp(pos.top, M, Math.max(M, H - finalH - M));
    pos.left = clamp(pos.left, M, Math.max(M, W - pos.w - M));
    t.style.transform = `translate(${Math.round(pos.left)}px,${Math.round(pos.top)}px)`;
    t.dataset.side = pos.side;
    return pos;
  }

  let toastEl = null, toastT = 0, toastRaf = 0, toastSig = '';
  function ensureToast() {
    if (toastEl && toastEl.isConnected) return toastEl;
    toastEl = doc.createElement('div'); toastEl.className = 'toast at-bottom'; toastEl.dir = 'auto';
    toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); toastEl.setAttribute('aria-atomic', 'true');
    layer.appendChild(toastEl);
    return toastEl;
  }
  function showToast(text) {
    if (!layer || !text) return;
    const t = ensureToast();
    clearTimeout(toastT); cancelAnimationFrame(toastRaf);
    t.textContent = text; toastSig = ''; placeToast(); t.classList.add('show');
    const follow = () => { placeToast(); toastRaf = requestAnimationFrame(follow); };
    toastRaf = requestAnimationFrame(follow);
    toastT = setTimeout(() => hideToast(false), 2000);
  }
  function hideToast(now) {
    clearTimeout(toastT); cancelAnimationFrame(toastRaf);
    const t = toastEl; if (!t) return;
    t.classList.remove('show');
    if (now) { t.remove(); toastEl = null; return; }
    toastT = setTimeout(() => { if (!t.classList.contains('show')) t.textContent = ''; }, 260);
  }
  function placeToast() {
    const t = toastEl; if (!t) return;
    const tip = tipEl && tipEl.classList.contains('show') ? tipEl.getBoundingClientRect() : null, hole = run && run.hole;
    const box = r => (r ? [r.left, r.top, r.width, r.height].map(Math.round).join(',') : '');
    const sig = [box(tip), box(hole), vw(), vh(), layer.className, t.textContent].join('|');
    if (sig === toastSig) return;
    toastSig = sig;
    const ov = (a, b) => (b ? Math.max(0, Math.min(a.right, b.left + b.width) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.top + b.height) - Math.max(a.top, b.top)) : 0);
    let best = null;
    ['at-bottom', 'at-top'].forEach(side => {
      t.classList.remove('at-bottom', 'at-top'); t.classList.add(side);
      const r = t.getBoundingClientRect(), cost = ov(r, tip) * 1e6 + ov(r, hole);
      if (!best || cost < best.cost) best = { side, cost };
    });
    t.classList.remove('at-bottom', 'at-top'); t.classList.add(best.side);
  }
  function audioNotice(spoke) {
    if (!run || run.mode !== 'auto' || !run.wantSound) return;
    if (spoke) { run.audioWorked = true; return; }
    if (run.audio && run.muted) return;
    if (run.noticed && !run.audioWorked) return;
    run.noticed = true; run.audioWorked = false;
    showToast(T('audioUnavailable'));
  }

  let modalEl = null, backdropEl = null, lastFocus = null, soundOn = true;
  let soundWish = true;
  function openModal() {
    if (run) return;
    loadContent().then(() => {
      buildUI(); syncLayerClasses();
      if (modalEl || run) return;
      Narration.preloadSegments();
      lastFocus = doc.activeElement;
      const m = CONTENT.modal || {};
      backdropEl = doc.createElement('div'); backdropEl.className = 'backdrop'; backdropEl.setAttribute('data-act', 'modal-close');
      modalEl = doc.createElement('div'); modalEl.className = 'modal'; modalEl.setAttribute('role', 'dialog'); modalEl.setAttribute('aria-modal', 'true'); modalEl.setAttribute('aria-labelledby', 'sct-mtitle');
      const h = doc.createElement('h2'); h.id = 'sct-mtitle'; h.textContent = m.title || '';
      const intro = doc.createElement('p'); intro.className = 'intro'; richText(intro, m.intro || '');
      const opts = doc.createElement('div'); opts.className = 'opts';
      const mk = (cls, act, icon, label, hint) => {
        const b = button('opt ' + cls, act, null, '<span class="oi">' + icon + '</span><span><span class="ol"></span><span class="oh"></span></span>');
        $('.ol', b).textContent = label || ''; $('.oh', b).textContent = hint || ''; return b;
      };
      const autoBtn = mk('primary', 'start-auto', ICON.play, m.autoLabel, m.autoHint);
      const manBtn = mk('', 'start-manual', ICON.steps, m.manualLabel, m.manualHint);
      opts.appendChild(autoBtn); opts.appendChild(manBtn);
      const row = doc.createElement('div'); row.className = 'soundrow';
      const snd = button('ic', 'sound', null, soundOn ? ICON.soundOn : ICON.soundOff); snd.classList.add('snd');
      const lbl = doc.createElement('span'); lbl.className = 'lbl';
      const syncSound = () => { snd.innerHTML = soundOn ? ICON.soundOn : ICON.soundOff; lbl.textContent = soundOn ? m.soundOn : m.soundOff; snd.setAttribute('aria-label', lbl.textContent); snd.title = lbl.textContent; };
      syncSound(); modalEl._syncSound = syncSound;
      row.appendChild(snd); row.appendChild(lbl);
      const applyAudioAvail = (ok) => {
        if (!modalEl || modalEl._syncSound !== syncSound) return;
        if (ok === false) {
          soundOn = false; modalEl._audioDisabled = true;
          row.classList.add('snd-unavailable');
          snd.disabled = true; snd.setAttribute('aria-disabled', 'true');
          syncSound();
        }
      };
      if (Narration.available === false && !(Narration.segBlobs && Object.keys(Narration.segBlobs).length)) applyAudioAvail(false);
      else { try { Narration.preloadSegments().then(applyAudioAvail); } catch (e) {} }
      const note = doc.createElement('p'); note.className = 'note'; richText(note, m.note || '');
      const keys = doc.createElement('p'); keys.className = 'keys';
      String(m.keys || '').split(/(\[\[[^\]]+\]\])/).forEach(part => {
        const k = /^\[\[([^\]]+)\]\]$/.exec(part);
        if (k) { const kb = doc.createElement('kbd'); kb.textContent = k[1]; keys.appendChild(kb); } else if (part) keys.appendChild(doc.createTextNode(part));
      });
      const x = button('x', 'modal-close', T('close'), ICON.x); x.title = T('close');
      [x, h, intro, opts, row, note].concat(m.keys ? [keys] : []).forEach(n => modalEl.appendChild(n));
      layer.appendChild(backdropEl); layer.appendChild(modalEl);
      addLangMenu(modalEl);
      { const b = backdropEl, md = modalEl; requestAnimationFrame(() => { if (b.isConnected) b.classList.add('show'); if (md.isConnected) md.classList.add('show'); }); }
      try { autoBtn.focus({ preventScroll: true }); } catch (e) { autoBtn.focus(); }
      armEvents();
      setTourFlag(true);
    });
  }
  function closeModal(keepUI) {
    if (!modalEl) return;
    const m = modalEl, b = backdropEl; modalEl = null; backdropEl = null;
    m.remove(); b.remove();
    if (!keepUI && !run) { setTourFlag(false); disarmEvents(); restoreFocus(); }
  }
  function restoreFocus() {
    const btn = doc.getElementById('scopeTourBtn');
    const f = (lastFocus && lastFocus.isConnected && lastFocus !== doc.body) ? lastFocus : btn;
    try { if (f && f.focus) f.focus({ preventScroll: true }); } catch (e) {}
  }

  function langApi() { try { const a = window.ScopeLanguages; return a && typeof a.list === 'function' && typeof a.go === 'function' ? a : null; } catch (e) { return null; } }
  function langList() {
    const a = langApi(); if (!a) return null;
    let l; try { l = a.list(); } catch (e) { return null; }
    if (!Array.isArray(l)) return null;
    l = l.filter(x => x && /^[a-z]{2,3}$/.test(x.code) && typeof x.name === 'string' && x.name.trim());
    const pl = String(doc.documentElement.getAttribute('lang') || 'en').trim().toLowerCase();
    const cur = l.find(x => pl === x.code || pl.indexOf(x.code + '-') === 0 || pl === String(x.lang || '').toLowerCase());
    return l.length > 1 && cur ? { list: l, cur } : null;
  }
  const langLabel = () => ((CONTENT.modal && CONTENT.modal.language) || DEFAULT_CONTENT.modal.language || 'Language');
  function placeLangBtn(md) {
    const r = md && md._langRow; if (!r) return;
    const b = r._btn, sound = $('.soundrow', md), view = md.classList.contains('langview');
    let short = false; try { short = window.matchMedia('(max-height: 520px)').matches; } catch (e) {  }
    const split = short && !!sound && !view;
    r.classList.toggle('split', split); b.classList.toggle('inline', split);
    if (split) { if (b.parentElement !== sound) sound.appendChild(b); if (r.previousElementSibling !== sound) sound.after(r); }
    else { if (b.parentElement !== r) r.prepend(b); if (!view && md.lastElementChild !== r) md.appendChild(r); }
    const ul = $('.langlist', r); if (ul) { if (b.parentElement === r) b.after(ul); else r.prepend(ul); if (r._more) ul.after(r._more); }
  }
  function addLangMenu(md) {
    const a = langApi(); if (!a || !md) return;
    const build = () => {
      if (modalEl !== md || md._langRow) return;
      const L = langList(); if (!L) return;
      const row = doc.createElement('div'); row.className = 'langrow';
      const b = button('langbtn', 'lang-menu', langLabel() + ': ' + L.cur.name, ICON.globe);
      b.title = b.getAttribute('aria-label'); b.setAttribute('aria-expanded', 'false');
      const nm = doc.createElement('span'); nm.className = 'ln'; nm.textContent = L.cur.name; nm.setAttribute('lang', L.cur.lang || L.cur.code); nm.setAttribute('translate', 'no');
      const cv = doc.createElement('span'); cv.className = 'cv'; cv.setAttribute('aria-hidden', 'true'); cv.textContent = '▾';
      b.appendChild(nm); b.appendChild(cv);
      const msg = doc.createElement('p'); msg.className = 'langmsg'; msg.setAttribute('role', 'alert');
      row.appendChild(b); row.appendChild(msg); md.appendChild(row);
      row._btn = b; row._langs = L; row._vp = innerWidth + 'x' + innerHeight; md._langRow = row;
      placeLangBtn(md);
    };
    try { if (typeof a.ready === 'function') { const p = a.ready(build); if (p && typeof p.then === 'function') p.then(build, () => {}); } else build(); } catch (e) {  }
  }
  function layLangList() {
    const md = modalEl, r = md && md._langRow, ul = r && $('.langlist', r); if (!ul) return;
    const wasView = md.classList.contains('langview');
    r._vp = innerWidth + 'x' + innerHeight;
    md.classList.remove('langview'); ul.classList.remove('scrolls'); ul.style.removeProperty('max-height'); placeLangBtn(md);
    const items = $$('.langopt', ul), n = items.length;
    items.forEach(o => { o.classList.remove('opp'); o.style.removeProperty('padding-inline-end'); });
    const widest = min => { ul.classList.add('measure'); ul.classList.toggle('min', min); const w = Math.max.apply(null, items.map(o => o.getBoundingClientRect().width)); ul.classList.remove('measure', 'min'); return Math.ceil(w) + 1; };
    const wide = widest(false), word = widest(true);
    const cols = w => { const cs = getComputedStyle(ul), g = parseFloat(cs.columnGap) || 0, inner = ul.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0); return Math.max(1, Math.min(n, Math.floor((inner + g) / (w + g)))); };
    const even = c => { while (c > 1 && Math.ceil(n / (c - 1)) === Math.ceil(n / c)) c--; return c; };
    const set = c => { ul.style.setProperty('--lang-cols', String(c)); return c; };
    const over = () => md.scrollHeight > md.clientHeight + 1;
    const c0 = set(even(cols(wide)));
    if (!over() && Math.ceil(n / c0) <= 6) { alignOpp(ul, items); return; }
    md.classList.add('langview'); placeLangBtn(md);
    let c = set(even(cols(wide)));
    const most = cols(word);
    while (over() && c < most) c = set(c + 1);
    if (!wasView) md.scrollTop = 0;
    if (over()) {
      const room = ul.getBoundingClientRect().height - (md.scrollHeight - md.clientHeight);
      ul.classList.add('scrolls'); ul.style.maxHeight = Math.floor(room) + 'px'; ul.scrollTop = 0;
      const u = ul.getBoundingClientRect();
      let h = 0; items.forEach(o => { const a = o.getBoundingClientRect(), cut = a.top - u.top + a.height * 0.7; if (cut <= room && cut > h) h = cut; });
      ul.style.maxHeight = Math.max(Math.floor(h), 60) + 'px'; md.scrollTop = 0;
    }
    alignOpp(ul, items);
    langMore(r);
  }
  function alignOpp(ul, items) {
    const pdir = getComputedStyle(ul).direction === 'rtl' ? 'rtl' : 'ltr';
    const opp = items.filter(o => { const t = o.firstElementChild; return t && (t.dir === 'rtl' || t.dir === 'ltr') && t.dir !== pdir; });
    if (!opp.length) return;
    const colw = {};
    items.forEach(o => { const k = Math.round(o.getBoundingClientRect().left), t = o.firstElementChild, w = t ? t.getBoundingClientRect().width : 0; colw[k] = Math.max(colw[k] || 0, w); });
    opp.forEach(o => {
      const a = o.getBoundingClientRect(), cs = getComputedStyle(o), ps = parseFloat(pdir === 'rtl' ? cs.paddingRight : cs.paddingLeft) || 0, pe = parseFloat(pdir === 'rtl' ? cs.paddingLeft : cs.paddingRight) || 0;
      o.classList.add('opp'); o.style.setProperty('padding-inline-end', Math.max(pe, a.width - ps - colw[Math.round(a.left)]).toFixed(2) + 'px');
    });
  }
  function langMore(r) { const ul = r && $('.langlist', r); if (r && r._more) r._more.classList.toggle('on', !!ul && ul.scrollTop + ul.clientHeight < ul.scrollHeight - 2); }
  function toggleLangMenu(open) {
    const md = modalEl, r = md && md._langRow; if (!r) return;
    const b = r._btn; if (open === undefined) open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
    const old = $('.langlist', r); if (old) old.remove();
    if (r._more) { r._more.remove(); r._more = null; }
    if (!open) { if (md.classList.contains('langview')) { md.classList.remove('langview'); placeLangBtn(md); md.scrollTop = r._back || 0; } return; }
    if (!old) r._back = md.scrollTop;
    const ul = doc.createElement('ul'); ul.className = 'langlist'; ul.setAttribute('translate', 'no'); ul.setAttribute('aria-label', langLabel());
    r._langs.list.forEach(l => {
      const li = doc.createElement('li'), o = button('langopt', 'lang:' + l.code, null), s = doc.createElement('span');
      s.textContent = l.name; s.setAttribute('lang', l.lang || l.code); s.dir = l.dir === 'rtl' ? 'rtl' : (l.dir === 'ltr' ? 'ltr' : 'auto');
      o.setAttribute('lang', l.lang || l.code); o.appendChild(s);
      if (l.code === r._langs.cur.code) o.setAttribute('aria-current', 'true');
      li.appendChild(o); ul.appendChild(li);
    });
    const more = doc.createElement('div'); more.className = 'langmore'; more.setAttribute('aria-hidden', 'true');
    more.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
    r._more = more; ul.addEventListener('scroll', () => langMore(r), { passive: true });
    if (b.parentElement === r) b.after(ul); else r.prepend(ul);
    ul.after(more);
    layLangList();
    const first = $('.langopt:not([aria-current])', ul) || $('.langopt', ul);
    try { first.focus({ preventScroll: true }); } catch (e) {  }
  }
  function pickLang(code) {
    const r = modalEl && modalEl._langRow, a = langApi(); if (!r || !a) return;
    const b = r._btn, msg = $('.langmsg', r);
    if (code === r._langs.cur.code) { toggleLangMenu(false); try { b.focus(); } catch (e) {} return; }
    if (!r._langs.list.some(l => l.code === code) || r._going) return;
    if (!/(^|[?&])tour(=|&|$)/.test(location.search)) setTourFlag(true);
    msg.textContent = ''; r._going = true;
    $$('.langopt', r).forEach(o => { o.disabled = true; });
    const done = res => {
      if (res && res.ok === false) {
        r._going = false; $$('.langopt', r).forEach(o => { o.disabled = false; });
        msg.textContent = String(res.message || ''); toggleLangMenu(false); try { b.focus(); } catch (e) {}
      }
    };
    let p; try { p = a.go(code, { keep: ['tour'], silent: true }); } catch (e) { p = { ok: false }; }
    if (p && typeof p.then === 'function') p.then(done, () => done({ ok: false })); else done(p);
  }
  function langKey(e) {
    const r = modalEl && modalEl._langRow, ul = r && $('.langlist', r); if (!ul) return false;
    const items = $$('.langopt', ul).filter(o => !o.disabled), b = r._btn, act = root.activeElement, i = items.indexOf(act);
    const to = n => { e.stopPropagation(); e.preventDefault(); if (items[n]) items[n].focus(); return true; };
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); toggleLangMenu(false); try { b.focus(); } catch (x) {} return true; }
    if (!items.length || (i < 0 && act !== b)) return false;
    if (e.key === 'ArrowDown') return to(i < 0 ? 0 : (i + 1) % items.length);
    if (e.key === 'ArrowUp') return to(i < 0 ? items.length - 1 : (i - 1 + items.length) % items.length);
    if (e.key === 'Home' && i >= 0) return to(0);
    if (e.key === 'End' && i >= 0) return to(items.length - 1);
    return false;
  }

  let run = null;
  let tracker = 0;

  function stepOrder() {
    return Object.keys(CONTENT.steps || {}).filter(id => STEPS[id]);
  }
  function exists(spec) {
    if (!spec) return false;
    if (Array.isArray(spec)) return spec.some(exists);
    if (typeof spec === 'function') { try { return exists(spec()); } catch (e) { return false; } }
    if (spec instanceof Element) return true;
    return !!$(spec);
  }
  function stepExists(id) { const d = STEPS[id]; try { if (d.when && !d.when()) return false; } catch (e) { return false; } return exists(d.el); }
  function recount() {
    if (!run) return;
    run.countList = run.order.filter((id, k) => k <= run.idx ? run.countList.indexOf(id) >= 0 : (STEPS[id].dynamic || stepAvailable(id)));
  }
  function stepAvailable(id) {
    const d = STEPS[id];
    try { if (d.when && !d.when()) return false; } catch (e) { return false; }
    if (d.toc) return !!$(Array.isArray(d.el) ? d.el[0] : d.el) || typeof d.el === 'function';
    if (d.enter) return true;
    return resolve(d.el).length > 0;
  }

  function start(mode) {
    if (run) stop(false);
    buildUI(); syncLayerClasses();
    const wantAudio = mode === 'auto' && soundOn;
    if (wantAudio) Narration.unlock();
    closeModal(true);
    Narration.preload();
    snapshot();
    doc.documentElement.style.scrollBehavior = 'auto';
    const order = stepOrder();
    run = { mode, audio: wantAudio, muted: !wantAudio, paused: false, idx: -1, token: 0, order, visited: {}, hole: null };
    run.wantSound = mode === 'auto' && soundWish; ensureToast();
    run.countList = order.filter(id => STEPS[id].dynamic || stepExists(id));
    armEvents();
    buildTooltip(); tipEl.classList.remove('show');
    ensureOverlay();
    track();
    go(0, 1);
  }

  function makeCtx(token) {
    const alive = () => run && run.token === token;
    const ctx = {
      state: {},
      firstVisit: false,
      alive,
      wait(ms) {
        return new Promise(res => {
          let left = ms, last = performance.now();
          const tick = () => {
            if (!alive()) return res(false);
            const now = performance.now();
            if (!run.paused) left -= now - last;
            last = now;
            if (left <= 0) return res(true);
            setTimeout(tick, Math.min(60, Math.max(10, left)));
          };
          setTimeout(tick, Math.min(60, Math.max(0, ms)));
        });
      },
      frame() { return new Promise(res => requestAnimationFrame(() => res(alive()))); },
      scrollTo(y) { return smoothScroll(y, alive); }
    };
    return ctx;
  }

  async function go(target, dir) {
    try { await goStep(target, dir); }
    catch (e) { try { console.warn('[scope-tour]', e); } catch (_) {} if (run) stop(false); }
  }
  async function goStep(target, dir) {
    if (!run) return;
    const order = run.order;
    let i = target;
    while (i >= 0 && i < order.length && !stepAvailable(order[i])) i += dir;
    if (i < 0) { i = run.idx >= 0 ? run.idx : 0; if (!stepAvailable(order[i])) return; }
    if (i >= order.length) return finish();
    const token = ++run.token;
    Narration.stop();
    const prevId = order[run.idx];
    if (prevId && run.stepCtx) { try { const d = STEPS[prevId]; if (d.leave) { const lv = d.leave(run.stepCtx); if (lv && typeof lv.then === 'function') await lv; } } catch (e) {} if (!run || run.token !== token) return; }
    if (prevId === 'preset') recount();
    const fromHole = run.hole;
    run.idx = i; run.paused = false;
    const id = order[i], def = STEPS[id];
    const ctx = makeCtx(token); run.stepCtx = ctx;
    ctx.firstVisit = !run.visited[id]; run.visited[id] = true;
    if (tipEl) tipEl.classList.remove('show');
    run.current = null;

    try { if (def.toc) { if (!Page.tocOpen()) { Page.setToc(true); await ctx.wait(320); } } else if (Page.tocOpen()) { Page.setToc(false); await ctx.wait(300); } } catch (e) {}
    if (!ctx.alive()) return;
    if (def.enter) { let ok = true; try { ok = await def.enter(ctx); } catch (e) { ok = false; } if (!ctx.alive()) return; if (ok === false) return go(i + dir, dir); }
    let els = resolve(def.el);
    if (!els.length) { await ctx.wait(150); if (!ctx.alive()) return; els = resolve(def.el); }
    if (!els.length) return go(i + dir, dir);

    fillTooltip(id, visibleIndex(i), visibleTotal());
    syncLayerClasses();
    const fixed = els.every(isFixedEl);
    await scrollIntoPlace(els.concat(resolve(def.extra)), fixed, ctx, fromHole);
    if (!ctx.alive()) return;
    run.current = { id, def, ctx, side: null, lastAvoidKey: '' };
    layoutCurrent(true);
    if (def.keep && isPhone()) { await keepInView(ctx, def); if (!ctx.alive()) return; layoutCurrent(false); }
    markAim(run.current);
    tipEl.classList.add('show');
    try { const nx = $('.nx', tipEl); nx.focus({ preventScroll: true }); } catch (e) {}

    const cur = run.current;
    if (def.act) cur.busy = true;
    const acting = def.act ? Promise.resolve().then(() => def.act(ctx)).catch(() => {}).then(() => { cur.busy = false; }) : Promise.resolve();
    if (run.mode === 'auto') {
      let spoke = false, spent = 0;
      if (run.audio && Narration.has(id)) { Narration.setMuted(run.muted); spoke = await Narration.play(id, () => !ctx.alive(), () => !!(run && run.paused)); spent = Narration.spentMs || 0; }
      if (!ctx.alive()) return;
      audioNotice(spoke);
      if (!spoke) {
        const c = (CONTENT.steps || {})[id] || {};
        const ms = run.audio ? Math.max(2600, words(c.narration) * 400 + 600) : Math.max(4500, words((c.text || '') + ' ' + ((c.tip && c.tip.text) || '')) * 270 + 1600);
        if (!(await ctx.wait(Math.max(0, ms - spent)))) return;
      }
      await acting;
      if (!(await ctx.wait(150))) return;
      go(i + 1, 1);
    }
  }
  function visibleIndex(i) {
    const v = run.countList, id = run.order[i];
    let k = v.indexOf(id);
    if (k < 0) { k = 0; for (let j = 0; j < i; j++) if (v.indexOf(run.order[j]) >= 0) k++; if (v.indexOf(id) < 0) v.splice(k, 0, id); }
    return k;
  }
  function visibleTotal() { return run.countList.length; }

  function next() { if (!run || run.finishing) return; if (run.idx >= run.order.length - 1) return finish(); go(run.idx + 1, 1); }
  function back() { if (!run || run.finishing || run.idx <= 0) return; go(run.idx - 1, -1); }

  async function finish() {
    if (!run || run.finishing) return;
    run.finishing = true;
    const token = ++run.token;
    Narration.stop();
    const id = run.order[run.idx];
    if (id && run.stepCtx) { try { const d = STEPS[id]; if (d.leave) d.leave(run.stepCtx); } catch (e) {} }
    if (tipEl) tipEl.classList.remove('show');
    run.current = null;
    clearHighlights();
    try { Page.setToc(false); } catch (e) {}
    const alive = () => run && run.token === token;
    await smoothScroll(0, alive);
    if (alive()) stop(true);
  }

  function stop(finished) {
    if (!run) { closeModal(); return; }
    const r = run; run = null;
    cancelAnimationFrame(tracker);
    try { const id = r.order[r.idx]; if (!finished && id && r.stepCtx) { const d = STEPS[id]; if (d.leave) d.leave(r.stepCtx); } } catch (e) {}
    Narration.stop();
    restore();
    clearHighlights();
    if (tipEl) { tipEl.remove(); tipEl = null; }
    hideToast(true);
    closeModal(true);
    disarmEvents();
    restoreFocus();
  }

  let scrollAnim = null;
  function smoothScroll(y, alive, onFrame) {
    const max = Math.max(0, doc.documentElement.scrollHeight - vh());
    const to = clamp(Math.round(y), 0, max), from = window.scrollY;
    if (Math.abs(to - from) < 2) { if (onFrame) onFrame(1); return Promise.resolve(true); }
    if (reducedMotion()) { window.scrollTo(0, to); if (onFrame) onFrame(1); return Promise.resolve(true); }
    const dist = Math.abs(to - from), dur = clamp(220 + Math.sqrt(dist) * 11, 280, 950);
    if (scrollAnim) scrollAnim.cancelled = true;
    const anim = { cancelled: false }; scrollAnim = anim;
    return new Promise(res => {
      const t0 = performance.now();
      const step = now => {
        if (anim.cancelled || (alive && !alive())) { anim.done = true; return res(false); }
        const t = Math.min(1, (now - t0) / dur), e = ease(t);
        window.scrollTo(0, from + (to - from) * e);
        if (onFrame) onFrame(e);
        if (t < 1) requestAnimationFrame(step); else { anim.done = true; res(true); }
      };
      requestAnimationFrame(step);
    });
  }
  function insets(fixed) {
    if (fixed) return { top: 8, bottom: 8 };
    const shy = $('#stickyShyHeader');
    const shyBottom = shy && !shy.hidden ? Math.max(0, shy.getBoundingClientRect().bottom) : 0;
    return { top: Math.max(60, shyBottom + 10), bottom: Page.stickyBarHeight() + 10 };
  }
  function revealInContainers(el) {
    for (let p = el.parentElement; p && p !== doc.body && p !== doc.documentElement; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 2) {
        const pr = p.getBoundingClientRect(), r = el.getBoundingClientRect();
        if (r.top < pr.top + 8 || r.bottom > pr.bottom - 8) p.scrollTop += (r.top - pr.top) - (pr.height - Math.min(r.height, pr.height)) / 2;
      }
    }
  }
  async function scrollIntoPlace(els, fixed, ctx, fromHole) {
    const primary = els[0];
    run.tallTop = null; run.peek = false;
    revealInContainers(primary);
    if (!fixed) { const moving = els.filter(e => !isFixedEl(e)); if (moving.length) els = moving; }
    const R0 = unionRects(els.map(rectOf).map(r => pad(r, 6)));
    if (!R0) return;
    const def0 = STEPS[run.order[run.idx]] || {};
    let res = 0; try { res = def0.reserve ? +def0.reserve() || 0 : 0; } catch (e) {}
    const R = res ? Object.assign({}, R0, { bottom: R0.bottom + res, height: R0.height + res }) : R0;
    let targetY = window.scrollY;
    if (!fixed) {
      const H = vh(), W = vw(), ins = insets(false);
      const band = H - ins.top - ins.bottom;
      const tw = Math.min(W - 16, 380);
      const th = (tipEl && tipEl.offsetHeight) || 220;
      const sideRoom = Math.max(W - R.right, R.left) >= (W > H && H < 600 ? (layer && layer.classList.contains('rm') ? 250 : 230) + 22 : Math.min(tw, 340) + 30);
      const fullyVisible = R.top >= ins.top && R.bottom <= H - ins.bottom;
      let desiredTop;
      const G = 14, M = 8;
      const tall = !sideRoom && R.height + G + th > H - ins.top - M;
      if (tall) {
        const aboveRoom = (H - ins.bottom) - (M + th + G + 4);
        const peekRoom = (H - M - th - G) - ins.top;
        if (aboveRoom >= 110 || aboveRoom >= peekRoom) run.tallTop = Math.max(ins.top, M + th + G + 4);
        else { run.tallTop = ins.top; run.peek = 'bottom'; }
      }
      if (tall) desiredTop = run.tallTop;
      else if (R.height <= band) {
        if (sideRoom) desiredTop = ins.top + (band - R.height) / 2;
        else if (R.height + 14 + th <= H - ins.top - 8) {
          const blockH = R.height + 14 + th;
          desiredTop = ins.top + Math.max(0, (H - ins.top - 8 - blockH) / 2);
        } else desiredTop = ins.top + Math.max(0, (band - R.height) / 2);
        const tipFitsNow = sideRoom || (R.top - ins.top >= th + 22) || (H - R.bottom >= th + 22);
        if (fullyVisible && tipFitsNow) desiredTop = R.top;
      } else desiredTop = ins.top;
      targetY = window.scrollY + (R.top - desiredTop);
    }
    const animateHole = (e) => {
      if (!fromHole) return;
      const now = currentHoles();
      if (!now.length) return;
      const u = unionRects(now);
      const lerp = (a, b) => a + (b - a) * e;
      const h = { left: lerp(fromHole.left, u.left), top: lerp(fromHole.top, u.top), right: lerp(fromHole.right, u.right), bottom: lerp(fromHole.bottom, u.bottom) };
      h.width = h.right - h.left; h.height = h.bottom - h.top;
      drawHoles([h]); drawPulses([]);
    };
    run.layoutTarget = els;
    if (!fixed) {
      await smoothScroll(targetY, ctx.alive, animateHole);
      for (let k = 0; k < 3 && ctx.alive(); k++) {
        if (!(await ctx.wait(k === 0 ? 70 : 140))) return;
        const live = resolve(run.layoutTarget); if (!live.length) return;
        const R2a = unionRects(live.map(rectOf).map(r => pad(r, 6)));
        const R2 = res ? Object.assign({}, R2a, { bottom: R2a.bottom + res, height: R2a.height + res }) : R2a;
        const ins = insets(false), H = vh();
        const off = run.tallTop != null ? R2.top - run.tallTop : R2.height <= H - ins.top - ins.bottom ? (R2.top < ins.top ? R2.top - ins.top : (R2.bottom > H - ins.bottom ? R2.bottom - (H - ins.bottom) : 0)) : R2.top - ins.top;
        if (Math.abs(off) < 12) break;
        await smoothScroll(window.scrollY + off, ctx.alive, null);
      }
    }
    else if (fromHole && !reducedMotion()) {
      const t0 = performance.now(), dur = 300;
      while (ctx.alive()) { const t = Math.min(1, (performance.now() - t0) / dur); animateHole(ease(t)); if (t >= 1) break; await ctx.frame(); }
    }
  }
  function clipY(h, top, bottom) {
    const t = Math.max(h.top, top), bt = Math.min(h.bottom, bottom);
    return { left: h.left, right: h.right, width: h.width, top: t, bottom: Math.max(t, bt), height: Math.max(0, bt - t) };
  }
  function currentHoles() {
    if (!run) return [];
    const d = run.current ? run.current.def : (run.idx >= 0 ? STEPS[run.order[run.idx]] : null);
    if (!d) return [];
    const els = resolve(d.el), ex = resolve(d.extra);
    let holes;
    if (d.separate) holes = els.concat(ex).map(rectOf).map(r => pad(r, 6));
    else { const u = unionRects(els.concat(ex).map(rectOf)); holes = u ? [pad(u, 6)] : []; }
    if (!d.separate && holes.length && typeof d.padTop === 'number') { const h = holes[0]; h.top += 6 - d.padTop; h.height = h.bottom - h.top; }
    if (els.length && !els.every(isFixedEl)) {
      const shy = $('#stickyShyHeader');
      const topLim = shy && !shy.hidden && isShown(shy) ? shy.getBoundingClientRect().bottom + 2 : -Infinity;
      const botLim = vh() - Page.stickyBarHeight() - 2;
      holes = holes.map((h, k) => {
        const src = (d.separate ? els.concat(ex)[k] : null);
        if (src && isFixedEl(src)) return h;
        return clipY(h, topLim, botLim);
      });
    }
    if (run.peek && tipEl && !tipBeside()) {
      const th = tipEl.offsetHeight;
      holes = holes.map(h => run.peek === 'bottom' ? clipY(h, -Infinity, vh() - 8 - th - 14) : clipY(h, 8 + th + 14, Infinity));
    }
    return holes;
  }
  function clipPulses(rs, src) {
    if (!rs.length || !src.length || src.some(isFixedEl)) return rs;
    const shy = $('#stickyShyHeader');
    let top = shy && !shy.hidden && isShown(shy) ? shy.getBoundingClientRect().bottom + 2 : -Infinity;
    let bottom = vh() - Page.stickyBarHeight() - 2;
    if (run && run.peek && tipEl && !tipBeside()) { const th = tipEl.offsetHeight; if (run.peek === 'bottom') bottom = Math.min(bottom, vh() - 8 - th - 14); else top = Math.max(top, 8 + th + 14); }
    return rs.map(r => clipY(r, top + 3, bottom - 3)).filter(r => r.height > 0);
  }

  function layoutCurrent(initial) {
    if (!run || !run.current) return;
    const cur = run.current, d = cur.def;
    const holes = currentHoles();
    if (!holes.length) return;
    const pr = resolve(d.pulse);
    const prr = pr.map(rectOf);
    const sig = holes.concat(prr).map(r => [r.left, r.top, r.width, r.height].map(Math.round).join(',')).join(';') + '|' + vw() + 'x' + vh();
    if (!initial && sig === cur.drawSig) return;
    cur.drawSig = sig;
    drawHoles(holes);
    drawPulses(clipPulses(d.pulseUnion ? (prr.length ? [unionRects(prr)] : []) : prr, pr));
    const avoid = unionRects(holes);
    run.hole = clipToViewport(avoid);
    const key = [Math.round(avoid.width), Math.round(avoid.height), vw(), vh()].join('|');
    const pos = placeTooltip(avoid, cur.lastAvoidKey === key || initial ? cur.side : null);
    if (pos && pos.side === 'float' && !run.peek) {
      const th = tipEl.offsetHeight, H = vh();
      let shift = 0;
      if (!resolve(d.el).every(isFixedEl)) {
        const R = unionRects(resolve(d.el).concat(resolve(d.extra)).map(rectOf));
        const maxY = Math.max(0, doc.documentElement.scrollHeight - H);
        if (R) shift = clamp(Math.round(R.top - 6 - insets(false).top), 0, Math.max(0, maxY - window.scrollY));
      }
      const below = (H - 8 - th - 14) - (Math.max(0, avoid.top) - shift);
      const above = Math.min(H, avoid.bottom) - (8 + th + 14);
      if (Math.max(below, above) >= 32) {
        run.peek = below >= above ? 'bottom' : 'top';
        if (run.peek === 'bottom' && shift > 4) smoothScroll(window.scrollY + shift, cur.ctx.alive);
        cur.drawSig = ''; cur.lastAvoidKey = ''; cur.side = null;
        return layoutCurrent(initial);
      }
    }
    if (pos) {
      if (!initial && cur.side && pos.side !== cur.side) { tipEl.classList.add('glide'); clearTimeout(cur.glideT); cur.glideT = setTimeout(() => tipEl && tipEl.classList.remove('glide'), 320); }
      cur.side = pos.side;
    }
    cur.lastAvoidKey = key;
  }
  function track() {
    cancelAnimationFrame(tracker);
    let n = 0, dn = 0, lastView = '';
    const loop = () => {
      if (!run) return;
      const c = run.current;
      if (c) {
        const view = window.scrollX + ',' + window.scrollY + ',' + vw() + ',' + vh();
        if (c.busy || view !== lastView || (++n % 6) === 0) { lastView = view; try { layoutCurrent(false); } catch (e) {} }
        if ((++dn % 8) === 0) { try { driftCheck(c); } catch (e) {} }
      }
      tracker = requestAnimationFrame(loop);
    };
    tracker = requestAnimationFrame(loop);
  }

  let armed = false;
  function inHost(e) { const p = e.composedPath ? e.composedPath() : []; return p.indexOf(host) >= 0; }
  function actOf(e) {
    const p = e.composedPath ? e.composedPath() : [];
    for (const n of p) { if (n === host) break; if (n && n.getAttribute && n.getAttribute('data-act')) return n.getAttribute('data-act'); }
    return null;
  }
  function onClick(e) {
    if (!host || !inHost(e)) return;
    e.stopPropagation();
    const act = actOf(e);
    if (!act) return;
    e.preventDefault();
    handleAct(act);
  }
  function swallow(e) { if (host && inHost(e)) e.stopPropagation(); }
  function handleAct(act) {
    if (/^lang:[a-z]{2,3}$/.test(act)) { pickLang(act.slice(5)); return; }
    switch (act) {
      case 'dim': case 'close': stop(false); break;
      case 'next': next(); break;
      case 'back': back(); break;
      case 'pause': togglePause(); break;
      case 'mute': if (run) { run.muted = !run.muted; Narration.setMuted(run.muted); updateTransportButtons(); } break;
      case 'modal-close': closeModal(); break;
      case 'lang-menu': toggleLangMenu(); break;
      case 'sound': if (modalEl && modalEl._audioDisabled) break; soundOn = !soundOn; soundWish = soundOn; if (modalEl && modalEl._syncSound) modalEl._syncSound(); break;
      case 'start-auto': start('auto'); break;
      case 'start-manual': start('manual'); break;
    }
  }
  function togglePause() {
    if (!run || run.mode !== 'auto') return;
    run.paused = !run.paused; run.hiddenPause = false;
    if (run.paused) Narration.pause(); else Narration.resume();
    updateTransportButtons();
  }
  Narration.onExternal = paused => {
    if (!run || run.mode !== 'auto' || run.paused === paused) return;
    run.paused = paused; run.hiddenPause = false; updateTransportButtons();
  };
  function onVisibility() {
    if (!run || run.mode !== 'auto') return;
    if (doc.hidden) { if (!run.paused) { togglePause(); run.hiddenPause = true; } }
    else if (run.paused && run.hiddenPause) togglePause();
  }
  function onKey(e) {
    if (!host) return;
    const inside = inHost(e);
    if (modalEl) {
      if (langKey(e)) return;
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); closeModal(); return; }
      if (e.key === 'Tab') {
        const f = $$('button', modalEl).filter(b => !b.disabled && b.getClientRects().length); if (!f.length) return;
        const a = root.activeElement || doc.activeElement;
        const i = f.indexOf(a);
        e.preventDefault(); e.stopPropagation();
        const n = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i < 0 || i >= f.length - 1 ? 0 : i + 1);
        f[n].focus();
      }
      if (inside) e.stopPropagation();
      return;
    }
    if (!run) return;
    const tourHold = !!(run && run.stepCtx && run.stepCtx.state && run.stepCtx.state.typing && e.target && /^shortageAvail_/.test(e.target.id || ''));
    const tgt = e.target, typing = !inside && !tourHold && tgt && (tgt.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tgt.tagName));
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); stop(false); return; }
    if (e.key === 'Tab' && tipEl && tipEl.classList.contains('show')) {
      const f = $$('button', tipEl).filter(b => !b.hidden && !b.disabled);
      if (f.length) {
        const a = root.activeElement || null, i = f.indexOf(a);
        e.preventDefault(); e.stopPropagation();
        f[e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i < 0 || i >= f.length - 1 ? 0 : i + 1)].focus();
        return;
      }
    }
    if (typing) return;
    const fwdKey = RTLDIR() ? 'ArrowLeft' : 'ArrowRight', bwdKey = RTLDIR() ? 'ArrowRight' : 'ArrowLeft';
    if (e.key === fwdKey || e.key === 'PageDown') { e.preventDefault(); e.stopPropagation(); next(); }
    else if (e.key === bwdKey || e.key === 'PageUp') { e.preventDefault(); e.stopPropagation(); back(); }
    else if (inside) e.stopPropagation();
  }
  let reaimT = 0;
  function onResize() {
    syncLayerClasses();
    if (modalEl && modalEl._langRow && modalEl._langRow._vp !== innerWidth + 'x' + innerHeight) { if ($('.langlist', modalEl)) layLangList(); else { modalEl._langRow._vp = innerWidth + 'x' + innerHeight; placeLangBtn(modalEl); } }
    if (run) run.peek = false;
    if (run && run.current) { run.current.lastAvoidKey = ''; run.current.drawSig = ''; run.current.side = null; layoutCurrent(false); }
    clearTimeout(reaimT);
    if (run) reaimT = setTimeout(() => reaim(0), 320);
  }
  async function reaim(tries) {
    if (!run) return;
    const cur = run.current;
    if (!cur) { if (tries < 10) reaimT = setTimeout(() => reaim(tries + 1), 250); return; }
    const ctx = cur.ctx, def = cur.def;
    if (!ctx.alive()) return;
    const els = resolve(def.el);
    if (!els.length) return;
    syncLayerClasses();
    cur.lastAvoidKey = ''; cur.drawSig = ''; cur.side = null;
    layoutCurrent(false);
    await scrollIntoPlace(els.concat(resolve(def.extra)), els.every(isFixedEl), ctx, null);
    if (!ctx.alive() || run.current !== cur) return;
    cur.lastAvoidKey = ''; cur.drawSig = ''; cur.side = null;
    layoutCurrent(true);
    if (def.keep && isPhone()) await keepInView(ctx, def);
    if (ctx.alive() && run && run.current === cur) markAim(cur);
  }
  function aimBand() { const ins = insets(false); return { top: ins.top, bottom: vh() - ins.bottom }; }
  function aimState(def) {
    const els = resolve(def.el);
    if (!els.length || els.every(isFixedEl)) return null;
    const R = unionRects(els.map(rectOf));
    if (!R || R.height <= 0) return null;
    const b = aimBand(), shown = Math.max(0, Math.min(R.bottom, b.bottom) - Math.max(R.top, b.top));
    return { docTop: R.top + window.scrollY, share: shown / Math.max(1, Math.min(R.height, b.bottom - b.top)) };
  }
  function markAim(cur) { if (!cur) return; const s = aimState(cur.def); cur.aim = s; cur.driftSince = 0; }
  function driftCheck(c) {
    if (!c || !c.aim || c.busy || c.def.dynamic || (run && run.paused) || reaimBusy) return;
    if (scrollAnim && !scrollAnim.done && !scrollAnim.cancelled) return;
    const s = aimState(c.def);
    if (!s) return;
    const moved = Math.abs(s.docTop - c.aim.docTop) > 24, lost = s.share < Math.min(0.5, c.aim.share * 0.6);
    if (!(moved && lost)) { c.driftSince = 0; return; }
    const now = performance.now();
    if (!c.driftSince) { c.driftSince = now; return; }
    if (now - c.driftSince < 300 || (c.reaims || 0) >= 4) return;
    c.reaims = (c.reaims || 0) + 1; c.driftSince = 0;
    clearTimeout(reaimT); reaimBusy = true;
    reaim(0).then(() => { reaimBusy = false; }, () => { reaimBusy = false; });
  }
  let reaimBusy = false;
  function armEvents() {
    if (armed) return; armed = true;
    window.addEventListener('click', onClick, true);
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'dblclick', 'contextmenu'].forEach(t => window.addEventListener(t, swallow, true));
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    doc.addEventListener('visibilitychange', onVisibility);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);
  }
  function disarmEvents() {
    if (!armed) return; armed = false;
    window.removeEventListener('click', onClick, true);
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'dblclick', 'contextmenu'].forEach(t => window.removeEventListener(t, swallow, true));
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('orientationchange', onResize);
    doc.removeEventListener('visibilitychange', onVisibility);
    if (window.visualViewport) window.visualViewport.removeEventListener('resize', onResize);
  }

  function init() {
    const btn = doc.getElementById('scopeTourBtn');
    if (btn) {
      btn.hidden = false;
      if (!btn._scopeTourWired) { btn._scopeTourWired = true; btn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); openModal(); }); }
    }
    const idle = cb => ('requestIdleCallback' in window ? window.requestIdleCallback(cb, { timeout: 5000 }) : setTimeout(cb, 2500));
    loadContent().then(() => {
      if (/[#&?]tour\b/.test(location.hash + location.search)) {
        if (jsonOk) setTimeout(openModal, 600);
        else setTourFlag(false);
      }
    });
  }

  window.ScopeTour = { audioStatus: () => ({ src: Narration.src, available: Narration.available, segments: Object.keys(Narration.segs || {}).length, clips: Object.keys(Narration.segBlobs || {}).length, clipExt: Narration._segExt || null, elSrc: (Narration.el && Narration.el.src) || null }), open: openModal, start: m => loadContent().then(() => start(m === 'auto' ? 'auto' : 'manual')), stop: () => stop(false), lang: () => CONTENT.lang || 'en', version: '1.1.0', _steps: STEPS };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
