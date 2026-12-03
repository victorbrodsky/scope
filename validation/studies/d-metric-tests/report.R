# Validation study (d): builds every table of the study from the result files, so that no number in a table is typed by hand.
# Run from this folder after simulate.R and auroc_wald_check_proc.R:  Rscript report.R
# Writes results/tables.md (Tables S(d)-1 to S(d)-4 and A to D), results/facts.txt (the ranges quoted in summary.md), and replaces the
# table blocks of summary.md (between the lines "<!-- BEGIN table X -->" and "<!-- END table X -->") with the same tables.
raw <- read.csv("results/raw-cells.csv", stringsAsFactors = FALSE); ex <- read.csv("results/exact-enumeration.csv", stringsAsFactors = FALSE)
be <- read.csv("results/ba-enumeration.csv", stringsAsFactors = FALSE); hw <- read.csv("results/halfwidth-at-anticipated.csv", stringsAsFactors = FALSE)
rng <- if (file.exists("results/auprc-cap-range.csv")) read.csv("results/auprc-cap-range.csv", stringsAsFactors = FALSE) else NULL
FAM <- c(ba = "Balanced accuracy", mcc = "MCC", f1 = "F1", auroc = "AUROC", auprc = "AUPRC")
f3 <- function(x) formatC(x, digits = 3, format = "f"); f4 <- function(x) formatC(x, digits = 4, format = "f")
big <- function(x) formatC(x, big.mark = ",", format = "d")
pm <- function(v, se, d = 3) sprintf("%s (%s)", formatC(v, digits = d, format = "f"), formatC(se, digits = d + 1, format = "f"))
cases <- function(r) if (!is.na(r$nPos)) sprintf("%s + %s", big(r$nPos), big(r$nNeg)) else sprintf("%s in total, 20%% positive", big(r$nTotal))
desc <- c("BA-F1" = "Se = Sp = 0.95, margin 0.05", "BA-F2" = "margin 0.03", "BA-F3" = "margin 0.05, natural sampling", "BA-C1" = "Se = Sp = 0.95, W = 0.05", "BA-C2" = "W = 0.05, natural sampling",
  "MCC-F1" = "MCC 0.90 against 0.80", "MCC-F2" = "MCC 0.90 against 0.85", "MCC-F3" = "MCC 0.855 against 0.75, natural sampling", "MCC-C1" = "MCC 0.90, W = 0.05", "MCC-C2" = "MCC 0.855, W = 0.05, natural sampling",
  "F1-F1" = "F1 0.95 against 0.90", "F1-F2" = "F1 0.95 against 0.92", "F1-F3" = "F1 0.95 against 0.90, natural sampling", "F1-C1" = "F1 0.95, W = 0.05", "F1-C2" = "F1 0.95, W = 0.05, natural sampling",
  "AUROC-F1" = "AUROC 0.97 against 0.87", "AUROC-F2" = "AUROC 0.97 against 0.92", "AUROC-F3" = "AUROC 0.97 against 0.87, natural sampling", "AUROC-F4" = "AUROC 0.85 against 0.75", "AUROC-C1" = "AUROC 0.97, W = 0.05", "AUROC-C2" = "AUROC 0.97, W = 0.05, natural sampling",
  "AUPRC-F1" = "AUPRC 0.97 against 0.87", "AUPRC-F2" = "AUPRC 0.97 against 0.92", "AUPRC-F3" = "AUPRC 0.97 against 0.87, natural sampling", "AUPRC-C1" = "AUPRC 0.97, W = 0.05", "AUPRC-C2" = "AUPRC 0.97, W = 0.05, natural sampling", "AUPRC-C3" = "AUPRC 0.90, W = 0.05")
DIST <- c("binomial table" = "binomial table", binormal = "binormal, equal variances", "binormal-sd2" = "binormal, positive SD twice the negative SD", biexponential = "bi-exponential", logistic = "logistic")
ORDER <- names(desc); DORD <- names(DIST)
TEST <- c(ba = "Farrington-Manning score test", mcc = "Fisher-z Wald test", f1 = "logit Wald test", auroc = "score-form test, Hanley-McNeil SE at the floor", auprc = "studentized logit test, jackknife SE, SCOPE's critical value")
yn <- function(x) ifelse(is.na(x), "", ifelse(x, "yes", "**no**"))
io <- function(x) ifelse(is.na(x), "", ifelse(x, "within", "**outside**"))
pwr_verdict <- function(p, col = "criterion_met") { v <- p[[col]]; if (is.na(v)) return(""); if (v) return(if (col == "criterion_met") "yes" else "within")
  why <- if (!p$power_target_reached) "below the target" else if (p$simulated > p$scope_value) "above the stated power" else "below the stated power"
  sprintf("%s (%s)", if (col == "criterion_met") "**no**" else "**outside**", why) }
