# Validation study (b), step 1: the calibration run. Obuchowski-Rockette components of the Roe-Metz generator at the empirical AUC,
# at the pilot case count c* = 200 (protocol section 2). Writes results/calibration-components.csv and results/fixed-readers.rds.
# The result does not depend on the number of cores (one random-number stream per chunk).
# Run from the repository root: OPENBLAS_NUM_THREADS=1 Rscript validation/studies/b-reader-study-simulation/scripts/b_calibrate.R
suppressMessages({ library(MRMCaov); library(parallel) })
here <- "validation/studies/b-reader-study-simulation"; source(file.path(here, "scripts/b_lib.R"))
RNGkind("L'Ecuyer-CMRG"); MASTER <- 20261122; CORES <- 2; CS <- 200
design <- list(A = list(auc1 = 0.85, d = 0.06), B = list(auc1 = 0.80, d = 0.08)); JS <- c(4, 5, 6, 10)
streams <- function(seed, k) { set.seed(seed); s <- .Random.seed; out <- vector("list", k); for (i in 1:k) { out[[i]] <- s; s <- nextRNGStream(s) }; out }
chunked <- function(seed, nchunk, fun) { ss <- streams(seed, nchunk); do.call(rbind, mclapply(1:nchunk, function(k) { assign(".Random.seed", ss[[k]], envir = .GlobalEnv); fun(k) }, mc.cores = CORES, mc.set.seed = FALSE)) }
cal_stats <- function(S, J, delta, rd, nper) t(sapply(1:nper, function(b) { g <- gen_study(S, J, CS, delta, rd = rd); a <- or_analysis(g, cov_unbiased(g)); a[c("dbar", "var", "cov1", "cov2", "cov3", "MSTR")] }))
rows <- list(); fixedR <- list(); seed <- MASTER * 10
for (sn in names(structures)) { S <- structures[[sn]]; D <- design[[sn]]; d1 <- delta_for_auc(S, D$auc1)
  for (hyp in c("alternative", "null")) { d2 <- if (hyp == "alternative") delta_for_auc(S, D$auc1 + D$d) else d1; delta <- c(d1, d2)
    # --- random readers: reader-by-test variance from the true reader AUCs of 2,000,000 readers; error components from 10,000 studies of 10 readers
    seed <- seed + 1; set.seed(seed); NR <- 2e6
    R1 <- rnorm(NR, 0, sqrt(S$var_R)); R0 <- rnorm(NR, 0, sqrt(S$var_R)); sT <- sqrt(S$var_TR)
    th1 <- pnorm((delta[1] + R1 - R0 + rnorm(NR, 0, sT) - rnorm(NR, 0, sT)) / sqrt(2)); th2 <- pnorm((delta[2] + R1 - R0 + rnorm(NR, 0, sT) - rnorm(NR, 0, sT)) / sqrt(2))
    s2R <- cov(th1, th2); s2TR <- (var(th1) + var(th2)) / 2 - s2R
    seed <- seed + 1; K <- 10000; st <- chunked(seed, 40, function(k) cal_stats(S, 10, delta, NULL, K / 40)); mm <- colMeans(st); se <- apply(st, 2, sd) / sqrt(nrow(st))
    an <- RMH_to_OR(n0 = CS / 2, n1 = CS / 2, b = 1, delta1 = delta[1], delta2 = delta[2], var_R = S$var_R, var_TR = S$var_TR, var_C = S$var_C, var_TC = S$var_TC, var_RC = S$var_RC, var_error = S$var_error)
    rows[[length(rows) + 1]] <- data.frame(structure = sn, inference = "random", J = NA, hypothesis = hyp, c_pilot = CS, delta1 = delta[1], delta2 = delta[2],
      d_true = pop_auc(S, delta[2]) - pop_auc(S, delta[1]), d_calibration_mean = mm[["dbar"]], d_calibration_se = se[["dbar"]],
      sigma2_TR = s2TR, sigma2_R = s2R, sigma2_TR_from_mean_squares = mm[["MSTR"]] - (mm[["var"]] - mm[["cov1"]] - mm[["cov2"]] + mm[["cov3"]]), sigma2_TR_from_mean_squares_se = se[["MSTR"]],
      sigma2_eps = mm[["var"]], cov1 = mm[["cov1"]], cov2 = mm[["cov2"]], cov3 = mm[["cov3"]], se_sigma2_eps = se[["var"]], se_cov1 = se[["cov1"]], se_cov2 = se[["cov2"]], se_cov3 = se[["cov3"]],
      calibration_studies = K, calibration_readers = 10,
      analytic_sigma2_TR = an$var_TR, analytic_sigma2_R = an$var_R, analytic_sigma2_eps = an$var_error, analytic_cov1 = an$cov1, analytic_cov2 = an$cov2, analytic_cov3 = an$cov3)
    cat(sprintf("%s random %s: d %.5f (cal %.5f) s2TR %.3e (MS %.3e, analytic %.3e) s2e %.4e (an %.4e) cov %.4e %.4e %.4e (an %.4e %.4e %.4e)\n", sn, hyp, pop_auc(S, delta[2]) - pop_auc(S, delta[1]), mm[["dbar"]], s2TR,
      mm[["MSTR"]] - (mm[["var"]] - mm[["cov1"]] - mm[["cov2"]] + mm[["cov3"]]), an$var_TR, mm[["var"]], an$var_error, mm[["cov1"]], mm[["cov2"]], mm[["cov3"]], an$cov1, an$cov2, an$cov3))
  }
  # --- fixed readers: one set per structure and J (seeded), delta2 solved so the reader-averaged true difference is exactly d (alternative) or 0 (null)
  for (J in JS) { seed <- seed + 1; set.seed(seed); rd <- draw_readers(S, J)
    for (hyp in c("alternative", "null")) { target <- if (hyp == "alternative") D$d else 0
      f <- function(d2) { th <- reader_auc(rd, c(d1, d2)); mean(th[2, ] - th[1, ]) - target }; d2 <- uniroot(f, c(d1 - 2, d1 + 3), tol = 1e-13)$root; delta <- c(d1, d2); th <- reader_auc(rd, delta)
      seed <- seed + 1; K <- 5000; st <- chunked(seed, 40, function(k) cal_stats(S, J, delta, rd, K / 40)); mm <- colMeans(st); se <- apply(st, 2, sd) / sqrt(nrow(st))
      fixedR[[paste(sn, J, hyp)]] <- list(rd = rd, delta = delta, theta = th)
      rows[[length(rows) + 1]] <- data.frame(structure = sn, inference = "fixed", J = J, hypothesis = hyp, c_pilot = CS, delta1 = delta[1], delta2 = delta[2],
        d_true = mean(th[2, ] - th[1, ]), d_calibration_mean = mm[["dbar"]], d_calibration_se = se[["dbar"]], sigma2_TR = NA, sigma2_R = NA, sigma2_TR_from_mean_squares = NA, sigma2_TR_from_mean_squares_se = NA,
        sigma2_eps = mm[["var"]], cov1 = mm[["cov1"]], cov2 = mm[["cov2"]], cov3 = mm[["cov3"]], se_sigma2_eps = se[["var"]], se_cov1 = se[["cov1"]], se_cov2 = se[["cov2"]], se_cov3 = se[["cov3"]],
        calibration_studies = K, calibration_readers = J, analytic_sigma2_TR = NA, analytic_sigma2_R = NA, analytic_sigma2_eps = NA, analytic_cov1 = NA, analytic_cov2 = NA, analytic_cov3 = NA)
      cat(sprintf("%s fixed J%d %s: d %.5f (cal %.5f) s2e %.4e cov %.4e %.4e %.4e | reader AUC range %.3f-%.3f / %.3f-%.3f\n", sn, J, hyp, mean(th[2, ] - th[1, ]), mm[["dbar"]], mm[["var"]], mm[["cov1"]], mm[["cov2"]], mm[["cov3"]], min(th[1, ]), max(th[1, ]), min(th[2, ]), max(th[2, ])))
    } }
}
cal <- do.call(rbind, rows); write.csv(cal, file.path(here, "results/calibration-components.csv"), row.names = FALSE); saveRDS(fixedR, file.path(here, "results/fixed-readers.rds"))
