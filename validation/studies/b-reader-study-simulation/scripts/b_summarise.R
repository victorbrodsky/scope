# Validation study (b), step 4: results/summary.csv (the common schema of the validation studies), results/results-wide.csv,
# results/exact-vs-hillis.csv (aim 2), results/scope-page-plans.csv (the plans read from the page on both builds) and results/tables.md.
# Run from the repository root: Rscript validation/studies/b-reader-study-simulation/scripts/b_summarise.R
suppressMessages(library(jsonlite))
here <- "validation/studies/b-reader-study-simulation"
cells <- read.csv(file.path(here, "results/design-cells.csv"), stringsAsFactors = FALSE); sim <- read.csv(file.path(here, "results/simulation-cells.csv"), stringsAsFactors = FALSE)
stopifnot(all(sim$n_sim == as.integer(Sys.getenv("B_NSIM", "20000"))), nrow(sim) == 2 * nrow(cells))
slab <- c(A = "structure A (low reader variance, high case correlation; AUC 0.85 to 0.91)", B = "structure B (high reader variance, low case correlation; AUC 0.80 to 0.88)")
nn <- function(v) if (is.null(v)) NA else v

# ---- the plans read from the page, both builds
rd <- function(b) fromJSON(file.path(here, sprintf("results/scope-page-plans-%s.json", b)), simplifyVector = FALSE)
pg <- list(min = rd("min"), src = rd("src"))
sha <- read.table(file.path(here, "results/build-sha256.txt"), col.names = c("sha256", "file"), stringsAsFactors = FALSE)   # both readings are of the frozen builds
stopifnot(identical(pg$min$sha256, sha$sha256[sha$file == "index.html"]), identical(pg$src$sha256, sha$sha256[sha$file == "pathology-ai-sample-size-calculator.html"]))
page_row <- function(o, z) { a <- z$assistive; ck <- if (!is.null(a$exactCheck)) a$exactCheck else a$hillisCheck
  data.frame(plan_id = z$id, build = o$build, scope_version = o$opened$version, inference = z$plan$inference, J = z$plan$J, target_power = z$plan$target, power_method_selected = nn(z$radios$readerPowerMethod), inputs_confirmed = z$inputs_confirmed, status = nn(z$status), total_displayed = z$total_displayed,
    N_cases = nn(a$N_cases), N_cases_before_whole_cases_per_class = nn(a$N_cases_raw), N_pos = nn(a$N_pos), N_neg = nn(a$N_neg), achieved_power = nn(a$achievedPower), alpha_two_sided = nn(a$alphaTwoSided), minimum_cases_per_class = nn(a$mrmc_floor_per_unit), minimum_binds = nn(a$mrmc_floor_binds),
    page_check = if (!is.null(a$exactCheck)) "exactCheck" else if (!is.null(a$hillisCheck)) "hillisCheck" else NA, N_hillis = nn(ck$N_hillis), power_exact_at_hillis_count = nn(ck$powerExactAtHillisN), power_hillis_at_hillis_count = nn(ck$powerHillisAtHillisN),
    power_exact_at_N = if (!is.null(a$exactCheck)) nn(ck$powerExactAtN) else nn(ck$powerIntegratedAtN), power_hillis_at_N = nn(ck$powerHillisAtN), false_positive_rate_at_N = nn(ck$sizeAtN), power_exact_one_case_below = nn(ck$powerExactBelow), stringsAsFactors = FALSE) }