L <- character(); TB <- list()
tab <- function(key, lines) { TB[[key]] <<- lines; L <<- c(L, lines, "") }

# ---- Table S(d)-1: FDA-style, the planned test (main cells, then the AUPRC robustness cells)
P <- raw[raw$style == "fda" & raw$primary, ]
rowA <- function(id, dist) { p <- P[P$design_id == id & P$quantity == "power" & P$distribution == dist, ]; t <- P[P$design_id == id & P$quantity == "type1" & P$distribution == dist & !grepl("specificity lowered", P$hypothesis), ]
  rob <- p$robustness; ts <- if (any(grepl("largest", t$hypothesis))) t[grepl("largest", t$hypothesis), ] else t   # balanced accuracy: the cell SCOPE states a value for
  tv <- if (rob) io(all(t$within_thresholds)) else yn(all(t$criterion_met)); pv <- pwr_verdict(p, if (rob) "within_thresholds" else "criterion_met")
  sprintf("| %s | %s%s | %s | %s | %s | %s | %s | %s | %s%s; %s |", FAM[p$metric], desc[id], if (rob) sprintf("; scores: %s", DIST[dist]) else "", cases(p), TEST[p$metric], f4(ts$scope_value), pm(ts$simulated, ts$mcse, 4), f3(p$scope_value), pm(p$simulated, p$mcse), if (rob) "robustness: " else "", tv, pv) }
A <- c("**Table S(d)-1. FDA-style metric claims at the counts SCOPE plans: type I error and power of the test SCOPE's methods paragraph names.**", "",
  "| Metric | Design | Evaluable cases (positive + negative) | Planned test | Type I error stated by SCOPE | Simulated type I error (MCSE) | Power stated by SCOPE | Simulated power (MCSE) | Criterion met (type I error; power) |", "|---|---|---:|---|---:|---:|---:|---:|---|")
for (id in ORDER[ORDER %in% P$design_id]) A <- c(A, rowA(id, if (P$metric[P$design_id == id][1] %in% c("auroc", "auprc")) "binormal" else "binomial table"))
for (id in ORDER[ORDER %in% P$design_id]) if (P$metric[P$design_id == id][1] == "auprc") for (ds in setdiff(DORD[DORD %in% P$distribution[P$design_id == id]], "binormal")) A <- c(A, rowA(id, ds))
tab("S1", A)

# ---- Table S(d)-2: CAP-style, the planned interval (main cells, then the AUROC and AUPRC robustness cells)
Q <- raw[raw$style == "cap-gold" & raw$primary, ]
rowB <- function(id, dist) { cv <- Q[Q$design_id == id & Q$quantity == "coverage" & Q$distribution == dist, ]; w <- Q[Q$design_id == id & Q$quantity == "width_attainment" & Q$distribution == dist, ]; h <- hw[hw$design_id == id, ]; rob <- cv$robustness
  sprintf("| %s | %s%s | %s | %s | %s | %s | %s | %s | %s |", FAM[cv$metric], desc[id], if (rob) sprintf("; scores: %s", DIST[dist]) else "", cases(cv), cv$analysis, f3(cv$scope_value), pm(cv$simulated, cv$mcse), if (rob) "" else f4(h$half_width_at_anticipated), pm(w$simulated, w$mcse),
    if (rob) sprintf("robustness: %s", io(cv$within_thresholds)) else sprintf("%s; %s", yn(cv$criterion_met), yn(h$criterion_met))) }
B <- c("**Table S(d)-2. CAP-style metric claims at the counts SCOPE plans: coverage of the interval SCOPE's methods paragraph names, its half-width at the anticipated value, and how often a study's own half-width is at most W.**", "",
  "| Metric | Design | Evaluable cases (positive + negative) | Planned interval | Coverage stated by SCOPE | Simulated coverage (MCSE) | Half-width at the anticipated value | Share of studies with half-width at most W (MCSE) | Criterion met (coverage; half-width at the anticipated value) |", "|---|---|---:|---|---:|---:|---:|---:|---|")
for (id in ORDER[ORDER %in% Q$design_id]) B <- c(B, rowB(id, if (Q$metric[Q$design_id == id][1] %in% c("auroc", "auprc")) "binormal" else "binomial table"))
for (id in ORDER[ORDER %in% Q$design_id]) if (Q$metric[Q$design_id == id][1] %in% c("auroc", "auprc")) for (ds in setdiff(DORD[DORD %in% Q$distribution[Q$design_id == id]], "binormal")) B <- c(B, rowB(id, ds))
tab("S2", B)

