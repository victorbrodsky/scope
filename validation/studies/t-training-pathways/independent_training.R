# Independent re-implementation of the training and fine-tuning sizing of SCOPE 93.36.
# Prognostic training: the events floor counts the events observed by the horizon after censoring (protocol.md, amendment of 2026-11-26).
# Written from the formulas as the page documents them (the Active formula and the methods paragraph of each training design, the
# stated range of each field; they are collected in summary.md, section "Model", and in the formula_latex column of
# training-pathways.csv), with no code taken from SCOPE.
# It recomputes every row of results/grid-scope.csv (the inputs the page read and the Total the page published) and writes
# independent-check.csv. Prespecified tolerance (protocol.md): the same whole number for the Total, and a relative difference below
# 1e-9 for the unrounded per-class (per-level, per-bin, whole-set) requirement.
# Usage (from the repository root):  Rscript validation/studies/t-training-pathways/independent_training.R
suppressWarnings(suppressMessages({ library(stats) }))
args <- commandArgs(trailingOnly = FALSE); here <- dirname(sub('--file=', '', args[grep('--file=', args)])); if (length(here) == 0 || here == '') here <- '.'
g <- read.csv(file.path(here, 'results', 'grid-scope.csv'), stringsAsFactors = FALSE)

up <- function(x) ceiling(x - 1e-9)                      # round up to whole parts (a value within 1e-9 of a whole number is that number)
num_list <- function(s) as.numeric(strsplit(as.character(s), ';', fixed = TRUE)[[1]])
yes <- function(x) identical(tolower(as.character(x)), 'true')     # the page writes true / false

# learning curve 1 - A = alpha * n^(-beta), solved for n, then the modifiers
curve_n <- function(target, alpha, beta, tau, mcap, faug) (alpha / max(0.001, 1 - target))^(1 / beta) * tau * mcap / max(1, faug)
# credit for labeled patches: f_patch = [1 + (m - 1) rho] / m with labels on patches, 1 with one label per part
patch_factor <- function(labels, rho, m) if (identical(labels, 'tile')) (1 + (min(1e6, max(1, m)) - 1) * min(1, max(0, rho))) / min(1e6, max(1, m)) else 1

# Riley et al. 2019 Part II (time-to-event), as SCOPE declares it: S = 0.90, optimism 0.05, overall risk within 0.05
riley_tte <- function(p, R2nag, rate, meanFU, horizon) {
  e <- rate * meanFU; lnL0 <- e * log(e) - e; maxR2 <- 1 - exp(2 * lnL0); R2 <- R2nag * maxR2; S <- 0.90
  n1 <- p / ((S - 1) * log(1 - R2 / S))
  S2 <- R2 / (R2 + 0.05 * maxR2); n2 <- if (S2 > S) p / ((S2 - 1) * log(1 - R2 / S2)) else 0
  E0 <- exp(-rate * horizon)
  d_up <- if (E0 - 0.05 > 0) (-log(E0 - 0.05) / horizon - rate) else Inf
  d_lo <- rate + log(E0 + 0.05) / horizon
  d <- min(d_up, d_lo); n3 <- qnorm(0.975)^2 * rate / (meanFU * d^2)
  max(n1, n2, n3)
}
# Riley et al. 2019 Part I (continuous outcome): eq 9 to 12, each solved for its own minimum
riley_cont <- function(p, R2, sd, mu) {
  copas <- function(n) { app <- (R2 * (n - p - 1) + p) / (n - 1); 1 + (p - 2) / (n * log(1 - app)) }
  n1 <- p + 2; if (p > 2) { n <- p + 2; while (!(copas(n) >= 0.90)) n <- n + 1; n1 <- n }
  n2 <- max(p + 2, up(1 + p * (1 - R2) / 0.05))
  mmoe <- function(df) sqrt(max(qchisq(0.975, df) / df, df / qchisq(0.025, df)))
  df <- 2; while (mmoe(df) > 1.10) df <- df + 1; n3 <- df + p + 1
  hw <- function(n) qt(0.975, n - p - 1) * sd * sqrt((1 - R2) / n)
  n4 <- p + 2; while (hw(n4) > 0.10 * mu) n4 <- n4 + 1
  max(n1, n2, n3, n4)
}

