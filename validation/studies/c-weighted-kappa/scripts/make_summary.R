#!/usr/bin/env Rscript
# Validation study (c): turn results/cells.csv, results/critical-value-grid.csv and the page readings into the summary files.
# Run from the repository root: Rscript validation/studies/c-weighted-kappa/scripts/make_summary.R
# The acceptance criterion is the one of protocol.md (analysis A); nothing is fitted or tuned here.
suppressPackageStartupMessages(library(jsonlite))
DIR <- "validation/studies/c-weighted-kappa"
R <- function(...) file.path(DIR, Sys.getenv("C_RESULTS", "results"), ...)   # C_RESULTS=results-dev for a development run
sv <- fromJSON(R("scope-values.json"), simplifyVector = FALSE)
svm <- if (file.exists(R("scope-values-minified-build.json"))) fromJSON(R("scope-values-minified-build.json"), simplifyVector = FALSE) else NULL
cpu <- if (file.exists(R("planner-time.csv"))) read.csv(R("planner-time.csv"), stringsAsFactors = FALSE) else NULL
cells <- read.csv(R("cells.csv"), stringsAsFactors = FALSE)
grid <- read.csv(R("critical-value-grid.csv"), stringsAsFactors = FALSE)
A1 <- 0.025
wilson <- function(x, n, z = qnorm(0.975)) { p <- x / n; d <- 1 + z^2 / n; cc <- (p + z^2 / (2 * n)) / d; h <- z * sqrt(p * (1 - p) / n + z^2 / (4 * n^2)) / d; c(cc - h, cc + h) }
sharesTxt <- function(d, p) if (grepl("equal", d$shares)) "equal shares" else paste0("shares ", paste(format(round(p, 2), nsmall = 2), collapse = ", "))
desc <- function(s) { d <- s$design; p <- unlist(s$spec$p)
  paste0(if (d$style == "fda") "FDA-style, one-sided alpha 0.025" else "CAP-style, two-sided alpha 0.05", "; ", d$K, " grades; ", d$weights, " weights; ", sharesTxt(d, p), "; ",
    if (d$model == "latent") "latent-normal table" else "diagonal-mixture table", if (d$eps > 0) paste0("; reference one grade off with probability ", d$eps) else "",
    "; kappa_w ", format(d$kw, nsmall = 2), " against kappa_0 ", format(d$k0, nsmall = 2), "; target power ", format(d$power, nsmall = 2), "; n = ", s$res$n) }