# ---- Table S(d)-3: AUROC against a floor, the planned score form beside two Wald forms
U <- raw[raw$metric == "auroc" & raw$style == "fda", ]; an <- c(score = "score-form test, Hanley-McNeil SE at the floor", wald = "Wald test on the AUROC scale, DeLong SE (comparison)", logit = "Wald test on the logit scale, DeLong SE (comparison)")
C <- c("**Table S(d)-3. AUROC against a floor: the planned score form of the test beside two Wald forms, at the counts SCOPE plans.**", "",
  "| AUROC against the floor; evaluable cases (positive + negative) | Score distribution | Type I error: score-form test (the planned test) | Type I error: Wald test on the AUROC scale, DeLong SE | Type I error: Wald test on the logit scale, DeLong SE | Power: score-form test (the planned test) | Power: Wald test on the AUROC scale, DeLong SE | Power: Wald test on the logit scale, DeLong SE |", "|---|---|---:|---:|---:|---:|---:|---:|")
g <- function(id, ds, q, a) { r <- U[U$design_id == id & U$distribution == ds & U$quantity == q & U$analysis == an[a], ]; stopifnot(nrow(r) == 1); f3(r$simulated) }
for (id in ORDER[ORDER %in% U$design_id]) for (ds in DORD[DORD %in% U$distribution[U$design_id == id]]) { r <- U[U$design_id == id & U$distribution == ds, ][1, ]
  C <- c(C, sprintf("| %s; %s | %s | %s | %s | %s | %s | %s | %s |", sub("AUROC ", "", desc[id]), cases(r), DIST[ds], g(id, ds, "type1", "score"), g(id, ds, "type1", "wald"), g(id, ds, "type1", "logit"), g(id, ds, "power", "score"), g(id, ds, "power", "wald"), g(id, ds, "power", "logit"))) }
tab("S3", C)

# ---- Table S(d)-4: AUPRC, CAP-style: the planned interval beside two bootstrap intervals
V <- raw[raw$metric == "auprc" & raw$style == "cap-gold", ]
D <- c("**Table S(d)-4. AUPRC, CAP-style: the planned interval beside two bootstrap intervals, at the counts SCOPE plans, by score distribution.**", "",
  "| Design | Evaluable cases (positive + negative) | Score distribution | Interval | Simulated coverage (MCSE) | Share of studies with half-width at most W (MCSE) | Studies without an interval |", "|---|---:|---|---|---:|---:|---:|")
for (id in ORDER[ORDER %in% V$design_id]) for (ds in DORD[DORD %in% V$distribution[V$design_id == id]]) for (a in unique(V$analysis)) { cv <- V[V$design_id == id & V$distribution == ds & V$analysis == a & V$quantity == "coverage", ]; w <- V[V$design_id == id & V$distribution == ds & V$analysis == a & V$quantity == "width_attainment", ]
  D <- c(D, sprintf("| %s | %s | %s | %s | %s | %s | %s |", desc[id], cases(cv), DIST[ds], sub(" \\(comparison\\)", "", a), pm(cv$simulated, cv$mcse), pm(w$simulated, w$mcse), f4(as.numeric(sub("no interval in ([0-9.]+) of studies.*", "\\1", cv$extra))))) }
tab("S4", D)

# ---- Table A: every comparison analysis and every robustness cell
qn <- c(power = "power", type1 = "type I error", coverage = "coverage", width_attainment = "half-width at most W")
E <- raw[raw$role != "main cell", ]
TA <- c("**Table A. Comparison analyses and robustness cells (no criterion applies; for robustness cells of the planned analysis the last column says whether the value lies within the thresholds of the criterion).**", "",
  "| Metric | Design | Evaluable cases | Analysis | Scores or table | Hypothesis | Quantity | Simulated (MCSE) | Role | Within the thresholds |", "|---|---|---:|---|---|---|---|---:|---|---|")
for (i in seq_len(nrow(E))) { r <- E[i, ]; TA <- c(TA, sprintf("| %s | %s | %s | %s | %s | %s | %s | %s | %s | %s |", FAM[r$metric], desc[r$design_id], cases(r), r$analysis, DIST[r$distribution], r$hypothesis, qn[r$quantity], pm(r$simulated, r$mcse, if (r$quantity == "type1") 4 else 3), r$role, io(r$within_thresholds))) }
tab("A", TA)