PG <- do.call(rbind, lapply(pg, function(o) do.call(rbind, lapply(o$plans, function(z) page_row(o, z))))); rownames(PG) <- NULL
write.csv(PG, file.path(here, "results/scope-page-plans.csv"), row.names = FALSE)
pmin <- PG[PG$build == "index.html", ]; psrc <- PG[PG$build != "index.html", ]; nc <- c("N_cases", "achieved_power", "power_exact_at_N", "power_hillis_at_N", "false_positive_rate_at_N", "N_hillis", "power_exact_at_hillis_count")
stopifnot(identical(pmin$plan_id, psrc$plan_id), identical(pmin$total_displayed, psrc$total_displayed), identical(pmin$status, psrc$status), all(PG$inputs_confirmed), all(PG$scope_version == "93.360"))
page_parity <- max(abs(as.matrix(pmin[, nc]) - as.matrix(psrc[, nc])), na.rm = TRUE)
mth <- sapply(pg$min$plans, function(z) z$methods); mths <- sapply(pg$src$plans, function(z) z$methods)
cat(sprintf("page-level plans: %d per build; identical displayed totals on both builds; largest numerical difference %.3g; methods paragraphs identical on both builds: %s\n", nrow(pmin), page_parity, identical(mth, mths)))
# stored results (protocol section 5): the calibration run reproduces the stored components byte for byte (SHA-256 of the protocol), and the
# cells simulated again into results/reproducibility-check.csv equal the stored results in every column but the run time
cal_sha <- unname(tools::sha256sum(file.path(here, c("results/calibration-components.csv", "results/fixed-readers.rds"))))
cal_ok <- identical(cal_sha, c("c4d757c57bf560f7ece7f466e34142c1abccf24664623516f5ab13a716daab9f", "7ae2c744f8a855f4da9c725c49285fdae9785c83df358fe25507f0d3422cffdf"))
rp <- read.csv(file.path(here, "results/reproducibility-check.csv"), stringsAsFactors = FALSE); simr <- read.csv(file.path(here, "results/simulation-runs.csv"), stringsAsFactors = FALSE)
cmpc <- setdiff(names(rp), "seconds")
rpc <- do.call(rbind, lapply(seq_len(nrow(rp)), function(i) { r <- rp[i, ]; s0 <- sim[sim$design_id == r$design_id & sim$hypothesis == r$hypothesis, ]; stopifnot(nrow(s0) == 1)
  data.frame(design_id = r$design_id, hypothesis = r$hypothesis, N = r$N, seed = r$seed, stored_reject_jackknife = s0$reject_jackknife, again_reject_jackknife = r$reject_jackknife, stored_reject_unbiased = s0$reject_unbiased, again_reject_unbiased = r$reject_unbiased,
    identical_in_every_column = isTRUE(all.equal(s0[, cmpc], r[, cmpc], tolerance = 0, check.attributes = FALSE)), stringsAsFactors = FALSE) }))
write.csv(rpc, file.path(here, "results/reproducibility-check-comparison.csv"), row.names = FALSE)
stopifnot(cal_ok, all(rpc$identical_in_every_column), nrow(simr) == nrow(sim), all(paste(simr$design_id, simr$hypothesis, simr$N, simr$seed) %in% paste(sim$design_id, sim$hypothesis, sim$N, sim$seed)))
cat(sprintf("stored results: calibration reproduced byte for byte: %s; %d cell-hypotheses simulated again, identical in every column: %d; kept in this run: %d, simulated in this run: %d\n", cal_ok, nrow(rpc), sum(rpc$identical_in_every_column), sum(grepl("^kept", simr$result)), sum(grepl("^simulated", simr$result))))
writeLines(c(sprintf("page_plans_per_build,%d", nrow(pmin)), sprintf("page_parity_max_abs_diff,%.3g", page_parity), sprintf("methods_paragraphs_identical_on_both_builds,%s", identical(mth, mths)),
  sprintf("function_level_parity_max_abs_diff,%.3g", cells$build_parity_max_abs_diff[1]),
  sprintf("planning_interval_sentences_complete,%d", sum(sapply(c(pg$min$plans, pg$src$plans), function(z) isTRUE(z$planning_interval_sentence_complete)))),
  sprintf("calibration_reproduced_byte_for_byte,%s", cal_ok), sprintf("cells_simulated_again,%d", length(unique(rpc$design_id))), sprintf("cell_hypotheses_simulated_again,%d", nrow(rpc)), sprintf("cell_hypotheses_identical,%d", sum(rpc$identical_in_every_column)),
  sprintf("cell_hypotheses_kept,%d", sum(grepl("^kept", simr$result))), sprintf("cell_hypotheses_simulated_in_this_run,%d", sum(grepl("^simulated", simr$result)))), file.path(here, "results/build-parity.csv"))

