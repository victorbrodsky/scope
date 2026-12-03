# Presenting SCOPE Results

## The cards

A card appears only where the design computes its quantity. Common cards (titles as SCOPE writes them; the unit line says what is
counted):

| Card | What it counts |
|:---|:---|
| Per-class minimum | Evaluable cases each class needs for its own claim (before the allowances). |
| Per-class collection target | Parts to collect per class after the design effect, dropout and the calibration set. |
| Total cohort (parts, cases or units) | What to collect in all: the headline. In a periodic check it is the size of one check. |
| Approx. patients | Total divided by the parts per patient (and by the units per part in a plan on units). |
| Achievable power | The power each claim reaches at the recommended cohort, with its interval and, once simulated, the assurance. |
| Achievable δ (NI margin) or CI half-width W | The margin or half-width the recommended cohort supports. |
| Events, EPV achieved, calibration, O/E | Prognostic designs: events needed and delivered, events per candidate predictor, precision criteria. |
| Window W, check size, run lengths | Monitoring designs. |
| Reader-averaging factor, readers | Reader studies. |

Multi-label cards say "per label". Training designs show the projected training-set size and its learning-curve term. Correlation
designs show the total on the collection-target card.

## Intervals and their markers

| Label | Meaning |
|:---|:---|
| 95% UI | Uncertainty interval of a planning quantity: the 2.5th and 97.5th percentiles of the design's own sizing re-run on draws of the estimated inputs (500 draws by default, fixed seed). No repeated-sampling coverage. |
| 95% CI | Confidence interval of an expected estimate (for example the operating-point metrics, or the CI half-width target). |

| Marker | Record `method` | Say |
|:---|:---|:---|
| ✓ | `closed-form` | computed in closed form |
| ~ | `fast-estimate` | a quick first-order estimate; the simulation replaces it |
| = | `Monte-Carlo` | the completed simulation |
| ! | (incomplete) | the simulation stopped (time limit, unresolved draws); the interval is conditional on the draws that resolved, with the counts stated |

An upper limit can be "unbounded" when enough draws cannot reach the target; the card then states how many draws were unattainable.
Report it that way ("lower limit <lower>; no upper limit, because <k> of <draws> draws could not reach the target"), with the
numbers from the result. Design choices (α, power, margins, targets, readers) are never drawn.

## Status codes

| Code | Meaning | What to do |
|:---|:---|:---|
| `ok` | A size was computed. | Present it. |
| `invalid` | An input is outside its range or inconsistent (for example an anticipated value at or below its null floor, or a class share of 0). | Quote the reason; help fix the input. |
| `incomplete` | An input the model needs is missing, or a search stopped at its budget. | Ask for the missing input; do not substitute a value. |
| `unattainable` | No cohort reaches the target (for example a reader arm that cannot be powered). | Explain which target and what could change (margin, readers, effect). |
| `unavailable`, `unsupported` | The design does not offer this combination. | Quote the reason; suggest the nearest supported design. |

## Call-outs and the status line

- **Applied floor**: which minimum-case floor applies and its source. When a floor sets the cohort, say so: "The <floor> of <value>
  evaluable cases sets this cohort, not the statistical formula."
- **Binding row**: the class, label, bin or stratum that sets the total.
- **Multiplicity**: the correction applied to the sizing (`results.multiplicity.appliedToSizing`). A two-class Se/Sp design is one
  claim with both endpoints at the full level (intersection-union), so no correction applies.
- **Provisional count**: a design whose count is set by a simulation (weighted kappa, AUPRC) shows a provisional number until the
  simulation returns. Say it is provisional.
- **Reference model**: under an imperfect reference, the study observes agreement with the reference (PPA, NPA), and the anticipated
  Se and Sp describe the AI against the true condition.

## The formulas

- Active formula: the plain-text computation, ending at the Total cohort card value.
- Semantic formula: the symbolic form.
- Semantic formula with current values: the same form with the person's numbers; its last line reproduces the card, including any
  max(formula, floor) step.

## The justification paragraph

The methods paragraph of section 05 describes the calculation actually run (each claim's level, the decision rule, the floors as
minimum evaluable cases with their sources, the reference model, the power at the recommended cohort with its interval and assurance).
Quote it verbatim with its reference list. If the person needs edits for their protocol, give them separately and say which sentences
you changed. The free-text fields (system name, reference standard, primary endpoint) change only the paragraph.

## A good answer, in outline

1. One line on the design (phase, mode, style, output, sampling, metric).
2. The headline: Total cohort, unit, interval and method.
3. A table of the other cards.
4. One or two lines on what sets the number.
5. The justification paragraph (quoted) and its references.
6. The share link and the Results link.
7. Next steps: the calculator view, a smaller sample, the formulas, saving.