# ---- Table B: enumeration in R against the values SCOPE prints
e6 <- function(x) ifelse(is.na(x), "", formatC(x, digits = 6, format = "f")); sc <- function(x) ifelse(is.na(x), "", formatC(x, digits = 2, format = "e"))
TBn <- c("**Table B. Enriched balanced accuracy, MCC and F1 designs: the probability of each simulated cell by enumeration of every table in R (numerical tolerance, no Monte Carlo error).**", "",
  "| Design | Hypothesis | Cases (positive + negative) | Quantity | Exact, independent R code | Stated by SCOPE | Difference | Within 0.000001 of the value SCOPE prints |", "|---|---|---:|---|---:|---:|---:|---|")
for (i in seq_len(nrow(ex))) { r <- ex[i, ]; TBn <- c(TBn, sprintf("| %s | %s | %s + %s | %s | %s | %s | %s | %s |", r$design_id, r$hypothesis, big(r$nPos), big(r$nNeg), qn[r$quantity], e6(r$exact_in_R), if (r$scope_prints_exact_value) e6(r$scope_value) else sprintf("%s (nominal)", f4(r$scope_value)), if (r$scope_prints_exact_value) sc(r$difference) else "", yn(r$criterion_met))) }
tab("B", TBn)
TC <- c("**Table C. FDA-style balanced accuracy: the quantities SCOPE prints for its enumerated design, recomputed by enumeration in R.**", "",
  "| Design | Quantity | Counts | Exact, independent R code | Stated by SCOPE | Difference | Criterion met | Note |", "|---|---|---|---:|---:|---:|---|---|")
for (i in seq_len(nrow(be))) { r <- be[i, ]; TC <- c(TC, sprintf("| %s | %s | %s | %s | %s | %s | %s | %s |", r$design_id, r$item, r$counts, e6(r$exact_in_R), e6(r$scope_value), if (is.na(r$tolerance)) "" else sc(r$difference), yn(r$criterion_met), r$note)) }
tab("C", TC)
if (!is.null(rng)) { TD <- c("**Table D. AUPRC, CAP-style: the central 95% range of the simulated estimates (the planning check SCOPE describes beside its large-sample count). Under natural sampling the number of positive cases of each simulated study is binomial, in this simulation and in SCOPE's. The two ends of the range SCOPE states are order statistics of its simulated estimates placed just outside the percentiles (an allowance for the Monte Carlo error of its simulation); its half-width at the plain percentiles is shown beside it. The independent range uses plain percentiles of 20,000 simulated studies.**", "",
  "| Design | Scores | Counts | Class counts of the simulated studies | Positive + negative cases (expected, when binomial) | Central 95% range, independent simulation | Half its width | SCOPE's stated range | SCOPE's stated half-width | SCOPE's half-width at the plain percentiles | Target W |", "|---|---|---|---|---:|---|---:|---|---:|---:|---:|")
  for (i in seq_len(nrow(rng))) { r <- rng[i, ]; TD <- c(TD, sprintf("| %s | %s | %s | %s | %s + %s | %s to %s | %s | %s | %s | %s | %s |", r$design_id, DIST[r$distribution], r$counts, r$class_counts, big(round(r$nPos)), big(round(r$nNeg)), f3(r$lower), f3(r$upper), f4(r$half_width),
    if (is.na(r$scope_lower)) "" else sprintf("%s to %s", f3(r$scope_lower), f3(r$scope_upper)), if (is.na(r$scope_half_width)) "" else f4(r$scope_half_width), if (is.na(r$scope_half_width_percentile)) "" else f4(r$scope_half_width_percentile), f3(r$W))) }
  tab("D", TD) }
writeLines(L, "results/tables.md")

