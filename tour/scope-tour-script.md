# S.C.O.P.E. guided tour: order, tooltip text and narration

51 stops. The narration is 282 s of audio; a full narrated run takes about 4 min 53 s, including scrolling. The tour loads the demo preset *autonomous-lab-ai-fda-clearance-prostate-01-validation* and restores the visitor's own settings when it ends.

Stops whose page element is hidden for the current design are skipped automatically. To edit the text, change `scope-tour.json`. Editing a `narration` line also means regenerating that clip and rebuilding the narration audio with the maintenance script of the development repository, which updates the times (see `scope-tour-narration.json`).

## 1. Welcome to S.C.O.P.E.  `welcome`
*Highlights:* Title + intro paragraph  ·  *Audio:* 0.12–7.95 s (7.8 s)

**Tooltip:** S.C.O.P.E. works out how many samples a pathology-AI study needs (to train, validate, verify or monitor a model) and shows the math behind every answer. It works on phones, tablets and desktops.

**Narration:** “[warmly] Welcome to SCOPE! It tells you how many samples your pathology AI study needs, on any device. Let's take a quick tour.”

## 2. Start with a preset  `preset`
*Highlights:* Preset picker (types "Prostate Algorithm 01", picks the demo preset)  ·  *Audio:* 8.47–16.43 s (8.0 s)

**Tooltip:** Type a marker or scenario (HER2, Gleason, prognosis…) and pick a preset. It fills in every field with values from the published literature and cites its sources. For this tour we load a prostate-cancer validation study.
**For AI developers:** A preset is a defensible starting point. Adjust from there.

**Narration:** “Start with a preset: type a marker, like her two, and pick a scenario. Every field fills in with cited values.”

## 3. Presets follow you  `shyPreset`
*Highlights:* Top bar preset menu (opens it)  ·  *Audio:* 16.95–20.91 s (4.0 s)

**Tooltip:** Once you scroll down, this slim bar appears at the top. Its menu switches presets from anywhere on the page.

**Narration:** “Scroll down, and this bar keeps presets one tap away.”

## 4. Phase  `phase`
*Highlights:* §01 Phase panel  ·  *Audio:* 21.43–27.65 s (6.2 s)

**Tooltip:** Where is the AI in its life? **Training** or **fine-tuning** a model, **validating** it before clinical use, or **verifying** a manufacturer's claim in your own lab.
**For Pathologists:** Checking a vendor's AI in your lab? Choose Verification: SaMD for software, IVD for a test kit.

**Narration:** “Study design starts with the phase: are you training, validating, or verifying an AI?”

## 5. Mode  `mode`
*Highlights:* Mode panel  ·  *Audio:* 28.17–33.23 s (5.1 s)

**Tooltip:** What the AI does. **Autonomous**: it issues results on its own. **Assistive**: a pathologist reads every case with its help. **Hybrid**: some cases go each way.

**Narration:** “Mode: does the AI work alone, assist a pathologist, or both?”

## 6. Timing  `timing`
*Highlights:* Timing panel  ·  *Audio:* 33.75–38.64 s (4.9 s)

**Tooltip:** A first-time deployment, or ongoing monitoring after launch: periodic re-tests, or continuous case-by-case checks that catch performance drift.

**Narration:** “Timing: first deployment, or ongoing monitoring to catch drift.”

## 7. Statistical style  `style`
*Highlights:* Statistical style panel  ·  *Audio:* 39.16–46.63 s (7.5 s)

**Tooltip:** **FDA-style** asks “Can we prove it is good enough?” (a test against a performance goal). **CAP-style** asks “How precisely can we measure it?” (a confidence-interval estimate).

**Narration:** “FDA style asks, is it good enough? CAP style asks, how precisely can we measure it?”

## 8. Output type  `outcome`
*Highlights:* Output type panel  ·  *Audio:* 47.16–53.05 s (5.9 s)

**Tooltip:** What the AI produces: one diagnosis, several labels, an ordered grade, a continuous score, or a time-to-event (survival) prediction.

**Narration:** “Output type: what the AI produces, from a diagnosis to a survival prediction.”

## 9. Sampling design  `sampling`
*Highlights:* Sampling design panel  ·  *Audio:* 53.58–59.21 s (5.6 s)

