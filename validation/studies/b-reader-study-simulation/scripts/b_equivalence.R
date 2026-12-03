# Validation study (b): the direct implementation in b_lib.R against MRMCaov::mrmc() on simulated Roe-Metz datasets.
# For each dataset: random readers and cases (RRRC: F, ddf, p) and fixed readers (FRRC: X2, p), with cov = jackknife and cov = unbiased.
# Run from the repository root: OPENBLAS_NUM_THREADS=1 Rscript validation/studies/b-reader-study-simulation/scripts/b_equivalence.R
suppressMessages({ library(MRMCaov); library(parallel) })
here <- "validation/studies/b-reader-study-simulation"; source(file.path(here, "scripts/b_lib.R"))
RNGkind("L'Ecuyer-CMRG")
ND <- as.integer(Sys.getenv("B_EQ_N", "240"))
# one random-number stream per dataset (the k-th stream after seed 20261122), so the datasets do not depend on the number of cores
streams <- function(seed, k) { set.seed(seed); s <- .Random.seed; out <- vector("list", k); for (i in 1:k) { out[[i]] <- s; s <- nextRNGStream(s) }; out }
ss <- streams(20261122, ND)
cfg <- expand.grid(J = c(4, 5, 6), N = c(40, 60, 100), S = c("A", "B"), stringsAsFactors = FALSE)
one <- function(b) {
  assign(".Random.seed", ss[[b]], envir = .GlobalEnv)
  k <- cfg[(b - 1) %% nrow(cfg) + 1, ]; S <- structures[[k$S]]; dl <- c(delta_for_auc(S, 0.80), delta_for_auc(S, 0.87))
  g <- gen_study(S, k$J, k$N, dl, keep_ratings = TRUE)
  d <- do.call(rbind, lapply(1:2, function(i) do.call(rbind, lapply(1:k$J, function(j) data.frame(test = i, reader = j, case = 1:k$N, truth = g$truth, rating = g$X[i, j, ])))))
  d$test <- factor(d$test); d$reader <- factor(d$reader); d$case <- factor(d$case); d$truth <- factor(d$truth, levels = c(0, 1))
  assign("b_eq_data", d, envir = .GlobalEnv)   # MRMCaov evaluates its data argument by name in the global environment
  out <- list()
  for (cv in c("jackknife", "unbiased")) {
    V <- if (cv == "jackknife") cov_jackknife(g) else cov_unbiased(g); a <- or_analysis(g, V)
    if (cv == "jackknife") {
      fr <- suppressMessages(mrmc(empirical_auc(truth, rating), test, reader, case, data = b_eq_data, cov = jackknife))
      ff <- suppressMessages(mrmc(empirical_auc(truth, rating), test, fixed(reader), case, data = b_eq_data, cov = jackknife))
    } else {
      fr <- suppressMessages(mrmc(empirical_auc(truth, rating), test, reader, case, data = b_eq_data, cov = unbiased))
      ff <- suppressMessages(mrmc(empirical_auc(truth, rating), test, fixed(reader), case, data = b_eq_data, cov = unbiased))
    }
    sr <- summary(fr)$test_equality; sf <- summary(ff)$test_equality
    out[[cv]] <- data.frame(dataset = b, structure = k$S, J = k$J, N = k$N, cov = cv,
      F_direct = a[["F"]], F_mrmcaov = sr$F, df2_direct = a[["df2"]], df2_mrmcaov = sr$df2, p_rrrc_direct = a[["p_rrrc"]], p_rrrc_mrmcaov = sr$`p-value`,
      X2_direct = a[["X2"]], X2_mrmcaov = sf$X2, p_frrc_direct = a[["p_frrc"]], p_frrc_mrmcaov = sf$`p-value`,
      maxabs_cov = max(abs(V - unclass(fr$cov))))   # MRMCaov orders the matrix test.reader, as b_lib.R does
  }
  do.call(rbind, out)
}
dsF <- file.path(here, "results/equivalence-with-mrmcaov-datasets.csv")
# B_EQ_REUSE=1 recomputes the summary from the saved per-dataset values without running MRMCaov again
res <- if (Sys.getenv("B_EQ_REUSE") == "1" && file.exists(dsF)) read.csv(dsF, stringsAsFactors = FALSE) else do.call(rbind, mclapply(1:ND, one, mc.cores = 2, mc.set.seed = FALSE))
# A relative difference is defined where the statistic is not zero. With few cases the reader-averaged AUC difference of a study can be
# exactly zero (the empirical AUC moves in steps of 1/(m n)); the direct implementation then returns F = X2 = 0 and MRMCaov a value of the
# order of 1e-30. Such datasets are counted, and the largest absolute difference over all datasets is reported beside the relative one.
rel <- function(a, b) { k <- abs(b) > 1e-12; max(abs(a[k] - b[k]) / abs(b[k])) }
sm <- do.call(rbind, lapply(split(res, res$cov), function(x) data.frame(cov = x$cov[1], datasets = nrow(x),
  max_rel_diff_F = rel(x$F_direct, x$F_mrmcaov), max_abs_diff_F = max(abs(x$F_direct - x$F_mrmcaov)), max_rel_diff_ddf = rel(x$df2_direct, x$df2_mrmcaov), max_abs_diff_p_rrrc = max(abs(x$p_rrrc_direct - x$p_rrrc_mrmcaov)),
  max_rel_diff_X2 = rel(x$X2_direct, x$X2_mrmcaov), max_abs_diff_X2 = max(abs(x$X2_direct - x$X2_mrmcaov)), max_abs_diff_p_frrc = max(abs(x$p_frrc_direct - x$p_frrc_mrmcaov)), max_abs_diff_cov_entry = max(x$maxabs_cov),
  datasets_with_zero_difference = sum(x$F_direct == 0), largest_F_of_mrmcaov_there = if (any(x$F_direct == 0)) max(x$F_mrmcaov[x$F_direct == 0]) else NA,
  decisions_differing_at_0.05 = sum((x$p_rrrc_direct < 0.05) != (x$p_rrrc_mrmcaov < 0.05)) + sum((x$p_frrc_direct < 0.05) != (x$p_frrc_mrmcaov < 0.05)))))
print(sm, digits = 4)
if (Sys.getenv("B_EQ_REUSE") != "1") { out <- res; for (v in names(out)) if (is.double(out[[v]])) out[[v]] <- sprintf("%.17g", out[[v]]); write.csv(out, dsF, row.names = FALSE, quote = FALSE) }   # 17 significant digits: the file reproduces the summary exactly
write.csv(sm, file.path(here, "results/equivalence-with-mrmcaov.csv"), row.names = FALSE)