# ---- criterion per value
rows <- list(); wide <- list()
for (i in seq_len(nrow(cells))) { k <- cells[i, ]; a <- sim[sim$design_id == k$design_id & sim$hypothesis == "alternative", ]; n <- sim[sim$design_id == k$design_id & sim$hypothesis == "null", ]; stopifnot(nrow(a) == 1, nrow(n) == 1, a$N == k$N, n$N == k$N)
  rnd <- k$inference == "random"; fam <- if (rnd) "reader study (random readers)" else "reader study (fixed readers)"
  for (est in c("jackknife", "unbiased")) for (q in c("power", "type1")) { s <- if (q == "power") a else n; p <- s[[paste0("reject_", est)]]; mc <- sqrt(p * (1 - p) / s$n_sim)
    sv <- if (q == "power") k$scope_power else k$scope_type1; ok <- abs(p - sv) <= 3 * mc + 0.010
    note <- if (rnd) { if (q == "power") sprintf("count set by %s (target %.2f); SCOPE value = exact power of the planned analysis; Hillis approximation %.4f; difference from exact %+.1f MCSE, from the approximation %+.1f MCSE%s", k$sizing, k$target_rule, k$scope_power_hillis, (p - sv) / mc, (p - k$scope_power_hillis) / mc, if (k$capped_at_600) "; case count capped at 600" else "")
        else sprintf("SCOPE value = exact false-positive rate of the planned analysis; nominal 0.05; difference from exact %+.1f MCSE, from nominal %+.1f MCSE", (p - sv) / mc, (p - 0.05) / mc)
      } else { if (q == "power") sprintf("SCOPE value = chi-square(1) power, fixed readers; difference %+.1f MCSE", (p - sv) / mc) else sprintf("SCOPE value = nominal 0.05; difference %+.1f MCSE", (p - sv) / mc) }
    rows[[length(rows) + 1]] <- data.frame(study = "b", family = fam, design_id = paste0(k$design_id, "/", est),
      description = sprintf("Roe-Metz %s; fully crossed; %d %s readers; %d cases (%s); OR analysis, %s covariance; true AUC difference %.2f", slab[[k$structure]], k$J, k$inference, k$N, k$sizing, est, if (q == "power") k$d_true else 0),
      quantity = q, scope_value = round(sv, 5), simulated = round(p, 5), mcse = round(mc, 5), n_sim = s$n_sim, criterion_met = ok, note = note, stringsAsFactors = FALSE) }
  wide[[i]] <- data.frame(k[, c("design_id", "model", "structure", "inference", "J", "target_rule", "sizing", "N", "capped_at_600", "page_planned_count", "page_minimum_binds", "N_smallest_even_reaching_target", "N_exact_plan", "N_hillis_plan", "d_true", "scope_power", "scope_power_method", "scope_power_hillis", "scope_power_exact", "scope_type1", "page_solved_count", "page_exact_power_at_solved_count", "page_hillis_at_solved_count", "page_false_positive_rate_at_solved_count", "page_power_at_planned_count", "sens_power_exact", "sens_power_hillis", "sens_type1_exact")],
    sim_power_jackknife = a$reject_jackknife, sim_power_unbiased = a$reject_unbiased, mcse_power_jackknife = sqrt(a$reject_jackknife * (1 - a$reject_jackknife) / a$n_sim), mcse_power_unbiased = sqrt(a$reject_unbiased * (1 - a$reject_unbiased) / a$n_sim),
    sim_type1_jackknife = n$reject_jackknife, sim_type1_unbiased = n$reject_unbiased, mcse_type1_jackknife = sqrt(n$reject_jackknife * (1 - n$reject_jackknife) / n$n_sim), mcse_type1_unbiased = sqrt(n$reject_unbiased * (1 - n$reject_unbiased) / n$n_sim), n_sim = a$n_sim,
    seed_alternative = a$seed, seed_null = n$seed, median_ddf_jackknife = a$median_ddf_jackknife, share_cov2_below_cov3_unbiased = a$share_cov2_below_cov3_unbiased) }
S <- do.call(rbind, rows); W <- do.call(rbind, wide)
# the stored exploratory results (protocol section 8) are of the cells as designed here: same count and the same SCOPE values
D <- read.csv(file.path(here, "results/diagnostic-numerator-denominator.csv"), stringsAsFactors = FALSE)
for (i in seq_len(nrow(D))) { w <- W[W$design_id == D$design_id[i], ]; stopifnot(nrow(w) == 1, D$N[i] == w$N, if (D$hypothesis[i] == "alternative") D$scope_exact[i] == w$scope_power_exact && D$scope_hillis[i] == w$scope_power_hillis else D$scope_exact[i] == w$scope_type1) }
write.csv(S, file.path(here, "results/summary.csv"), row.names = FALSE); write.csv(W, file.path(here, "results/results-wide.csv"), row.names = FALSE)
cat(sprintf("rows %d; criterion met %d; missed %d\n", nrow(S), sum(S$criterion_met), sum(!S$criterion_met)))
print(S[!S$criterion_met, c("design_id", "quantity", "scope_value", "simulated", "mcse")])
dev <- function(x) max(abs(x)); pw <- S[S$quantity == "power", ]; t1 <- S[S$quantity == "type1", ]
cat(sprintf("largest |simulated - SCOPE|: power %.4f (%s), type I %.4f (%s)\n", dev(pw$simulated - pw$scope_value), pw$design_id[which.max(abs(pw$simulated - pw$scope_value))], dev(t1$simulated - t1$scope_value), t1$design_id[which.max(abs(t1$simulated - t1$scope_value))]))