**Tooltip:** **Enriched**: deliberately collect extra rare cases. **Natural**: take cases at their real-world frequency. Natural sampling is simpler, but usually needs far more cases.

**Narration:** “Sampling: enrich with rare cases, or take cases as they naturally come.”

## 10. Performance metric  `perfMetric`
*Highlights:* Performance metric panel  ·  *Audio:* 59.73–62.65 s (2.9 s)

**Tooltip:** The yardstick the study is judged by: sensitivity and specificity, balanced accuracy, F1, AUROC and more. This preset uses AUROC.

**Narration:** “Then, the metric your study is judged by…”

## 11. Multiple-testing correction  `multTest`
*Highlights:* Multiple-testing correction panel  ·  *Audio:* 63.17–67.93 s (4.8 s)

**Tooltip:** Testing several claims at once raises the odds of a lucky false positive. A correction keeps the overall error rate where you set it.

**Narration:** “and a correction, shown when applicable, for testing several claims at once.”

## 12. §02 · Input parameters  `inputs`
*Highlights:* §02 heading + Reset button  ·  *Audio:* 68.45–72.70 s (4.3 s)

**Tooltip:** Only the fields your study design uses are shown. They appear and disappear as the design changes. **Reset** restores the preset's values.
**For Biostatisticians:** α, power, margins and variance inputs map to the standard quantities, and every method is cited.

**Narration:** “Input parameters: only the fields your design needs appear.”

## 13. Power  `power`
*Highlights:* Power field  ·  *Audio:* 73.22–78.49 s (5.3 s)

**Tooltip:** The chance your study succeeds if the AI really performs as expected. 0.90 means a 90% chance. More power needs more samples.

**Narration:** “Power is your study's chance of success. More power means more samples.”

## 14. Performance-goal margin  `margin`
*Highlights:* Performance-goal margin δ field (CI half-width W under CAP style; the floor AUROC₀ or AUPRC₀ for an AUROC or AUPRC endpoint)  ·  *Audio:* 79.01–85.17 s (6.2 s)

**Tooltip:** How much worse than the benchmark you would still accept (for an AUROC endpoint, the floor AUROC₀ below the anticipated AUROC₁). A tighter (smaller) margin makes a stronger claim and needs more samples.

**Narration:** “The margin is how much worse than the benchmark you'd accept. Tighter margins need more samples.”

## 15. Definitions on demand  `help`
*Highlights:* Power "?" icon, with its glossary popup opened  ·  *Audio:* 85.69–88.86 s (3.2 s)

**Tooltip:** Hover over or tap any **?** (or a symbol such as 1 − β) to open its glossary definition. Tap again, or anywhere else, to close it.

**Narration:** “Hover or tap any question mark for a definition.”

## 16. Steppers, ranges & checks  `stepper`
*Highlights:* Power − / + steppers, explainer, range  ·  *Audio:* 89.38–96.83 s (7.5 s)

**Tooltip:** Type a value or use **−** and **+**. The note below explains the field and shows its allowed range. Out-of-range entries are kept but flagged, and no result appears until they are fixed.

**Narration:** “Type a value, or use plus and minus. Out-of-range values are flagged, never silently changed.”

## 17. Per-class table  `table`
*Highlights:* Per-class / per-stratum table  ·  *Audio:* 97.35–101.83 s (4.5 s)

**Tooltip:** One row per class, label, grade, bin or risk stratum. Name each row and set its prevalence and per-row targets. The title adapts: per-class, per-label, per-ordinal, per-bin or per-stratum.
**For Biostatisticians new to pathology:** This is the case mix: the familiar prevalence and stratum-weight inputs.

**Narration:** “This table sets per-class values, like each class's prevalence.”

## 18. Coverage & Q  `coverage`
*Highlights:* Row 1 per-row cells (coverage lowered to 0.95 to reveal Q etc., restored after)  ·  *Audio:* 102.35–108.66 s (6.3 s)

**Tooltip:** A coverage below 1 lets the AI skip cases it is unsure about. More columns then appear: margin of error, target accuracy, and **Q**, the share of cases a person re-checks. In Hybrid mode, Q is the share routed to a pathologist.

**Narration:** “Lower coverage, and more columns appear, like Q, the share of cases a person rechecks.”