get <- function(id, kt, samp = "multinomial") cells[cells$design_id == id & abs(cells$kappa_true - kt) < 1e-9 & cells$sampling == samp, ]
ggrid <- function(id, kt) { g <- grid[grid$design_id == id & abs(grid$kappa_true - kt) < 1e-9 & grid$sampling == "multinomial", ]; g[order(g$offset), ] }
f3 <- function(x) formatC(x, format = "f", digits = 3); f4 <- function(x) formatC(x, format = "f", digits = 4)
sumrows <- list(); per <- list(); tb <- list(); sens <- list(); expl <- list(); md <- c()
for (s in sv$designs) { d <- s$design; if (!identical(s$simStatus, "ok")) stop("no simulated plan for ", d$id)
  alt <- get(d$id, d$kw); nul <- get(d$id, d$k0); if (nrow(alt) != 1 || nrow(nul) != 1) stop("missing cell ", d$id)
  stopifnot(alt$n == s$res$n, abs(alt$crit - s$res$crit) < 1e-12, alt$reps == nul$reps)
  P <- s$res$power; mS <- sqrt(P * (1 - P) / s$res$reps$fin); tol <- 3 * sqrt(alt$mcse_A^2 + mS^2)
  okT <- nul$rej_A <= A1 + 3 * nul$mcse_A                     # type I error
  okPt <- alt$rej_A >= d$power - 3 * alt$mcse_A               # power, target
  okPs <- abs(alt$rej_A - P) <= tol                           # power, stated
  okC <- NA; if (d$style == "cap") okC <- alt$coverage_B >= 0.95 - 3 * alt$mcse_cov - 0.010
  wp <- wilson(alt$count_A, alt$reps); wt <- wilson(nul$count_A, nul$reps)
  sm <- if (!is.null(svm)) { x <- svm$designs[[which(sapply(svm$designs, function(z) z$id) == d$id)]]; x } else NULL
  cp <- if (!is.null(cpu)) cpu[cpu$design_id == d$id, ] else NULL
  fam <- "weighted kappa (ordinal)"
  sumrows[[length(sumrows) + 1]] <- data.frame(study = "c", family = fam, design_id = d$id, description = desc(s), quantity = "power", scope_value = P, simulated = alt$rej_A, mcse = alt$mcse_A, n_sim = alt$reps, criterion_met = okPt && okPs,
    note = paste0(sprintf("target power %.2f; SCOPE states %.4f (95%% Monte Carlo interval %.4f to %.4f, %s simulated studies); critical value c = %.4f, the largest of %d (%s; %s), each order statistic %s of %s null statistics under its table; large-sample count %.1f", d$power, P, s$res$powerLo, s$res$powerHi, format(s$res$reps$fin, big.mark = ","), s$res$crit, length(unlist(s$res$refTables)), paste(unlist(s$res$refTables), collapse = ", "), paste(sprintf("%.4f", unlist(s$res$critEach)), collapse = ", "), format(s$res$critIndex, big.mark = ","), format(s$res$nullReps, big.mark = ","), s$spec$n0),
      if (!okPs) "; criterion missed: |simulated - stated| exceeds 3 combined Monte Carlo standard errors" else "", if (!okPt) "; criterion missed: simulated power below target - 3 MCSE" else ""), stringsAsFactors = FALSE)
  sumrows[[length(sumrows) + 1]] <- data.frame(study = "c", family = fam, design_id = d$id, description = desc(s), quantity = "type1", scope_value = A1, simulated = nul$rej_A, mcse = nul$mcse_A, n_sim = nul$reps, criterion_met = okT,
    note = paste0(sprintf("one-sided test level 0.025; SCOPE states %.4f (Monte Carlo standard error %.4f, %s further null studies); critical value c = %.4f", s$res$size, s$res$sizeMcse, format(s$res$reps$size, big.mark = ","), s$res$crit), if (!okT) "; criterion missed: simulated type I error above 0.025 + 3 MCSE" else ""), stringsAsFactors = FALSE)
  if (d$style == "cap") sumrows[[length(sumrows) + 1]] <- data.frame(study = "c", family = fam, design_id = d$id, description = desc(s), quantity = "coverage", scope_value = 0.95, simulated = alt$coverage_B, mcse = alt$mcse_cov, n_sim = alt$reps, criterion_met = okC,
      note = paste0(sprintf("two-sided 95%% interval kappa_hat +/- 1.96 ASE (Fleiss-Cohen-Everitt) at SCOPE's n, an interval SCOPE does not plan (its ordinal design is a test); median half-width %.3f; SCOPE has no half-width target for an ordinal output", alt$median_halfwidth), if (!okC) "; criterion missed: coverage below 0.95 - 3 MCSE - 0.010" else ""), stringsAsFactors = FALSE)
  per[[length(per) + 1]] <- data.frame(design_id = d$id, style = d$style, grades = d$K, weights = d$weights, shares = paste(format(unlist(s$spec$p), digits = 4), collapse = " "), table = d$model, eps_grade = d$eps, kappa_w = d$kw, kappa_0 = d$k0, target_power = d$power, alpha_test = A1,
    n_large_sample = s$spec$n0, n = s$res$n, total_cohort_card = s$total, critical_value = s$res$crit, reference_tables = paste(unlist(s$res$refTables), collapse = " "), critical_values_by_table = paste(sprintf("%.6f", unlist(s$res$critEach)), collapse = " "), plan_mode = if (is.null(s$res$mode)) NA else s$res$mode, critical_index = s$res$critIndex, null_studies = s$res$nullReps, looks = s$res$powerLooks, accepted_look = s$res$acceptedLook,
    scope_power = P, scope_power_lo95 = s$res$powerLo, scope_power_hi95 = s$res$powerHi, scope_power_studies = s$res$reps$fin, scope_type1 = s$res$size, scope_type1_mcse = s$res$sizeMcse, scope_type1_studies = s$res$reps$size,
    sim_power = alt$rej_A, sim_power_mcse = alt$mcse_A, sim_power_lo95 = wp[1], sim_power_hi95 = wp[2], sim_type1 = nul$rej_A, sim_type1_mcse = nul$mcse_A, sim_type1_lo95 = wt[1], sim_type1_hi95 = wt[2], sim_studies = alt$reps,
    power_minus_target = alt$rej_A - d$power, power_minus_stated = alt$rej_A - P, stated_power_tolerance = tol, type1_minus_stated = nul$rej_A - s$res$size,
    type1_criterion_met = okT, power_target_criterion_met = okPt, power_stated_criterion_met = okPs, coverage_95_interval = if (d$style == "cap") alt$coverage_B else NA, coverage_mcse = if (d$style == "cap") alt$mcse_cov else NA, coverage_criterion_met = okC,
    all_criteria_met = okT && okPt && okPs && (is.na(okC) || okC),
    planner_clock_ms_readable = s$res$ms, load_average_readable = s$loadAverage1min, planner_clock_ms_minified = if (!is.null(sm)) sm$res$ms else NA, load_average_minified = if (!is.null(sm)) sm$loadAverage1min else NA,
    planner_cpu_ms_readable = if (!is.null(cp) && nrow(cp)) cp$cpu_ms[cp$build == "readable"][1] else NA, planner_cpu_ms_minified = if (!is.null(cp) && nrow(cp)) cp$cpu_ms[cp$build == "minified"][1] else NA, stringsAsFactors = FALSE)
  for (q in c("power", "type1")) { r <- if (q == "power") alt else nul
    tb[[length(tb) + 1]] <- data.frame(design_id = d$id, description = desc(s), quantity = q, nominal_or_target = if (q == "power") d$power else A1, planned_analysis_A = r$rej_A, mcse_A = r$mcse_A, textbook_test_B = r$rej_B, mcse_B = r$mcse_B,
      coverage_95_interval = r$coverage_B, mcse_coverage = r$mcse_cov, median_halfwidth = r$median_halfwidth, n = r$n, n_sim = r$reps, stringsAsFactors = FALSE)
    sens[[length(sens) + 1]] <- data.frame(design_id = d$id, description = desc(s), sampling = "multinomial", quantity = q, nominal_or_target = if (q == "power") d$power else A1, planned_analysis_A = r$rej_A, mcse_A = r$mcse_A,
      nominal_z_in_place_of_c = r$rej_Az, mcse_Az = r$mcse_Az, printed_rounded_values = r$rej_Aprint, mcse_Aprint = r$mcse_Aprint, textbook_test_B = r$rej_B,
      criterion_met_A = if (q == "power") (okPt && okPs) else okT, n = r$n, n_sim = r$reps, stringsAsFactors = FALSE) }
  ea <- get(d$id, d$kw, "enriched"); en <- get(d$id, d$k0, "enriched")
  if (nrow(ea) == 1 && nrow(en) == 1) for (q in c("power", "type1")) { r <- if (q == "power") ea else en
    ok <- if (q == "power") (r$rej_A >= d$power - 3 * r$mcse_A) else (r$rej_A <= A1 + 3 * r$mcse_A)
    sens[[length(sens) + 1]] <- data.frame(design_id = d$id, description = desc(s), sampling = "enriched (the per-grade counts the page plans, ceil(N/K) per reference grade; reweighted)", quantity = q, nominal_or_target = if (q == "power") d$power else A1, planned_analysis_A = r$rej_A, mcse_A = r$mcse_A,
      nominal_z_in_place_of_c = r$rej_Az, mcse_Az = r$mcse_Az, printed_rounded_values = r$rej_Aprint, mcse_Aprint = r$mcse_Aprint, textbook_test_B = r$rej_B,
      criterion_met_A = ok, n = r$n, n_sim = r$reps, stringsAsFactors = FALSE) }
  # exploratory: how the type I error and the power move with the critical value (slopes over c - 0.06 to c + 0.06)
  g0 <- ggrid(d$id, d$k0); g1 <- ggrid(d$id, d$kw); span <- max(g0$offset) - min(g0$offset)
  sl0 <- (g0$rej_A[which.min(g0$offset)] - g0$rej_A[which.max(g0$offset)]) / span      # decrease of the type I error per unit of c
  sl1 <- (g1$rej_A[which.min(g1$offset)] - g1$rej_A[which.max(g1$offset)]) / span      # decrease of the power per unit of c
  sdq <- function(B) sqrt(0.975 * 0.025 / B) / sl0                                     # Monte Carlo SD of a plain simulated 97.5% point from B null studies
  powAt <- function(cv) approx(g1$critical_value, g1$rej_A, xout = cv, rule = 1)$y
  expl[[length(expl) + 1]] <- data.frame(design_id = d$id, n = s$res$n, critical_value_scope = s$res$crit, critical_index = s$res$critIndex, plain_97.5_point_this_study = nul$stat_q975, order_statistic_same_index_this_study = nul$stat_order_k,
    scope_c_minus_plain_point = s$res$crit - nul$stat_q975, scope_c_minus_same_index = s$res$crit - nul$stat_order_k, allowance_same_index_minus_plain = nul$stat_order_k - nul$stat_q975,
    type1_slope_per_unit_c = sl0, power_slope_per_unit_c = sl1, sd_plain_point_10000 = sdq(1e4), sd_plain_point_100000 = sdq(1e5),
    power_change_per_sd_10000 = sl1 * sdq(1e4), power_change_per_sd_100000 = sl1 * sdq(1e5), type1_change_per_sd_10000 = sqrt(0.975 * 0.025 / 1e4), type1_change_per_sd_100000 = sqrt(0.975 * 0.025 / 1e5),
    power_at_scope_c = alt$rej_A, power_at_plain_point = powAt(nul$stat_q975), power_given_up_by_allowance = powAt(nul$stat_q975) - powAt(nul$stat_order_k), stringsAsFactors = FALSE)
  crit <- if (okT && okPt && okPs && (is.na(okC) || okC)) "yes" else paste0("no (", paste(c(if (!okPs) "a", if (!okPt || !okT) "b", if (!is.na(okC) && !okC) "c"), collapse = ", "), ")")
  md <- c(md, paste0("| ", d$id, " | ", if (d$style == "fda") "FDA" else "CAP", " | ", d$K, " | ", d$weights, " | ", if (grepl("equal", d$shares)) "equal" else paste(format(round(unlist(s$spec$p), 2), nsmall = 2), collapse = ", "), " | ", if (d$model == "latent") "latent-normal" else "diagonal mixture",
    if (d$eps > 0) ", reference one grade off in 5%" else "", " | ", format(d$kw, nsmall = 2), " / ", format(d$k0, nsmall = 2), " | ", format(d$power, nsmall = 2), " | ", s$res$n, " | ", f3(s$res$crit),
    " | ", f4(nul$rej_A), " (", f4(nul$mcse_A), ") | ", f3(P), " | ", f3(alt$rej_A), " (", f3(wp[1]), " to ", f3(wp[2]), ") | ", f3(nul$rej_B), " | ", f3(alt$rej_B), " | ", crit, " |")) }
