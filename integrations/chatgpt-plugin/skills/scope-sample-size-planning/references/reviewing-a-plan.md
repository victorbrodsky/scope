# Opening and reviewing a plan

## Opening

- A share link: `scope_open_plan` with `shareUrl`. A link carries the full Study design and only the inputs that differ from that
  design's defaults, compressed (not encrypted).
- A JSON Download: `scope_open_plan` with `valueSet` (the file's JSON). The file carries every input and, usually, every output, the
  SCOPE version, a timestamp and a SHA-256 checksum.

Report: the SCOPE version the plan was made with, whether it opened exactly (and what differed if not), the design, and the results.
A plan saved by an older version is migrated so its saved counts reproduce; SCOPE adds a note when an input did not exist then. A
checksum mismatch means the file changed after it was saved; say so.

## Reviewing: a checklist

Work through these with the person. For each item, say what the plan has, what the person told you, and what the choice does to the
size. Use `scope_get_inputs` (with the plan's `state`) to see defaults and ranges, and `scope_glossary` for definitions.

1. **Design matches the study.** Phase, mode, timing, style, output type, sampling and metric each fit what the study will do. Common
   mismatches: natural sampling when cases will be picked per class; CAP-style when a regulatory hypothesis test is needed (or the
   reverse); a validation when the lab is verifying a cleared product; Autonomous when a pathologist signs out every case.
2. **Anticipated performance is the person's, not a default.** Se, Sp, AUROC, kappa, correlation or accuracy at SCOPE's default
   (often 0.95) should be confirmed from pilot data or the literature.
3. **The margin or half-width has a clinical reason.** δ or W at the default should be confirmed; a smaller value needs more cases.
4. **Prevalence and class mix are real.** Under natural sampling the rarest class drives the total. Under enriched sampling with an
   imperfect reference, a blank population prevalence uses the sampled share.
5. **Clustering and losses are realistic.** Parts per patient and the design effect, dropout, non-evaluable rate, calibration set.
6. **The unit of analysis is right.** If the claim is about cells, objects, patches or slides inside a part, the Diagnostic unit and
   the within-part correlation are set; otherwise the plan is part-level.
7. **The reference standard is modeled as intended.** Error rates under an imperfect reference; 0 under a gold standard.
8. **Reader studies**: the number of readers, the design (crossed, split-plot, nested), random or fixed readers, and where the
   variance components come from (the default set is illustrative).
9. **Several claims**: the multiple-testing correction matches the analysis plan (Bonferroni by default).
10. **Floors**: which floor applies, whether it sets the cohort, and whether the protocol names its own minimum.
11. **Intervals**: the planning interval finished (`=`) or is still a quick estimate (`~`); a wide interval means the size depends
    strongly on uncertain inputs, so the person may want better pilot estimates.
12. **Status and notes**: any status other than ok, any provisional count, any note added on opening.

## How to state a conclusion

- Name what the plan rests on: "With Se = <value>, Sp = <value>, δ = <value>, enriched sampling and 5% dropout, SCOPE needs
  <Total> parts (95% UI <lower> to <upper>)."
- Separate SCOPE's computation from judgment: SCOPE computes what the inputs imply; whether the inputs suit the study is for the
  person and their statistician.
- Never call the plan optimal. If one input change would help (for example a pilot estimate of ρ_u), say what it would change and
  offer to run it.
- Recommend that a biostatistician review the plan before the protocol is final.