## 19. §03 · Uncertainty intervals  `uiConfig`
*Highlights:* §03 Uncertainty Interval Configuration (opened, then closed)  ·  *Audio:* 109.18–115.05 s (5.9 s)

**Tooltip:** Every result comes with a range. Here, advanced users set how uncertain each input is. S.C.O.P.E. then re-runs the calculation hundreds of times to see how far the answer could move.

**Narration:** “Every result comes with a range. Here, experts can tune the uncertainty behind it.”

## 20. Results stay in view  `stickyBar`
*Highlights:* Sticky results bar  ·  *Audio:* 115.57–118.89 s (3.3 s)

**Tooltip:** This bar keeps the key numbers on screen while you change the design or inputs. Tap it to jump to the full results.

**Narration:** “This bar keeps your key numbers in view while you adjust.”

## 21. §04 · Results: per-class minimum  `perClassMin`
*Highlights:* Per-class minimum card  ·  *Audio:* 119.41–125.70 s (6.3 s)

**Tooltip:** Results update the moment anything changes. The **per-class minimum** is the fewest cases each class needs for the statistics to hold.

**Narration:** “Results update instantly. The per-class minimum is the fewest cases each class needs…”

## 22. Total cohort & its range  `totalCohort`
*Highlights:* Total cohort card (95% UI range pulsed)  ·  *Audio:* 126.22–132.38 s (6.2 s)

**Tooltip:** The number to plan around: all classes combined, after real-world losses such as dropouts. The **95% UI** range shows how far it could move if your assumptions are off. Its mark shows how it was computed (✓ exact, ~ quick estimate, = simulation).

**Narration:** “and the total cohort is the number to plan around. The range below shows how much it could shift.”

## 23. Operating-point summary  `opPoint`
*Highlights:* Operating-point summary  ·  *Audio:* 132.91–137.72 s (4.8 s)

**Tooltip:** Sensitivity, specificity and prevalence together pin down every other classic metric (PPV, NPV, F1, MCC and more). Each card shows its formula and confidence interval.

**Narration:** “The operating-point summary translates your targets into other familiar metrics.”

## 24. Active formula  `activeFormula`
*Highlights:* Active formula  ·  *Audio:* 138.24–141.91 s (3.7 s)

**Tooltip:** The exact calculation being run, step by step, in plain text.
**For Methods reviewers:** Every number on the cards can be traced from here.

**Narration:** “SCOPE always shows its work: here's the exact formula…”

## 25. Semantic formula  `semantic`
*Highlights:* Semantic formula  ·  *Audio:* 142.43–144.82 s (2.4 s)

**Tooltip:** The same math, typeset with meaningful symbols so it reads like a textbook equation.

**Narration:** “the same math in clear symbols…”

## 26. Semantic formula with current values  `semanticValues`
*Highlights:* Semantic formula with current values  ·  *Audio:* 145.34–147.32 s (2.0 s)

**Tooltip:** Your numbers plugged in, ending at the exact value on the result card, so anyone can check it.

**Narration:** “and with your numbers plugged in.”

## 27. §05 · Justification & methods  `methodsFields`
*Highlights:* §05 heading + optional fields  ·  *Audio:* 147.84–150.85 s (3.0 s)

**Tooltip:** Optionally add your system's name, the reference standard and whether this is the primary endpoint. These only change the wording, never the numbers.

**Narration:** “Next, SCOPE drafts your methods paragraph…”

## 28. Your draft paragraph  `methodsOut`
*Highlights:* Methods paragraph + copy button (pulsed)  ·  *Audio:* 151.37–154.43 s (3.1 s)

**Tooltip:** A ready-to-review sample-size justification for a protocol or paper. The copy button copies it, with its references, to the clipboard.

**Narration:** “ready to review, and copy in one click.”

## 29. §06 · Limited-sample scenario  `limited`
*Highlights:* §06 heading + mode/reset buttons  ·  *Audio:* 154.95–159.42 s (4.5 s)

**Tooltip:** Have fewer samples than recommended? Enter what you actually have, and S.C.O.P.E. works backward to show what you can still claim.

**Narration:** “Have fewer cases? This section works backward from what you have.”

## 30. Enter what you have  `shortfall`
*Highlights:* First Available count halved; card verdict pulsed  ·  *Audio:* 159.94–166.13 s (6.2 s)