S <- do.call(rbind, sumrows); write.csv(S, R("summary.csv"), row.names = FALSE)
PD <- do.call(rbind, per); write.csv(PD, R("per-design.csv"), row.names = FALSE)
write.csv(do.call(rbind, tb), R("textbook-test.csv"), row.names = FALSE)
SE <- do.call(rbind, sens); write.csv(SE, R("sensitivity.csv"), row.names = FALSE)
EX <- do.call(rbind, expl); write.csv(EX, R("critical-value-sensitivity.csv"), row.names = FALSE)
hdr <- c("| Design | Style | Grades | Weights | Grade shares | Planning table | Planned / null kappa_w | Target power | Planned cases n (SCOPE) | Critical value c (SCOPE) | Simulated type I error (MCSE) | Power SCOPE states | Simulated power (95% Monte Carlo interval) | Textbook test: type I error | Textbook test: power | Criterion met |",
         "|---|---|---:|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|")
writeLines(c(hdr, md), R("table.md"))
# one row per design for summary.md: count, critical value, simulated power with its 95% Monte Carlo interval, simulated type I error, each part
# of the criterion, and the run time of the page's planning simulation
yn <- function(x) ifelse(is.na(x), "", ifelse(x, "met", "MISSED"))
sec <- function(ms) ifelse(is.na(ms), "", formatC(ms / 1000, format = "f", digits = 2))
pm <- c("| Design | Large-sample count | Count n planned by SCOPE | Critical value c (order statistic of 100,000) | Looks (accepted look) | Power SCOPE states (95% Monte Carlo interval) | Simulated power (95% Monte Carlo interval) | Type I error SCOPE states (MCSE) | Simulated type I error (MCSE) | Type I error at most 0.025 + 3 MCSE | Power at least target - 3 MCSE | Power within 3 combined MCSE of the stated power | Coverage of the textbook interval (CAP rows) | Planning simulation: processor time, s (readable / minified) | Planning simulation: page clock under load, s (readable / minified) |",
        "|---|---:|---:|---|---|---|---|---|---|---|---|---|---|---|---|")