# ---- facts quoted in summary.md and in the notes of the supplementary tables
rg <- function(x, d = 3) sprintf(paste0("%.", d, "f to %.", d, "f"), min(x), max(x)); M <- raw[raw$role == "main cell", ]; J <- M[!is.na(M$criterion_met), ]
sel <- function(...) { r <- raw; a <- list(...); for (n in names(a)) r <- r[r[[n]] %in% a[[n]], ]; r }
F <- c(sprintf("judged simulation cells: %d (type I error %d, power %d, coverage %d); criterion met: %d; not met: %d", nrow(J), sum(J$quantity == "type1"), sum(J$quantity == "power"), sum(J$quantity == "coverage"), sum(J$criterion_met), sum(!J$criterion_met)),
  sprintf("cells not met: %s", paste(sprintf("%s %s %s (stated %.4f, simulated %.4f, MCSE %.4f)", J$design_id[!J$criterion_met], J$quantity[!J$criterion_met], J$hypothesis[!J$criterion_met], J$scope_value[!J$criterion_met], J$simulated[!J$criterion_met], J$mcse[!J$criterion_met]), collapse = "; ")),
  sprintf("robustness cells of the planned analysis: %d evaluated; outside the thresholds: %s", sum(!is.na(raw$within_thresholds)), paste(sprintf("%s %s %s %s (simulated %.4f, MCSE %.4f)", raw$design_id, raw$distribution, raw$quantity, raw$hypothesis, raw$simulated, raw$mcse)[!is.na(raw$within_thresholds) & !raw$within_thresholds], collapse = "; ")),
  sprintf("enumeration, cells where SCOPE prints an exact value: %d; within 1e-6: %d; largest absolute difference %.2e", sum(ex$scope_prints_exact_value), sum(ex$criterion_met, na.rm = TRUE), max(abs(ex$difference[ex$scope_prints_exact_value]))),
  sprintf("balanced-accuracy enumeration rows with a criterion: %d; met: %d", sum(!is.na(be$criterion_met)), sum(be$criterion_met, na.rm = TRUE)),
  sprintf("half-width at the anticipated value: %d designs; at most W + 0.0005 in %d; range %s", nrow(hw), sum(hw$criterion_met), rg(hw$half_width_at_anticipated, 4)))
for (m in names(FAM)) for (q in c("type1", "power", "coverage", "width_attainment")) { x <- M[M$metric == m & M$quantity == q, ]; if (nrow(x)) F <- c(F, sprintf("main cells, %s, %s: simulated %s (stated %s); MCSE at most %.5f", FAM[m], qn[q], rg(x$simulated, 4), if (all(is.na(x$scope_value))) "none" else rg(x$scope_value, 4), max(x$mcse))) }
for (a in unique(raw$analysis[raw$metric == "auroc" & raw$style == "fda"])) for (q in c("type1", "power")) for (rb in c(FALSE, TRUE)) { x <- sel(metric = "auroc", style = "fda", analysis = a, quantity = q, robustness = rb); if (nrow(x)) F <- c(F, sprintf("AUROC FDA, %s, %s, %s: %s; MCSE at most %.5f", a, qn[q], if (rb) "other score distributions" else "binormal", rg(x$simulated, 4), max(x$mcse))) }
for (a in unique(raw$analysis[raw$metric == "auprc" & raw$style == "cap-gold"])) for (ds in unique(raw$distribution[raw$metric == "auprc" & raw$style == "cap-gold"])) for (q in c("coverage", "width_attainment")) { x <- sel(metric = "auprc", style = "cap-gold", analysis = a, quantity = q, distribution = ds); if (nrow(x)) F <- c(F, sprintf("AUPRC CAP, %s, %s, %s: %s (%d cells); MCSE at most %.5f", a, ds, qn[q], rg(x$simulated, 4), nrow(x), max(x$mcse))) }
x <- sel(style = "cap-gold", role = "main cell", quantity = "width_attainment"); F <- c(F, sprintf("CAP main cells, share of studies with half-width at most W: %s", rg(x$simulated, 3)))
x <- sel(metric = "auroc", style = "cap-gold"); for (a in unique(x$analysis)) for (q in c("coverage", "width_attainment")) for (rb in c(FALSE, TRUE)) { y <- x[x$analysis == a & x$quantity == q & x$robustness == rb, ]; if (nrow(y)) F <- c(F, sprintf("AUROC CAP, %s, %s, %s: %s", a, qn[q], if (rb) "other score distributions" else "binormal", rg(y$simulated, 4))) }
if (file.exists("results/auroc-wald-check-proc.csv")) { pc <- read.csv("results/auroc-wald-check-proc.csv", stringsAsFactors = FALSE); F <- c(F, sprintf("pROC check: %s", paste(sprintf("%s: %.4f (MCSE %.4f, %d studies)", pc$analysis, pc$rate, pc$mcse, pc$n_sim), collapse = "; "))) }
writeLines(F, "results/facts.txt")

# ---- the table blocks of summary.md
if (file.exists("summary.md")) { S <- readLines("summary.md", warn = FALSE)
  for (key in names(TB)) { b <- which(S == sprintf("<!-- BEGIN table %s -->", key)); e <- which(S == sprintf("<!-- END table %s -->", key)); if (length(b) == 1 && length(e) == 1 && e > b) S <- c(S[seq_len(b)], TB[[key]], S[e:length(S)]) }
  writeLines(S, "summary.md") }
cat(F, sep = "\n")