**Tooltip:** We just cut this class's **Available** count in half. The card now flags the shortfall and explains in plain words which claim is still defensible.

**Narration:** “Let's halve this class's count. The card flags the shortfall, and explains what you can still claim.”

## 31. Margin ↔ power trade-off  `slider`
*Highlights:* Margin ↔ power slider readouts  ·  *Audio:* 166.65–170.22 s (3.6 s)

**Tooltip:** With fewer samples, something has to give. The slider shows the margin you can claim (δ) and the power that comes with it.

**Narration:** “This slider trades the margin you can claim against power.”

## 32. Trade a little power  `sliderMove`
*Highlights:* Slider glides until power = 80%  ·  *Audio:* 170.74–175.65 s (4.9 s)

**Tooltip:** Accept **80%** power instead of 90% and watch δ shrink: with the same samples, you can claim a tighter margin.

**Narration:** “Accept eighty percent power instead of ninety… and watch the margin tighten.”

## 33. §07 · Glossary  `glossary`
*Highlights:* §07 heading, Expand/Collapse, first row of entries  ·  *Audio:* 176.17–180.03 s (3.9 s)

**Tooltip:** Hundreds of terms, each explained in plain language. Expand them all, or open just the one you need.
**For Students & newcomers:** New to statistics? Start here and with the ? icons.

**Narration:** “The glossary explains hundreds of terms in plain language.”

## 34. Inside an entry  `glossEntry`
*Highlights:* "95% UI" entry (opened, then closed)  ·  *Audio:* 180.55–187.08 s (6.5 s)

**Tooltip:** Entries follow one pattern: **What it is**, why it matters (or why the default works), its **effect on n** (the sample size), and **Read more** with a source link.

**Narration:** “Each entry covers what it is, why it matters, its effect on sample size, and where to read more.”

## 35. §08 · A note for patients  `patients`
*Highlights:* §08 first paragraph  ·  *Audio:* 187.60–191.32 s (3.7 s)

**Tooltip:** A plain-language explanation of why study size matters to the people whose care these AI tools affect.

**Narration:** “There's even a note for patients, on why these numbers matter.”

## 36. §09 · References  `references`
*Highlights:* §09 first references (link pulsed)  ·  *Audio:* 191.84–197.49 s (5.7 s)

**Tooltip:** Over 450 numbered references, each followed by a link to the source (PubMed, DOI or publisher).

**Narration:** “Over four hundred fifty references, each linked to its source, back every method.”

## 37. §10 · Safety notice  `safety`
*Highlights:* §10 Safety notice  ·  *Audio:* 198.01–204.03 s (6.0 s)

**Tooltip:** S.C.O.P.E. is a planning aid. It does not replace review by a biostatistician, regulatory expert or laboratory director. Read this before relying on a result.

**Narration:** “And remember: SCOPE supports planning, but doesn't replace a biostatistician's review.”

## 38. Back to the top  `backTop`
*Highlights:* Back-to-top button + S.C.O.P.E. in the top bar  ·  *Audio:* 204.54–210.46 s (5.9 s)

**Tooltip:** Use this button, or tap **S.C.O.P.E.** in the top bar from anywhere, to return to the top of the page.

**Narration:** “To jump back up, use this button… or tap SCOPE in the top bar, from anywhere.”

## 39. Diagnostic unit & save/load  `unitSave`
*Highlights:* Diagnostic unit + body save/load buttons  ·  *Audio:* 210.98–218.22 s (7.2 s)

**Tooltip:** The **diagnostic unit** sets what one sample means (part, slide, patch, cell, patient…). Presets pick the unit that fits the study. Beside it, **download** your whole setup as a file, or **upload** one to restore it.

**Narration:** “The diagnostic unit sets what one sample means. Beside it, save your setup to a file, or load one.”

## 40. Release notes  `releaseNotes`
*Highlights:* Release Notes (opened, then closed)  ·  *Audio:* 218.74–224.04 s (5.3 s)

**Tooltip:** Every version, newest first, with tagged fixes and features. The notes are large, so they load only when you open them and fold away with one click.

**Narration:** “Release notes list every version, newest first, loading only when opened.”