for (i in seq_len(nrow(PD))) { x <- PD[i, ]
  pm <- c(pm, paste0("| ", x$design_id, " | ", formatC(x$n_large_sample, format = "f", digits = 1), " | ", x$n, " | ", f4(x$critical_value), " (", format(x$critical_index, big.mark = ","), ") | ", x$looks, " (", x$accepted_look, ") | ",
    f4(x$scope_power), " (", f4(x$scope_power_lo95), " to ", f4(x$scope_power_hi95), ") | ", f4(x$sim_power), " (", f4(x$sim_power_lo95), " to ", f4(x$sim_power_hi95), ") | ", f4(x$scope_type1), " (", f4(x$scope_type1_mcse), ") | ", f4(x$sim_type1), " (", f4(x$sim_type1_mcse), ") | ",
    yn(x$type1_criterion_met), " | ", yn(x$power_target_criterion_met), " | ", yn(x$power_stated_criterion_met), " | ", if (is.na(x$coverage_95_interval)) "" else paste0(f4(x$coverage_95_interval), " (", yn(x$coverage_criterion_met), ")"), " | ",
    sec(x$planner_cpu_ms_readable), " / ", sec(x$planner_cpu_ms_minified), " | ", sec(x$planner_clock_ms_readable), " / ", sec(x$planner_clock_ms_minified), " |")) }
