#!/usr/bin/env Rscript
# Validation study (c), EXPLORATORY (added after the page readings were seen, before the main simulation results; no criterion).
# Question: the page prints, beside the simulated count, the power of the planned test at the large-sample count ("The large-sample
# formula gave N cases (simulated power about P)"). That value comes from the search stage of the planning simulation (5,000 alternative
# studies and the largest plain quantile of 20,000 null studies under each reference table). How close is it to the power of the planned
# test at that count?
# Method: at N = the large-sample count rounded up, 100,000 null studies under each reference table that SCOPE names (the planning table,
# the other planning table, the table whose disagreements all lie two or more grades apart) and 100,000 alternative studies under the
# planning table, with the independent R implementation of the planned statistic (the Wald test of ln(1 - kappa_w) with the standard error
# at the study's own table); critical value = the largest over the tables of the order statistic with the index SCOPE uses at its first look
# (the smallest k with P(Binomial(100,000, 0.975) >= k) <= 0.005 / R, R the number of tables); power = the share of alternative statistics
# above it.
# Run from the repository root: Rscript validation/studies/c-weighted-kappa/scripts/large_sample_count_power.R [reps] [cores]
args <- commandArgs(trailingOnly = TRUE)
REPS2 <- if (length(args) >= 1) as.integer(args[1]) else 100000L
CORES2 <- if (length(args) >= 2) as.integer(args[2]) else 2L
DIR <- "validation/studies/c-weighted-kappa"
RES <- file.path(DIR, Sys.getenv("C_RESULTS", "results")); VEPS <- 1e-12
src <- readLines(file.path(DIR, "scripts", "kappa_sim.R")); eval(parse(text = src[(grep("^# ---------- weights, kappa_w", src)):(grep("^# ---------- one cell", src) - 1)]))
suppressPackageStartupMessages({ library(mvtnorm); library(pbivnorm); library(parallel); library(jsonlite) })
SEED0 <- as.integer(Sys.getenv("C_SEED0", "93350000"))
sv <- fromJSON(file.path(RES, "scope-values.json"), simplifyVector = FALSE)
des <- fromJSON(file.path(DIR, "scripts", "designs.json"), simplifyVector = FALSE); ids <- sapply(des$designs, function(x) x$id)
# the planned statistic (analysis A of the protocol) for reps studies of n cases from the table Ptrue (AI x true grade); multinomial sampling
stat_at <- function(d, p, n, Ptrue, seed, reps) {
  set.seed(seed); K <- d$K; W <- wmat(K, d$weights); M <- if (d$eps > 0) grade_matrix(K, d$eps) else NULL
  Pobs <- if (is.null(M)) Ptrue else Ptrue %*% M; Pobs <- pmax(Pobs, 0); Pobs <- Pobs / sum(Pobs)
  Ph <- t(rmultinom(reps, n, as.vector(t(Pobs)))) / n; Pc <- if (is.null(M)) Ph else Ph %*% kronecker(diag(K), solve(M))
  est <- kappa_fce(Pc, W); kh <- est$kappa; ok <- is.finite(kh) & (1 - est$pe > 1e-9)
  vhat <- if (is.null(M)) est$v else { Mi <- solve(M); gg <- kappa_grad(Pc, W); G <- gg$g %*% kronecker(diag(K), t(Mi)); rowSums(Ph * G^2) - rowSums(Ph * G)^2 }
  planned_stat(kh, vhat, ok, n, d$k0)
}
kidx <- function(B, alpha, eta) { k <- ceiling(B * (1 - alpha)); while (pbinom(k - 1, B, 1 - alpha, lower.tail = FALSE) > eta) k <- k + 1; k }   # smallest k with P(Bin(B, 1 - alpha) >= k) <= eta
one <- function(s) { d <- s$design; k <- match(d$id, ids); p <- unlist(s$spec$p); n <- s$res$n0ceil; W <- wmat(d$K, d$weights)
  refs <- unlist(s$res$refTables); K1 <- kidx(REPS2, 0.025, 0.01 / 2 / length(refs))
  cr <- sapply(seq_along(refs), function(r) { Pt <- if (refs[r] == "distant") distant_table(p, d$k0, W) else dgm_table(p, d$k0, W, refs[r])$P
    sort(stat_at(d, p, n, Pt, SEED0 + 1000L * k + 5L + 10L * (r - 1L), REPS2))[K1] })
  crit <- max(cr); pw <- mean(stat_at(d, p, n, dgm_table(p, d$kw, W, d$model)$P, SEED0 + 1000L * k + 6L, REPS2) > crit)
  data.frame(design_id = d$id, target_power = d$power, large_sample_count = s$spec$n0, count_rounded_up = n, scope_count = s$res$n, scope_power_at_large_sample_count = s$res$powerN0, scope_search_studies = s$res$reps$sel,
    r_critical_index = K1, r_critical_value = crit, r_power = pw, r_power_mcse = sqrt(pw * (1 - pw) / REPS2), r_studies = REPS2, scope_minus_r = s$res$powerN0 - pw, r_power_minus_target = pw - d$power, stringsAsFactors = FALSE) }
res <- do.call(rbind, mclapply(sv$designs, one, mc.cores = CORES2, mc.preschedule = FALSE))
if (REPS2 >= 100000L || basename(RES) != "results") write.csv(res, file.path(RES, "large-sample-count-power.csv"), row.names = FALSE)
print(res[, c("design_id", "target_power", "count_rounded_up", "scope_count", "scope_power_at_large_sample_count", "r_power", "r_power_mcse", "scope_minus_r", "r_power_minus_target")], row.names = FALSE, digits = 4)
cat("critical index (one table)", kidx(REPS2, 0.025, 0.005), "of", REPS2, "\n")
cat(sprintf("SCOPE's value minus the R power: %.4f to %.4f; mean %.4f; SD %.4f; root mean square %.4f\n", min(res$scope_minus_r), max(res$scope_minus_r), mean(res$scope_minus_r), sd(res$scope_minus_r), sqrt(mean(res$scope_minus_r^2))))
cat(sprintf("R power at the large-sample count minus target: %.4f to %.4f; below the target in %d of %d designs; above the target in %d\n", min(res$r_power_minus_target), max(res$r_power_minus_target), sum(res$r_power_minus_target < 0), nrow(res), sum(res$r_power_minus_target > 0)))
cat(sprintf("large-sample count rounded up minus SCOPE's count: %d to %d; SCOPE's count is smaller in %d designs, equal in %d, larger in %d\n", min(res$count_rounded_up - res$scope_count), max(res$count_rounded_up - res$scope_count), sum(res$scope_count < res$count_rounded_up), sum(res$scope_count == res$count_rounded_up), sum(res$scope_count > res$count_rounded_up)))