# ---- aim 2: the exact plan against the Hillis approximation, per structure and number of readers (target 0.80)
m1 <- W[W$inference == "random" & W$target_rule == 0.80, ]
X <- do.call(rbind, lapply(split(m1, paste(m1$structure, sprintf("%02d", m1$J))), function(g) { e <- g[grepl("-p80$", g$design_id), ]; h <- g[grepl("-h80$", g$design_id), ]; same <- nrow(h) == 0; if (same) h <- e
  data.frame(structure = e$structure, J = e$J, N_exact_plan = e$N, N_hillis_plan = h$N, capped_at_600 = e$capped_at_600, hillis_cell_simulated_separately = !same, extra_cases_of_exact_plan = e$N - h$N,
    hillis_count_hillis_value = h$scope_power_hillis, hillis_count_exact_power = h$scope_power_exact, hillis_count_sim_jackknife = h$sim_power_jackknife, hillis_count_sim_unbiased = h$sim_power_unbiased, hillis_count_mcse = h$mcse_power_unbiased,
    hillis_count_exact_false_positive_rate = h$scope_type1, hillis_count_sim_type1_jackknife = h$sim_type1_jackknife, hillis_count_sim_type1_unbiased = h$sim_type1_unbiased,
    exact_count_hillis_value = e$scope_power_hillis, exact_count_exact_power = e$scope_power_exact, exact_count_sim_jackknife = e$sim_power_jackknife, exact_count_sim_unbiased = e$sim_power_unbiased, exact_count_mcse = e$mcse_power_unbiased,
    exact_count_exact_false_positive_rate = e$scope_type1, exact_count_sim_type1_jackknife = e$sim_type1_jackknife, exact_count_sim_type1_unbiased = e$sim_type1_unbiased, stringsAsFactors = FALSE) }))
X <- X[order(X$structure, X$J), ]; rownames(X) <- NULL; write.csv(X, file.path(here, "results/exact-vs-hillis.csv"), row.names = FALSE)

# ---- markdown tables (plain; summary.md adds the marks of the criterion)
f3 <- function(x) ifelse(is.na(x), "", formatC(x, format = "f", digits = 3)); f4 <- function(x) ifelse(is.na(x), "", formatC(x, format = "f", digits = 4)); big <- function(x) format(x, big.mark = ",", trim = TRUE)
ord <- function(d) d[order(d$structure, d$J, -d$target_rule, d$sizing != "exact power (the default)"), ]
m1 <- ord(W[W$inference == "random", ]); m2 <- ord(W[W$inference == "fixed", ])
md <- c("| Structure | Readers | Count set by | Cases | Hillis approximation | Exact power of the planned analysis | Simulated power, jackknife | Simulated power, unbiased | Exact false-positive rate | Simulated type I error, jackknife | Simulated type I error, unbiased |", "|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|",
  sprintf("| %s | %d | %s, target %.2f | %s%s | %s | %s | %s | %s | %s | %s | %s |", m1$structure, m1$J, m1$sizing, m1$target_rule, big(m1$N), ifelse(m1$capped_at_600, " (cap)", ""), f3(m1$scope_power_hillis), f3(m1$scope_power_exact),
    f3(m1$sim_power_jackknife), f3(m1$sim_power_unbiased), f4(m1$scope_type1), f4(m1$sim_type1_jackknife), f4(m1$sim_type1_unbiased)), "",
  "| Structure | Readers | Cases | Predicted power (chi-square test) | Simulated power, jackknife | Simulated power, unbiased | Simulated type I error, jackknife | Simulated type I error, unbiased |", "|---|---:|---:|---:|---:|---:|---:|---:|",
  sprintf("| %s | %d | %s | %s | %s | %s | %s | %s |", m2$structure, m2$J, big(m2$N), f3(m2$scope_power), f3(m2$sim_power_jackknife), f3(m2$sim_power_unbiased), f4(m2$sim_type1_jackknife), f4(m2$sim_type1_unbiased)), "",
  "| Structure | Readers | Cases, exact plan | Cases, Hillis approximation | At the Hillis-sized count: approximation | exact power | simulated, jackknife | simulated, unbiased | At the exact-plan count: exact power | simulated, jackknife | simulated, unbiased |", "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
  sprintf("| %s | %d | %s%s | %s%s | %s | %s | %s | %s | %s | %s | %s |", X$structure, X$J, big(X$N_exact_plan), ifelse(X$capped_at_600, " (cap)", ""), big(X$N_hillis_plan), ifelse(X$capped_at_600, " (cap)", ""), f3(X$hillis_count_hillis_value), f3(X$hillis_count_exact_power), f3(X$hillis_count_sim_jackknife), f3(X$hillis_count_sim_unbiased),
    f3(X$exact_count_exact_power), f3(X$exact_count_sim_jackknife), f3(X$exact_count_sim_unbiased)))
writeLines(md, file.path(here, "results/tables.md")); cat(md, sep = "\n")