writeLines(pm, R("per-design.md"))
# ---------- console report (every number quoted in summary.md comes from the lines below or from the CSV files) ----------
rng <- function(x, f = f4) paste(f(min(x)), "to", f(max(x)))
cat("build", sv$buildFile, sv$buildSha256, "\n")
cat("rows of summary.csv", nrow(S), "; criterion met in", sum(S$criterion_met), "of", nrow(S), "\n")
cat("single comparisons met: type I", sum(PD$type1_criterion_met), "of 22; power target", sum(PD$power_target_criterion_met), "of 22; power stated", sum(PD$power_stated_criterion_met), "of 22; coverage", sum(PD$coverage_criterion_met, na.rm = TRUE), "of", sum(!is.na(PD$coverage_criterion_met)), "\n")
cat("reference tables:", paste(names(table(PD$reference_tables)), table(PD$reference_tables), sep = ": ", collapse = "; "), "; modes:", paste(names(table(PD$plan_mode)), table(PD$plan_mode), sep = ": ", collapse = "; "), "\n")
cat("n:", min(PD$n), "to", max(PD$n), "; n / n_LS:", rng(PD$n / PD$n_large_sample, f3), "; n below ceil(n_LS) in", sum(PD$n < ceiling(PD$n_large_sample)), "; looks:", paste(names(table(PD$looks)), table(PD$looks), sep = ":", collapse = " "), "; critical value", rng(PD$critical_value, f3), "; index", min(PD$critical_index), "to", max(PD$critical_index), "\n")
for (tp in c(0.8, 0.9)) { x <- PD[PD$target_power == tp, ]; cat(sprintf("target %.2f (%d designs): simulated power %s; minus target %s; SCOPE states %s\n", tp, nrow(x), rng(x$sim_power), rng(x$power_minus_target), rng(x$scope_power))) }
cat("simulated minus stated power:", rng(PD$power_minus_stated), "; largest |difference|", f4(max(abs(PD$power_minus_stated))), "(", PD$design_id[which.max(abs(PD$power_minus_stated))], "); as a multiple of the combined SE: largest", f3(max(abs(PD$power_minus_stated) / (PD$stated_power_tolerance / 3))), "\n")
cat("type I error simulated:", rng(PD$sim_type1), "; largest", PD$design_id[which.max(PD$sim_type1)], "; SCOPE states", rng(PD$scope_type1), "; simulated minus stated", rng(PD$type1_minus_stated), "; in SE units largest", f3(max(abs(PD$type1_minus_stated) / sqrt(PD$sim_type1_mcse^2 + PD$scope_type1_mcse^2))), "\n")
cat("MCSE: type I", rng(PD$sim_type1_mcse, function(x) formatC(x, format = "f", digits = 5)), "; power", rng(PD$sim_power_mcse, function(x) formatC(x, format = "f", digits = 5)), "\n")
cv <- S[S$quantity == "coverage", ]; cat("coverage (CAP rows):", paste(sprintf("%s %.4f (MCSE %.4f, limit %.4f, %s)", cv$design_id, cv$simulated, cv$mcse, 0.95 - 3 * cv$mcse - 0.010, ifelse(cv$criterion_met, "met", "missed")), collapse = "; "), "\n")
cat("coverage of the textbook interval over all 44 main cells:", rng(cells$coverage_B[cells$sampling == "multinomial"]), "; CAP alternative cells median half-width", rng(cells$median_halfwidth[cells$sampling == "multinomial" & cells$design_id %in% cv$design_id & cells$kappa_true > 0.69], f3), "\n")
m <- SE[SE$sampling == "multinomial", ]; t1 <- m[m$quantity == "type1", ]; pw <- m[m$quantity == "power", ]
cat("textbook B: type I", rng(t1$textbook_test_B), "(", f3(min(t1$textbook_test_B) / A1), "to", f3(max(t1$textbook_test_B) / A1), "times 0.025 ); power minus A:", rng(pw$textbook_test_B - pw$planned_analysis_A), "\n")
cat("nominal z: type I", rng(t1$nominal_z_in_place_of_c), "; power below A by", rng(pw$planned_analysis_A - pw$nominal_z_in_place_of_c), "\n")
cat("printed critical value (three decimals): largest |difference from A| power", f4(max(abs(pw$printed_rounded_values - pw$planned_analysis_A))), "; type I", formatC(max(abs(t1$printed_rounded_values - t1$planned_analysis_A)), format = "f", digits = 5), "; type I range", rng(t1$printed_rounded_values), "\n")
e <- SE[SE$sampling != "multinomial", ]; if (nrow(e)) { cat("enriched:\n"); print(e[, c("design_id", "quantity", "nominal_or_target", "planned_analysis_A", "mcse_A", "nominal_z_in_place_of_c", "textbook_test_B", "criterion_met_A")], row.names = FALSE)
  ep <- e[e$quantity == "power", ]; et <- e[e$quantity == "type1", ]; cat("enriched: type I", rng(et$planned_analysis_A), "; power minus target", rng(ep$planned_analysis_A - ep$nominal_or_target), "\n") }
