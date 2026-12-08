# Validation study (c2): the weighted-kappa plan when the grade shares or the pattern of disagreement differ from the planning table

> **Release 93.37 (2026-12-06).** In this package the page readings of the study were taken again on SCOPE 93.37 (readable build SHA-256 `bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38`, minified `ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65`, the release candidate; the release differs from it only by #695 and #696 (page side, Assistive designs: a record status and a leftover note), which change no value this study reads) with its registered scripts and design files, unchanged; the result files that hold those readings are the 93.37 ones. Every planned count and status equals the reading this summary reports (the frozen 93.36 release); the methods differ only in the version they print. The simulations, which take their counts from those readings, were not run again: their inputs are unchanged. The comparison of every file with its 93.36 reading: `../../logs/reproduction-93.37.md`.

SCOPE 93.360 (the frozen release), Autonomous mode, Ordinal output, validation. Protocol: `protocol.md` (ADEMP; registered before this run, run record `results/run-record.json`). Page reading: the readable build `pathology-ai-sample-size-calculator.html`, SHA-256 `af45e6a915097546f9d5e6563dee278c0a62e1528b221b284e992824460b7278`, by study c's reader; study c's reading of the same build gave the same count, critical value and reference tables in every design.
100,000 simulated studies per cell; 22 designs; 1 control and 8 departures per design; 342 departure cells and 44 control cells simulated, 10 cells not constructible. Run 2026-12-03T02:58:24Z to 2026-12-03T03:57:50Z (UTC).

Run time (`run-times.json`): page reading 2663 s, tables and implementation checks 124 s, simulation 779 s on 2 cores (59.4 minutes in all); load average at the end of the simulation 76.8, 104.4, 152.7.

## By departure (the supplementary table)

| Departure from the planning table | In the reference set | Designs (null / planned value) | Planned test: type I error | Kept its level | Bradley band | Change from the planning table, type I error | Planned test: power minus target (percentage points) | Kept its power | Change from the planning table, power (percentage points) | Textbook test: type I error | True variance over the planning model's at the same shares / at the planned shares (planned value) |
|:---|:---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| planning table (control) | yes | 22 / 22 | 0.0204 to 0.0244 | 22 of 22 | 22 of 22 |  | +0.5 to +2.2 | 22 of 22 |  | 0.031 to 0.056 | 1.00 / 1.00 |
| rarest grade's share halved | no | 22 / 22 | 0.0177 to 0.0249 | 22 of 22 | 22 of 22 | -0.0057 to +0.0011 | -6.5 to +2.5 | 15 of 22 | -7.5 to +1.8 | 0.032 to 0.051 | 1.00 / 0.96 to 1.26 |
| rarest grade's share doubled | no | 22 / 22 | 0.0170 to 0.0252 | 22 of 22 | 22 of 22 | -0.0039 to +0.0025 | -22.6 to +6.7 | 13 of 22 | -24.3 to +4.7 | 0.032 to 0.060 | 1.00 / 0.86 to 1.66 |
| other share profile (equal and skewed exchanged) | no | 22 / 22 | 0.0197 to 0.0261 | 22 of 22 | 22 of 22 | -0.0032 to +0.0026 | -16.5 to +10.4 | 12 of 22 | -17.4 to +8.5 | 0.032 to 0.056 | 1.00 / 0.73 to 1.46 |
| disagreements one grade apart only | no | 13 / 21 | 0.0107 to 0.0239 | 13 of 13 | 12 of 13 | -0.0136 to +0.0006 | -4.4 to +20.0 | 20 of 21 | -5.5 to +19.1 | 0.024 to 0.038 | 0.11 to 1.14 / 0.11 to 1.14 |
| disagreements at every distance, as chance would place them (diagonal mixture) | yes | 13 / 13 | 0.0165 to 0.0228 | 13 of 13 | 13 of 13 | -0.0075 to -0.0003 | -52.9 to -12.1 | 0 of 13 | -54.3 to -13.5 | 0.035 to 0.059 | 1.45 to 3.68 / 1.45 to 3.68 |
| disagreements two or more grades apart only | yes | 22 / 22 | 0.0038 to 0.0205 | 22 of 22 | 18 of 22 | -0.0205 to -0.0005 | -62.8 to -1.1 | 1 of 22 | -65.0 to -3.0 | 0.031 to 0.056 | 1.08 to 4.21 / 1.08 to 4.21 |
| threshold (latent-normal) table | yes | 9 / 9 | 0.0225 to 0.0247 | 9 of 9 | 9 of 9 | -0.0002 to +0.0034 | +9.6 to +19.8 | 9 of 9 | +8.3 to +18.0 | 0.030 to 0.041 | 0.34 to 0.73 / 0.34 to 0.73 |
| systematic over-grading (80% of disagreements) | no | 22 / 22 | 0.0198 to 0.0239 | 22 of 22 | 22 of 22 | -0.0028 to +0.0024 | +2.5 to +19.9 | 22 of 22 | +1.0 to +18.1 | 0.028 to 0.051 | 0.31 to 0.98 / 0.31 to 0.98 |
| systematic under-grading (80% of disagreements) | no | 22 / 22 | 0.0202 to 0.0225 | 22 of 22 | 22 of 22 | -0.0042 to +0.0014 | -0.3 to +19.9 | 22 of 22 | -1.4 to +18.1 | 0.028 to 0.051 | 0.31 to 0.98 / 0.31 to 1.05 |

- Kept its level: type I error at most 0.025 + 3 MCSE + 0.003 (control: + 0); kept its power: power at least the target - 3 MCSE - 0.010 (control: - 0). Bradley band: 0.0125 to 0.0375 (descriptive).
- Change from the planning table: the cell minus the control cell of the same design and weighted kappa (independent seeds; combined MCSE about 0.0007 for a type I error and up to 0.0022 for a power).
- Not constructible: disagreements one grade apart only (F06 null; F07 null; F10 null; F11 null; F12 alternative; F12 null; F14 null; F15 null; C02 null; E02 null).

## Type I error of the planned test (null cells)

| Design | P0 | S1 | S2 | S3 | D1 | D2 | D3 | D4 | D5 | D6 |
|:---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| F01 | 0.0243 | 0.0186 | 0.0215 | 0.0211 | 0.0107 | 0.0169 | 0.0038 |  | 0.0215 | 0.0209 |
| F02 | 0.0235 | 0.0198 | 0.0246 | 0.0261 | 0.0178 | 0.0215 | 0.0069 |  | 0.0239 | 0.0223 |
| F03 | 0.0232 | 0.0223 | 0.0235 | 0.0213 | 0.0220 | 0.0223 | 0.0199 |  | 0.0230 | 0.0217 |
| F04 | 0.0226 | 0.0222 | 0.0240 | 0.0253 | 0.0232 |  | 0.0162 | 0.0225 | 0.0224 | 0.0219 |
| F05 | 0.0209 | 0.0217 | 0.0170 | 0.0197 | 0.0178 |  | 0.0156 | 0.0244 | 0.0220 | 0.0219 |
| F06 | 0.0220 | 0.0227 | 0.0204 | 0.0226 | n.c. | 0.0186 | 0.0149 |  | 0.0198 | 0.0206 |
| F07 | 0.0243 | 0.0249 | 0.0245 | 0.0251 | n.c. | 0.0228 | 0.0142 |  | 0.0223 | 0.0219 |
| F08 | 0.0235 | 0.0230 | 0.0224 | 0.0225 | 0.0211 |  | 0.0193 | 0.0232 | 0.0226 | 0.0225 |
| F09 | 0.0232 | 0.0235 | 0.0245 | 0.0250 | 0.0237 | 0.0227 | 0.0173 |  | 0.0226 | 0.0214 |
| F10 | 0.0209 | 0.0206 | 0.0209 | 0.0213 | n.c. |  | 0.0192 | 0.0237 | 0.0222 | 0.0211 |
| F11 | 0.0235 | 0.0245 | 0.0217 | 0.0239 | n.c. | 0.0208 | 0.0165 |  | 0.0214 | 0.0217 |
| F12 | 0.0244 | 0.0249 | 0.0235 | 0.0244 | n.c. | 0.0212 | 0.0186 |  | 0.0223 | 0.0202 |
| F13 | 0.0228 | 0.0215 | 0.0252 | 0.0217 | 0.0164 | 0.0225 | 0.0154 |  | 0.0219 | 0.0211 |
| F14 | 0.0210 | 0.0220 | 0.0226 | 0.0231 | n.c. |  | 0.0205 | 0.0236 | 0.0222 | 0.0223 |
| F15 | 0.0204 | 0.0213 | 0.0190 | 0.0221 | n.c. |  | 0.0186 | 0.0236 | 0.0227 | 0.0218 |
| F16 | 0.0237 | 0.0231 | 0.0237 | 0.0227 | 0.0157 | 0.0206 | 0.0153 |  | 0.0222 | 0.0221 |
| C01 | 0.0232 | 0.0177 | 0.0214 | 0.0204 | 0.0134 | 0.0175 | 0.0076 |  | 0.0214 | 0.0218 |
| C02 | 0.0232 | 0.0231 | 0.0239 | 0.0239 | n.c. | 0.0209 | 0.0154 |  | 0.0218 | 0.0220 |
| C03 | 0.0223 | 0.0217 | 0.0218 | 0.0215 | 0.0205 |  | 0.0204 | 0.0243 | 0.0227 | 0.0220 |
| C04 | 0.0233 | 0.0232 | 0.0244 | 0.0255 | 0.0239 |  | 0.0191 | 0.0231 | 0.0226 | 0.0224 |
| E01 | 0.0237 | 0.0213 | 0.0201 | 0.0212 | 0.0159 | 0.0165 | 0.0050 |  | 0.0219 | 0.0220 |
| E02 | 0.0218 | 0.0224 | 0.0223 | 0.0218 | n.c. |  | 0.0192 | 0.0247 | 0.0228 | 0.0224 |

Columns: P0 planning table (control); S1 rarest grade's share halved; S2 rarest grade's share doubled; S3 other share profile (equal and skewed exchanged); D1 disagreements one grade apart only; D2 disagreements at every distance, as chance would place them (diagonal mixture); D3 disagreements two or more grades apart only; D4 threshold (latent-normal) table; D5 systematic over-grading (80% of disagreements); D6 systematic under-grading (80% of disagreements). n.c.: not constructible. An empty cell: the departure is the design's own planning table.

## Power of the planned test minus its target, percentage points (alternative cells)

| Design | P0 | S1 | S2 | S3 | D1 | D2 | D3 | D4 | D5 | D6 |
|:---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| F01 | +2.2 | -3.1 (missed) | -22.1 (missed) | -12.9 (missed) | +9.0 | -42.6 (missed) | -62.8 (missed) |  | +4.0 | +4.2 |
| F02 | +1.1 | -6.4 (missed) | +4.0 | +7.4 | -4.4 (missed) | -36.0 (missed) | -59.7 (missed) |  | +4.4 | -0.3 |
| F03 | +1.4 | -3.3 (missed) | -10.4 (missed) | -8.6 (missed) | +2.3 | -12.1 (missed) | -25.7 (missed) |  | +2.6 | +2.6 |
| F04 | +1.8 | -1.1 | +6.4 | +10.3 | +9.7 |  | -12.4 (missed) | +12.7 | +14.7 | +12.2 |
| F05 | +1.2 | -4.4 (missed) | -10.6 (missed) | -11.8 (missed) | +19.8 |  | -11.3 (missed) | +17.0 | +18.1 | +18.1 |
| F06 | +0.7 | +2.5 | -9.4 (missed) | -1.6 (missed) | +19.7 | -31.5 (missed) | -39.0 (missed) |  | +5.3 | +5.0 |
| F07 | +0.5 | +0.3 | +0.1 | +2.2 | +4.9 | -46.7 (missed) | -57.2 (missed) |  | +3.6 | +0.8 |
| F08 | +1.0 | +0.2 | -3.2 (missed) | -1.4 (missed) | +9.8 |  | -5.4 (missed) | +9.7 | +9.8 | +9.8 |
| F09 | +2.0 | -1.4 | +4.6 | +6.1 | -0.8 | -24.3 (missed) | -35.6 (missed) |  | +5.3 | +2.6 |
| F10 | +0.5 | -0.7 | +3.2 | +3.8 | +10.0 |  | -4.4 (missed) | +9.7 | +9.9 | +9.8 |
| F11 | +0.9 | +1.5 | -4.8 (missed) | -1.4 (missed) | +10.0 | -44.9 (missed) | -49.4 (missed) |  | +3.3 | +3.2 |
| F12 | +1.4 | +1.4 | +1.0 | +4.1 | n.c. | -34.0 (missed) | -38.7 (missed) |  | +8.6 | +2.9 |
| F13 | +1.5 | -1.5 (missed) | -0.6 | -3.7 (missed) | +5.8 | -41.9 (missed) | -51.1 (missed) |  | +2.5 | +2.5 |
| F14 | +1.4 | +1.1 | +2.4 | +3.5 | +9.7 |  | -2.9 (missed) | +9.8 | +9.9 | +9.8 |
| F15 | +1.8 | +0.1 | +2.3 | -4.3 (missed) | +20.0 |  | -1.1 | +19.8 | +19.9 | +19.9 |
| F16 | +1.4 | +2.0 | -9.1 (missed) | -0.8 | +8.6 | -52.9 (missed) | -59.7 (missed) |  | +2.7 | +2.7 |
| C01 | +1.0 | -4.0 (missed) | -22.6 (missed) | -14.4 (missed) | +7.6 | -42.0 (missed) | -57.5 (missed) |  | +3.4 | +3.3 |
| C02 | +1.1 | +1.2 | +0.6 | +3.5 | +11.4 | -39.1 (missed) | -47.3 (missed) |  | +6.6 | +1.7 |
| C03 | +1.3 | +1.0 | -0.7 | -1.1 | +10.0 |  | -3.0 (missed) | +9.8 | +9.9 | +9.9 |
| C04 | +2.0 | -0.7 | +6.7 | +10.4 | +10.2 |  | -11.7 (missed) | +13.0 | +14.4 | +12.1 |
| E01 | +0.9 | -6.5 (missed) | -20.4 (missed) | -16.5 (missed) | +5.7 | -38.1 (missed) | -59.0 (missed) |  | +3.1 | +2.9 |
| E02 | +1.1 | -0.1 | +4.3 | +4.5 | +10.0 |  | -2.8 (missed) | +9.6 | +9.9 | +9.7 |

Columns: P0 planning table (control); S1 rarest grade's share halved; S2 rarest grade's share doubled; S3 other share profile (equal and skewed exchanged); D1 disagreements one grade apart only; D2 disagreements at every distance, as chance would place them (diagonal mixture); D3 disagreements two or more grades apart only; D4 threshold (latent-normal) table; D5 systematic over-grading (80% of disagreements); D6 systematic under-grading (80% of disagreements). n.c.: not constructible. An empty cell: the departure is the design's own planning table.

## Findings

1. **Control (the planning table).** Type I error 0.0204 to 0.0244 (study c's criterion met in 22 of 22), power minus target +0.5 to +2.2 percentage points (met in 22 of 22). Against study c's cells (other seeds): 44 of 44 within 3 combined Monte Carlo standard errors (largest 2.3).
2. **Type I error under the departures.** 0.0038 to 0.0261 over 167 null cells; the level was kept in 167 of 167 and the Bradley band held in 162 of 167; the largest, 0.0261, was under the departure "other share profile (equal and skewed exchanged)" (design F02).
3. **Power under the departures.** Power minus target -62.8 to +20.0 percentage points over 175 alternative cells; the power was kept in 114 of 175; the lowest was 0.172 for a target of 0.80 (disagreements two or more grades apart only, design F01).
4. **Textbook test** under the departures: type I error 0.024 to 0.060.
5. **The reference set.** Departures whose tables are among the null tables of the critical value (the planning table, the other planning table, disagreements two or more grades apart): type I error 0.0038 to 0.0247, kept in 44 of 44; departures outside it (other grade shares, disagreements one grade apart only, systematic over- or under-grading): 0.0107 to 0.0261, kept in 123 of 123.
6. **Why the power moves (explanatory).** The planned test estimates its standard error from the study, so the level does not rest on the planning table, but the power does: under the departures the true variance of the estimated weighted kappa at the planned value was 0.11 to 4.21 times the planning model's at the same shares (the pattern of disagreement) and 0.11 to 4.21 times the variance the count was planned with (the pattern and the shares), and the power fell where it was larger.
7. **Two departures at once (secondary).** Type I error 0.0014 to 0.0249 over 88 null cells (kept in 88); power 0.043 to 0.999.
8. **The drift check (secondary).** At the count (426 to 3363 cases) and critical value of the periodic check that SCOPE plans for a drop of the weighted kappa, the type I error was 0.0192 to 0.0247 over 197 null cells under the planning table and the eight departures (kept in 197), and the power under the planning table 0.805 to 0.912 (target met in 22 of 22).
9. **Misses of the criterion** (61): F01 S1 power 0.7690 (limit 0.7860); F01 S2 power 0.5787 (limit 0.7853); F01 S3 power 0.6712 (limit 0.7855); F01 D2 power 0.3740 (limit 0.7854); F01 D3 power 0.1722 (limit 0.7864); F02 S1 power 0.8358 (limit 0.8865); F02 D1 power 0.8564 (limit 0.8867); F02 D2 power 0.5395 (limit 0.8853); F02 D3 power 0.3032 (limit 0.8856); F03 S1 power 0.8667 (limit 0.8868); F03 S2 power 0.7963 (limit 0.8862); F03 S3 power 0.8141 (limit 0.8863); F03 D2 power 0.7787 (limit 0.8861); F03 D3 power 0.6434 (limit 0.8855); F04 D3 power 0.6759 (limit 0.7856); F05 S1 power 0.7559 (limit 0.7859); F05 S2 power 0.6942 (limit 0.7856); F05 S3 power 0.6819 (limit 0.7856); F05 D3 power 0.6870 (limit 0.7856); F06 S2 power 0.7056 (limit 0.7857); F06 S3 power 0.7843 (limit 0.7861); F06 D2 power 0.4846 (limit 0.7853); F06 D3 power 0.4098 (limit 0.7853); F07 D2 power 0.4332 (limit 0.8853); F07 D3 power 0.3278 (limit 0.8855); F08 S2 power 0.8685 (limit 0.8868); F08 S3 power 0.8860 (limit 0.8870); F08 D3 power 0.8456 (limit 0.8866); F09 D2 power 0.5567 (limit 0.7853); F09 D3 power 0.4437 (limit 0.7853); F10 D3 power 0.8557 (limit 0.8867); F11 S2 power 0.8521 (limit 0.8866); F11 S3 power 0.8861 (limit 0.8870); F11 D2 power 0.4514 (limit 0.8853); F11 D3 power 0.4057 (limit 0.8853); F12 D2 power 0.4603 (limit 0.7853); F12 D3 power 0.4132 (limit 0.7853); F13 S1 power 0.7848 (limit 0.7861); F13 S3 power 0.7635 (limit 0.7860); F13 D2 power 0.3815 (limit 0.7854); F13 D3 power 0.2887 (limit 0.7857); F14 D3 power 0.8712 (limit 0.8868); F15 S3 power 0.7573 (limit 0.7859); F16 S2 power 0.8090 (limit 0.8863); F16 D2 power 0.3707 (limit 0.8854); F16 D3 power 0.3028 (limit 0.8856); C01 S1 power 0.7600 (limit 0.7859); C01 S2 power 0.5741 (limit 0.7853); C01 S3 power 0.6562 (limit 0.7855); C01 D2 power 0.3803 (limit 0.7854); C01 D3 power 0.2254 (limit 0.7860); C02 D2 power 0.4087 (limit 0.7853); C02 D3 power 0.3267 (limit 0.7856); C03 D3 power 0.8695 (limit 0.8868); C04 D3 power 0.6832 (limit 0.7856); E01 S1 power 0.7354 (limit 0.7858); E01 S2 power 0.5963 (limit 0.7853); E01 S3 power 0.6350 (limit 0.7854); E01 D2 power 0.4192 (limit 0.7853); E01 D3 power 0.2097 (limit 0.7861); E02 D3 power 0.8721 (limit 0.8868).

## How to rerun

```bash
# from the repository root (Playwright in validation/node_modules or on NODE_PATH; R 4.6 with mvtnorm, pbivnorm, jsonlite, DescTools)
bash validation/studies/c2-kappa-robustness/scripts/run_c2.sh final      # registered run: results/, summary.md
bash validation/studies/c2-kappa-robustness/scripts/run_c2.sh dev 2000   # development run: results-dev/ (not results)
```