## 41. Hide or show explanations  `annotations`
*Highlights:* "?" annotations toggle (hides, then restores)  ·  *Audio:* 224.56–229.32 s (4.8 s)

**Tooltip:** This button hides most explanatory text for a compact view of just inputs and results. Tap it again to bring the explanations back.

**Narration:** “This button hides the explanations for a compact view, and brings them back.”

## 42. Table of contents  `toc`
*Highlights:* Menu → table of contents  ·  *Audio:* 229.84–232.33 s (2.5 s)

**Tooltip:** The menu button opens this panel. Jump straight to any section; collapsed sections open automatically.

**Narration:** “The menu opens the table of contents.”

## 43. Readability mode  `readability`
*Highlights:* Readability mode button  ·  *Audio:* 232.85–240.31 s (7.5 s)

**Tooltip:** Larger, higher-contrast text. It switches on automatically on phones. On bigger screens, turn it off to fit more on the page.

**Narration:** “Readability mode enlarges text. It's on automatically on phones; turn it off on big screens to see more.”

## 44. Live confidence intervals  `liveCi`
*Highlights:* Live CI button  ·  *Audio:* 240.84–244.16 s (3.3 s)

**Tooltip:** When on, the simulated ranges under each result keep updating in the background as you edit. Turn it off for snappier editing on slower devices.

**Narration:** “Live intervals keep the ranges updating as you work.” (sent to ElevenLabs as “/laɪv/ intervals keep the ranges updating as you work.” so that “live” rhymes with “five”)

## 45. Save & load, here too  `tocSaveLoad`
*Highlights:* Download / upload buttons in the menu  ·  *Audio:* 244.68–248.54 s (3.9 s)

**Tooltip:** The same download and upload buttons. A setup is saved as a small, checksummed **JSON** file that records every input and the results.

**Narration:** “Save and load are here too, as a small JSON file.”

## 46. Share a link  `shareLink`
*Highlights:* Copy-link button  ·  *Audio:* 249.06–253.66 s (4.6 s)

**Tooltip:** Copies a link that rebuilds this exact setup. Paste it into an email, chat or text message.
**For Regulators:** Open a submitter's link or value-set file and confirm the same cohort and interval.

**Narration:** “Copy a link to your exact setup, for an email, chat, or text.”

## 47. User manual  `manual`
*Highlights:* User manual link  ·  *Audio:* 254.18–259.21 s (5.0 s)

**Tooltip:** The full manual opens in a new tab, with reading paths for students, pathologists, AI developers, biostatisticians and regulators.

**Narration:** “The manual has reading paths for every role, from pathologist to regulator.”

## 48. Review before you share  `sharePreview`
*Highlights:* "Review the shareable link parameters" (opened, then closed)  ·  *Audio:* 259.73–263.14 s (3.4 s)

**Tooltip:** Lists exactly which values a shared link will carry, and copies that link too.

**Narration:** “And you can preview exactly what a shared link contains.”

## 49. Add to my AI assistant  `addToAi`
*Highlights:* "Add to my AI assistant" button + its panel: title, introduction, the first group and its first entry, Claude (opened, then closed; on short screens only the parts that fit)  ·  *Audio:* 263.66–272.19 s (8.5 s)

**Tooltip:** Use Claude, ChatGPT, Gemini, Copilot, or another AI assistant? **Add to my AI assistant** shows how to connect S.C.O.P.E. to it in a few steps. No sign-in needed, and every number your assistant reports comes from this calculator.

**Narration:** “One more thing: add SCOPE to your AI assistant, like Claude or ChatGPT, so its numbers come straight from this calculator.”

## 50. Choose your language  `language`
*Highlights:* Language button at the top of the page + its panel with the list of languages (opened, then closed)  ·  *Audio:* 272.71–275.67 s (3.0 s)

**Tooltip:** Open the calculator in another language. Your plan comes with you: the same inputs, in the language you choose.

**Narration:** “You can also switch languages, right up here.”

## 51. You're all set!  `finish`
*Highlights:* "Where do I start?" callout with Show me!  ·  *Audio:* 276.19–281.90 s (5.7 s)

**Tooltip:** Replay the tour any time with **Show me!**. Now pick a preset and explore. Every number updates as you go.

**Narration:** “[excited] That's the tour! Replay it any time with Show me. Now pick a preset, and explore!”