cat("exploratory, critical value: slope of type I error", rng(EX$type1_slope_per_unit_c, f3), "; slope of power", rng(EX$power_slope_per_unit_c, f3), "\n")
cat("  SD of a plain 97.5% point: 10,000 null studies", rng(EX$sd_plain_point_10000), "; 100,000", rng(EX$sd_plain_point_100000), "\n")
cat("  power change per SD: 10,000", rng(EX$power_change_per_sd_10000), "; 100,000", rng(EX$power_change_per_sd_100000), "; type I change per SD:", f4(EX$type1_change_per_sd_10000[1]), "and", formatC(EX$type1_change_per_sd_100000[1], format = "f", digits = 5), "\n")
cat("  SCOPE c minus this study's plain 97.5% point", rng(EX$scope_c_minus_plain_point), "(mean", f4(mean(EX$scope_c_minus_plain_point)), "); minus this study's order statistic of the same index", rng(EX$scope_c_minus_same_index), "(mean", f4(mean(EX$scope_c_minus_same_index)), ", SD", f4(sd(EX$scope_c_minus_same_index)), ")\n")
cat("  allowance (same-index order statistic minus plain point)", rng(EX$allowance_same_index_minus_plain), "; power given up by it", rng(EX$power_given_up_by_allowance), "(mean", f4(mean(EX$power_given_up_by_allowance)), ")\n")
cat("planner clock (ms): readable build", min(PD$planner_clock_ms_readable), "to", max(PD$planner_clock_ms_readable), "(load average", round(min(PD$load_average_readable)), "to", round(max(PD$load_average_readable)), ")")
if (!is.null(svm)) cat("; minified build", min(PD$planner_clock_ms_minified), "to", max(PD$planner_clock_ms_minified), "(load average", round(min(PD$load_average_minified)), "to", round(max(PD$load_average_minified)), ")")
cat("\n")
if (!is.null(cpu)) cat("planner processor time (ms): readable", rng(PD$planner_cpu_ms_readable, function(x) formatC(x, format = "f", digits = 0)), "; minified", rng(PD$planner_cpu_ms_minified, function(x) formatC(x, format = "f", digits = 0)), "\n")
print(PD[, c("design_id", "n", "critical_value", "sim_power", "sim_power_lo95", "sim_power_hi95", "sim_type1", "sim_type1_mcse", "scope_power", "scope_type1", "all_criteria_met", "planner_clock_ms_readable")], row.names = FALSE, digits = 4)