one <- function(r) {
  fine <- r$phase %in% c('fine-tuning-imagenet', 'fine-tuning-foundation')
  tau <- if (fine) r$pretrainMult else 1                     # the pretraining multiplier is read in the two fine-tuning phases only
  mcap <- min(1e6, max(1e-4, r$modelCapacity)); deff <- r$DEFF
  f <- if (r$outcome %in% c('cont-correlation', 'prognostic-time-to-event')) 1 else patch_factor(r$trainingLabels, r$rhoPatch, r$tilesPerPart)
  K <- r$nClasses; prevs <- num_list(r$prevs); natural <- identical(r$sampling, 'natural')
  per <- NA; total <- NA
  if (r$outcome %in% c('single', 'multi')) {
    # the curve is read per class (per label): every class needs the curve's count
    n_class <- max(r$lcFloor, curve_n(r$Atarget, r$lc_alpha, r$lc_beta, tau, mcap, r$augFactor)) * deff
    per <- max(r$diagnosticUnitsFloor, n_class * f)
    if (natural) total <- up(up(per) / min(pmax(0.001, prevs)))
    else if (r$outcome == 'multi') total <- up(K * up(per) / min(max(1, K), max(1, r$labelsPerPart)))
    else total <- K * up(per)
  } else if (r$outcome %in% c('cont-segmented', 'ordinal')) {
    # one curve for the whole set, shared by the K bins or levels; an ordinal model's target is kappa_w
    target <- if (r$outcome == 'ordinal') min(0.99, max(0.10, r$kappa_w)) else r$Atarget
    n_set <- max(r$lcFloor * K, curve_n(target, r$lc_alpha, r$lc_beta, tau, mcap, r$augFactor)) * deff
    if (natural) { p <- pmax(1e-4, prevs); nk <- pmax(r$diagnosticUnitsFloor, pmax(r$lcFloor, n_set * p) * f); per <- max(nk); total <- up(max(up(nk) / p)) }
    else { per <- max(r$diagnosticUnitsFloor, max(r$lcFloor, n_set / K) * f); total <- K * up(per) }
  } else if (r$outcome == 'cont-correlation') {
    nR <- if (yes(r$contDevModel) && natural) riley_cont(r$K_predictors, r$contDevR2adj, r$contOutcomeSD, r$contDevMean) else 0
    per <- max(r$lcFloor, curve_n(r$Atarget, r$lc_alpha, r$lc_beta, tau, mcap, r$augFactor), nR) * deff
    per <- max(r$diagnosticUnitsFloor, per); total <- up(per)
  } else if (r$outcome == 'prognostic-time-to-event') {
    Ct <- min(0.95, max(0.55, r$C_target)); s <- r$prognosticLCScale
    n_lc <- curve_n(Ct, r$lc_alpha, r$lc_beta * s, tau, mcap, r$augFactor)
    w <- num_list(r$strataW); p <- pmin(0.9999, pmax(1e-4, num_list(r$strataPi))); G <- length(p)
    # censoring: the Censoring field C (0.10 when blank), or the value entered for each stratum when censoring is entered per stratum
    C0 <- if (is.na(suppressWarnings(as.numeric(r$C_censor)))) 0.10 else min(0.99, max(0, as.numeric(r$C_censor)))
    cg <- if (G >= 2 && yes(r$censoringPerStratum)) pmin(0.99, pmax(0, num_list(r$strataC))) else rep(C0, max(1, G))
    if (G >= 2) {
      if (natural) { a <- w; pi_train <- sum(w * p); e <- w * p / sum(w * p) }
      else if (all(abs(cg - cg[1]) < 1e-12)) { a <- (1 / p) / sum(1 / p); pi_train <- G / sum(1 / p); e <- rep(1 / G, G) }   # one censoring fraction: n_g proportional to 1/pi_g
      else { y <- p * (1 - cg); a <- (1 / y) / sum(1 / y); pi_train <- sum(1 / (1 - cg)) / sum(1 / y); e <- (1 / (1 - cg)) / sum(1 / (1 - cg)) }   # equal observed events per stratum
    } else { a <- 1; pi_train <- p[1]; e <- 1; cg <- C0 }
    pi_train <- min(0.999, max(0.001, pi_train))
    cbar <- sum(e * cg)                                     # the censoring of the training strata weighted by their share of the expected events
    # events floor: the entered events-per-predictor minimum over the whole range of its field (1 to 1,000), times the number of
    # candidate predictor parameters (field range 1 to 100), counted in events observed by T after censoring
    n_epv <- min(1000, max(1, r$EPV_min)) * min(100, max(1, r$K_predictors)) / (pi_train * (1 - cbar))
    # the per-stratum events target (when switched on): a floor in observed events in every stratum
    if (G >= 2 && yes(r$eventsEnforce)) { tgt <- max(1, r$eventsTarget); n_epv <- max(n_epv, tgt / min(a * p * (1 - cg))) }
    nR <- if (yes(r$rileyDevModel) && natural) riley_tte(min(100, max(1, r$K_predictors)), r$rileyDevR2nag, r$rileyDevRate, r$rileyDevMeanFU, r$T_horizon) else 0
    per <- max(n_lc, n_epv, nR) * deff
    # the Total shown is the sum of the per-stratum counts, each rounded up
    total <- if (G >= 2) max(sum(ceiling(per * a)), ceiling(per)) else ceiling(per)
  }
  # labeled non-evaluable examples: the set is at least G_neval x n_neval,cat x DEFF
  if (is.finite(r$p_neval) && r$p_neval > 0 && is.finite(r$nNevalCategories)) total <- max(total, ceiling(r$nNevalCategories * r$nNevalPerCat * deff))
  c(per = per, total = total)
}

