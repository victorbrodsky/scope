# The Limited-sample scenario (section 06)

When a study can collect fewer cases than the plan needs, section 06 answers the backward question: "what claim can these cases
still support?" It never changes the plan: the cohort, the margin, the inputs and the formulas stay as they are.

## Entering what is available

- **Budget** (`budget`, the field `#shortageBudgetInput`): the total number of samples the study can obtain. SCOPE splits it over the
  rows to give the strongest claim the design supports (an exact search for sensitivity and specificity and lower-bound designs; the
  expected composition under natural sampling; for enriched prognostic strata, the same fraction of each stratum's Required count).
  A budget that covers the required total gives every row its Required count first. While empty, the field suggests the smallest
  budget that gives every row its Required count.
- **Available per row** (`available`, fields `shortageAvail_0`, `shortageAvail_1`, ...): the count of each class, label, grade, bin or
  stratum on file. Use it when the person knows the counts by row. A pooled design (a continuous correlation, an assistive
  multi-label study) shows the whole cohort on every row; editing one row sets all.

Counts are what the person collects. Each card converts them to evaluable cases with the same allowances the plan used (design
effect, dropout, calibration set). In a plan on units inside a part, counts are units.

## Reading the section

1. **Bottom line**: a tick when every row meets its target, a cross when the study is not adequate for the planned claim (with the
   rows below their own minimum and the most limiting readout), an exclamation mark when only the planning allowances are
   uncovered. A second sentence says in plain terms what the study can show at the recommended count and at the person's count.
   Quote both sentences.
2. **Row cards**: Required and Available, a badge, and the achievable value. Badges name their figure of merit, for example "Meets
   target", "Reduced power", "Target not met", "Below minimum count", "No claim supported", "Unavailable" (a zero count).
3. **The binding row**: the row whose achievable value falls farthest short of its target (not always the smallest count). Ties are
   named.

## The trade-off slider

With the Available counts fixed, each slider trades a margin-like quantity against a power-like one, on the binding claim's own
model. At Available = Required it reads the protocol target. It opens at the value whose achievable power (or level) equals the
target. A muted line shows the cohort each value would need.

| Design | The slider trades |
|:---|:---|
| FDA-style test (Se/Sp, BA, MCC, F1, AUROC, AUPRC, ordinal) | the margin δ against power |
| CAP-style half-width (including the C-statistic and net-benefit precision) | the half-width W against the confidence level |
| CAP-style lower-bound target | the minimum acceptable value against the probability of clearing it |
| Correlation | the acceptance threshold ρ0 against power |
| Reader study (MRMC) | the smallest detectable effect against power |
| Prognostic events-per-variable floor | the number of candidate predictors K against the achievable EPV |
| Training | the accuracy goal against its assurance |
| CAP-style periodic drift check | the drift to detect against the power of catching it |

Some designs show no slider, with a reason: when an events floor or an AI-only arm sets a short stratum (only more patients help), or
when a row cannot separate the metric from its chance level ("No claim supported").

## Moving a slider for the person

1. Read the slider's `id`, `label`, `min`, `max`, `step` (0.0001 for margins), current `value` and `readout`.
2. Ask what value they want to try, within min and max.
3. Call `scope_limited_sample` with `state` and `sliders: { "<id>": <value> }`.
4. Report the new readout in SCOPE's terms: "At δ = <value> the power is <readout> (target <target>)." Say what it means: a looser
   margin is a weaker claim; a lower power means a higher chance that a good AI fails the study.
5. Remind them that the slider explores; it changes no plan input. If they want to plan at the new margin or level, run
   `scope_calculate` with that input changed, and the methods paragraph will describe it.

## What to tell the person

- A shortfall in one class cannot be made up by a surplus in another when each class carries its own claim.
- A weaker claim (a wider margin, a lower confidence level, a lower power) has to be justified in the protocol.
- The methods paragraph states the achievable value of a short card, the same value the card shows.
