# Validation study (b), exploratory analysis (protocol section 8; not part of the acceptance criterion and it changes no cell).
# For the eight exact-plan cells with random readers and target 0.80 it re-simulates studies under the alternative and under the null and reports
#   (1) the SD of the estimated AUC difference against the SD the calibrated OR components imply, and the mean of the estimated F
#       denominator against its model value (is the mapping to SCOPE's inputs right?);
#   (2) the correlation between the estimated difference and the estimated error term of the F statistic (the power calculation, exact
#       and approximate alike, takes the numerator and the denominator as independent);
#   (2b) the skewness of the estimated difference (the calculation takes it as normal);
#   (3) the rejection rate of the same test when the denominator of each study is replaced by the denominator of an independent study
#       (a fixed random permutation of the denominators and their degrees of freedom across studies), which restores the independence
#       the calculation assumes.
# Run from the repository root: OPENBLAS_NUM_THREADS=1 Rscript validation/studies/b-reader-study-simulation/scripts/b_diagnostic.R
suppressMessages(library(parallel))
here <- "validation/studies/b-reader-study-simulation"; source(file.path(here, "scripts/b_lib.R"))
RNGkind("L'Ecuyer-CMRG"); CORES <- 2; NSIM <- as.integer(Sys.getenv("B_NSIM", "20000")); NCHUNK <- 40
cells <- read.csv(file.path(here, "results/design-cells.csv"), stringsAsFactors = FALSE); cal <- read.csv(file.path(here, "results/calibration-components.csv"), stringsAsFactors = FALSE)
streams <- function(seed, k) { set.seed(seed); s <- .Random.seed; out <- vector("list", k); for (i in 1:k) { out[[i]] <- s; s <- nextRNGStream(s) }; out }
ids <- cells$design_id[cells$inference == "random" & grepl("-p80$", cells$design_id)]; stopifnot(length(ids) == 8)
outF <- file.path(here, "results/diagnostic-numerator-denominator.csv"); done <- if (file.exists(outF)) read.csv(outF, stringsAsFactors = FALSE) else NULL
for (id in ids) for (hyp in c("alternative", "null")) { k <- cells[cells$design_id == id, ]; S <- structures[[k$structure]]
  if (!is.null(done) && any(done$design_id == id & done$hypothesis == hyp)) next
  x <- cal[cal$structure == k$structure & cal$inference == "random" & cal$hypothesis == hyp, ]; delta <- c(x$delta1, x$delta2); seed <- 2026112299 + nchar(id) + 7 * k$J + 1000 * (hyp == "null") + 31 * (k$structure == "B"); ss <- streams(seed, NCHUNK)
  res <- do.call(rbind, mclapply(1:NCHUNK, function(ch) { assign(".Random.seed", ss[[ch]], envir = .GlobalEnv)
    t(sapply(1:(NSIM / NCHUNK), function(b) { g <- gen_study(S, k$J, k$N, delta); a <- or_analysis(g, cov_unbiased(g)); c(dbar = a[["dbar"]], den = a[["MSTR"]] + k$J * max(a[["cov2"]] - a[["cov3"]], 0), df2 = a[["df2"]], F = a[["F"]]) })) }, mc.cores = CORES, mc.set.seed = FALSE))
  stopifnot(nrow(res) == NSIM)
  q <- x$c_pilot / k$N; D <- x$sigma2_TR + q * (x$sigma2_eps - x$cov1 + (k$J - 1) * max(x$cov2 - x$cov3, 0)); sd_model <- sqrt(2 * D / k$J)
  rej <- mean(res[, "F"] > qf(0.95, 1, res[, "df2"])); set.seed(99); perm <- sample(nrow(res)); Fp <- k$J * res[, "dbar"]^2 / (2 * res[perm, "den"]); rejp <- mean(Fp > qf(0.95, 1, res[perm, "df2"]))
  row <- data.frame(design_id = id, hypothesis = hyp, structure = k$structure, J = k$J, N = k$N, n_sim = NSIM, seed = seed, sd_difference_simulated = sd(res[, "dbar"]), sd_difference_from_components = sd_model, ratio_sd = sd(res[, "dbar"]) / sd_model,
    mean_denominator = mean(res[, "den"]), denominator_from_components = D, ratio_denominator = mean(res[, "den"]) / D, correlation_difference_denominator = cor(res[, "dbar"], res[, "den"]), correlation_abs_difference_denominator = cor(abs(res[, "dbar"]), res[, "den"]),
    skewness_difference = mean((res[, "dbar"] - mean(res[, "dbar"]))^3) / sd(res[, "dbar"])^3,
    reject_unbiased = rej, reject_with_independent_denominator = rejp, scope_hillis = if (hyp == "alternative") k$scope_power_hillis else NA, scope_exact = if (hyp == "alternative") k$scope_power_exact else k$scope_type1)
  write.table(row, outF, sep = ",", row.names = FALSE, col.names = !file.exists(outF), append = file.exists(outF), qmethod = "double")
  cat(sprintf("%-14s %-11s N %3d  sd ratio %.4f  denominator ratio %.4f  correlation %+.3f  skewness %+.3f  reject %.4f  with independent denominator %.4f  SCOPE exact %.4f\n", id, hyp, k$N, row$ratio_sd, row$ratio_denominator, row$correlation_difference_denominator, row$skewness_difference, rej, rejp, row$scope_exact)) }