res <- t(sapply(seq_len(nrow(g)), function(i) one(g[i, ])))
out <- data.frame(id = g$id, block = g$block, phase = g$phase, outcome = g$outcome, sampling = g$sampling, labels = g$trainingLabels, classes = g$nClasses, target = ifelse(g$outcome == 'ordinal', g$kappa_w, ifelse(g$outcome == 'prognostic-time-to-event', g$C_target, g$Atarget)),
  events_per_predictor = ifelse(g$outcome == 'prognostic-time-to-event', g$EPV_min, NA), predictor_parameters = ifelse(g$outcome == 'prognostic-time-to-event', g$K_predictors, NA),
  note = g$note, scope_status = g$status, scope_total = g$nTotalCard, independent_total = res[, 'total'], scope_unrounded = g$nPerClass, independent_unrounded = res[, 'per'], stringsAsFactors = FALSE)
out$total_identical <- out$scope_total == out$independent_total
out$rel_diff_unrounded <- abs(out$scope_unrounded - out$independent_unrounded) / pmax(1, abs(out$independent_unrounded))
# the prognostic branch publishes its requirement already rounded up; compare it with the rounded independent value
pr <- out$outcome == 'prognostic-time-to-event'; out$rel_diff_unrounded[pr] <- abs(out$scope_unrounded[pr] - ceiling(out$independent_unrounded[pr])) / pmax(1, out$independent_unrounded[pr])
out$within_tolerance <- out$total_identical & (out$rel_diff_unrounded < 1e-9)
write.csv(out, file.path(here, 'independent-check.csv'), row.names = FALSE)
cat(sprintf('rows %d; Totals identical %d; unrounded within 1e-9: %d; all within tolerance %d; largest relative difference %.3g\n', nrow(out), sum(out$total_identical), sum(out$rel_diff_unrounded < 1e-9), sum(out$within_tolerance), max(out$rel_diff_unrounded)))
bad <- out[!out$within_tolerance, ]
if (nrow(bad)) { cat('MISMATCHES:\n'); print(bad[, c('id', 'block', 'phase', 'outcome', 'sampling', 'labels', 'classes', 'target', 'scope_total', 'independent_total', 'scope_unrounded', 'independent_unrounded', 'note')], row.names = FALSE) }
cat('by block:\n'); print(aggregate(within_tolerance ~ block, out, function(x) sprintf('%d of %d', sum(x), length(x))), row.names = FALSE)
cat('by status:\n'); print(table(out$scope_status))
sink(file.path(here, 'results', 'R-session.txt')); print(sessionInfo()); sink()
