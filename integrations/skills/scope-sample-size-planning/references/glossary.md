# Key terms

Short definitions of the terms used most. SCOPE's own glossary has more than 330 entries: use `scope_glossary` for its exact wording
and its references, and prefer it when the person needs a citable definition.

**Alpha (α).** The chance of a false-positive conclusion (claiming success when there is none). FDA-style tests default to a
one-sided 0.025. A lower α needs more cases.

**Approx. patients.** The total cohort divided by the parts per patient (m̄).

**Assurance.** The power of the planned study averaged over the uncertainty in its inputs: the chance of success once the uncertainty
in the anticipated values is counted.

**Binding row.** The class, label, bin or stratum that sets the total because it needs the most.

**CAP-style.** Planning for the precision of a confidence interval (its half-width W) rather than for a hypothesis test, as in CAP
and CLSI laboratory guidance.

**Collection target.** What to collect per class after the allowances for clustering, dropout and a calibration set.

**Composition table.** The rows of the design (classes, labels, grades, bins or risk strata) with their names and shares.

**Confidence interval (95% CI).** A range that, under repetition, would contain the true value 95% of the time.

**Coverage (c_cov).** Under selective prediction, the share of cases the AI answers on its own; the rest are deferred.

**Design effect (DEFF).** An inflation for clustering, for example several parts from one patient that are not independent:
DEFF = 1 + (m̄ − 1)ρ.

**Diagnostic unit.** What one observation is: a part (default), or a unit inside it (cell, object, patch, slide, block).

**Enriched sampling.** Over-sampling rare classes so each reaches its own claim with the smallest total. Natural sampling takes cases
at their clinical frequency.

**Evaluable cases.** The cases that enter the analysis, before the allowances for dropout, clustering and a calibration set. Every
minimum-case floor counts them.

**Events per variable (EPV).** Outcome events per candidate predictor of a prediction model; a development heuristic.

**FDA-style.** A hypothesis test against a performance goal, with explicit power: the AI is shown to exceed a fixed minimum set below its anticipated performance by a
margin.

**Floor (minimum-case floor).** A lower bound on evaluable cases (per class, per side, in total) that applies when the formula allows
fewer. Each floor names its source (a SCOPE convention, CLSI EP12, CLSI EP09c, or Evans 2022 by analogy).

**Hybrid workflow.** Some cases are decided by the AI alone and others routed to pathologists (the routing fraction Q); both arms
must meet their targets.

**Imperfect reference.** A reference standard that makes errors at stated rates (ε_Se, ε_Sp); SCOPE corrects the AI's agreement with
the reference to accuracy against the true condition.

**Intersection-union.** One claim made of several endpoints that must all succeed (Se and Sp of one classifier), each tested at the
full level.

**MRMC.** Multi-reader multi-case: a reader study that accounts for both reader and case variation (Obuchowski-Rockette and Hillis).

**Multiple-testing correction.** How α is shared among several claims (Bonferroni by default; Holm, Benjamini-Hochberg,
Benjamini-Yekutieli).

**Performance-goal margin (δ).** The largest gap below the anticipated performance that is still acceptable.

**Per-class minimum.** The evaluable cases each class needs for its own claim.

**Planning prior.** The spread SCOPE gives an estimated input when it computes the uncertainty interval; a SCOPE planning choice.

**Power (1 − β).** The chance that the study shows the claim when the AI performs as anticipated.

**Prevalence.** How common a class or finding is in the population sampled.

**Selective prediction.** Letting the model abstain on uncertain cases and answer only those it covers, sized so that its accuracy on
the answered cases is shown to be at least a floor.

**Share link.** A link that carries the plan's design and the inputs that differ from its defaults, compressed (not encrypted).

**Total cohort.** The headline number: what to collect in all.

**Uncertainty interval (95% UI).** The range of a planning quantity (a cohort, a power, a margin) when the estimated inputs are
varied over their priors. It has no repeated-sampling coverage and is not a confidence interval for performance.

**Weighted kappa (κ_w).** Agreement on an ordered scale that gives credit for near-misses between adjacent grades.
