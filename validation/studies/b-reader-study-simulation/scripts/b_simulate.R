# Validation study (b), step 3: the main simulation. For every cell of results/design-cells.csv and both hypotheses, 20,000 simulated
# Roe-Metz studies (40 chunks of 500, each on its own L'Ecuyer-CMRG stream), each analysed with the jackknife and the unbiased covariance
# estimators: the random-reader OR F test (Hillis ddf) for M1 cells and the fixed-reader chi-square test for M2 cells.
# The seed of a cell is set by its position in results/design-cells.csv; the result does not depend on the number of cores.
# Writes results/simulation-cells.csv (appending cell by cell, so an interrupted run resumes). A stored result is kept only when it has the
# cell's count and seed (the components of the model are fixed by b_calibrate.R); a stored row with another count or seed is removed and the
# cell is simulated (protocol section 5). results/simulation-runs.csv records, for every cell and hypothesis, whether its result was kept
# or simulated in this run.
# B_OUT=<file under results/> writes to another file and B_CELLS=<id,id,...> restricts the run to those cells (the reproducibility check:
# B_OUT=results/reproducibility-check.csv; that run writes no simulation-runs.csv).
# Run from the repository root: OPENBLAS_NUM_THREADS=1 Rscript validation/studies/b-reader-study-simulation/scripts/b_simulate.R
suppressMessages(library(parallel))
here <- "validation/studies/b-reader-study-simulation"; source(file.path(here, "scripts/b_lib.R"))
RNGkind("L'Ecuyer-CMRG"); MASTER <- 20261122; CORES <- 2; NSIM <- as.integer(Sys.getenv("B_NSIM", "20000")); NCHUNK <- 40; ALPHA <- 0.05
cells <- read.csv(file.path(here, "results/design-cells.csv"), stringsAsFactors = FALSE); cal <- read.csv(file.path(here, "results/calibration-components.csv"), stringsAsFactors = FALSE)
fixedR <- readRDS(file.path(here, "results/fixed-readers.rds")); outF <- file.path(here, Sys.getenv("B_OUT", "results/simulation-cells.csv"))
only <- strsplit(Sys.getenv("B_CELLS", ""), ",")[[1]]; main <- Sys.getenv("B_OUT", "") == ""; stopifnot(all(only %in% cells$design_id))
seed_of <- function(ci, hyp) MASTER * 100 + 2 * ci + (hyp == "null")
done <- if (file.exists(outF)) read.csv(outF, stringsAsFactors = FALSE) else NULL
if (!is.null(done) && nrow(done)) {   # a stored row whose count or seed is not that of its cell is removed (the bytes of the other rows are kept)
  ci <- match(done$design_id, cells$design_id); stale <- is.na(ci) | done$N != cells$N[ci] | done$seed != seed_of(ci, done$hypothesis)
  if (any(stale)) { cat("removed stored rows with another count or seed:", paste(done$design_id[stale], done$hypothesis[stale], "N", done$N[stale]), sep = "\n  "); cat("\n")
    ln <- readLines(outF); writeLines(ln[c(TRUE, !stale)], outF); done <- done[!stale, , drop = FALSE] } }
runs <- list()
streams <- function(seed, k) { set.seed(seed); s <- .Random.seed; out <- vector("list", k); for (i in 1:k) { out[[i]] <- s; s <- nextRNGStream(s) }; out }
for (ci in seq_len(nrow(cells))) for (hyp in c("alternative", "null")) { k <- cells[ci, ]; S <- structures[[k$structure]]
  if (length(only) && !(k$design_id %in% only)) next
  if (!is.null(done) && any(done$design_id == k$design_id & done$hypothesis == hyp)) { runs[[length(runs) + 1]] <- data.frame(design_id = k$design_id, hypothesis = hyp, N = k$N, seed = seed_of(ci, hyp), result = "kept: stored result with this count and seed"); next }
  if (k$inference == "random") { x <- cal[cal$structure == k$structure & cal$inference == "random" & cal$hypothesis == hyp, ]; delta <- c(x$delta1, x$delta2); rd <- NULL
  } else { fr <- fixedR[[paste(k$structure, k$J, hyp)]]; delta <- fr$delta; rd <- fr$rd }
  seed <- seed_of(ci, hyp); ss <- streams(seed, NCHUNK); t0 <- proc.time()[3]
  res <- do.call(rbind, mclapply(1:NCHUNK, function(ch) { assign(".Random.seed", ss[[ch]], envir = .GlobalEnv)
    t(sapply(1:(NSIM / NCHUNK), function(b) { g <- gen_study(S, k$J, k$N, delta, rd = rd); a <- or_analysis(g, cov_jackknife(g)); u <- or_analysis(g, cov_unbiased(g))
      pj <- if (k$inference == "random") a[["p_rrrc"]] else a[["p_frrc"]]; pu <- if (k$inference == "random") u[["p_rrrc"]] else u[["p_frrc"]]
      c(rej_jackknife = pj < ALPHA, rej_unbiased = pu < ALPHA, dbar = a[["dbar"]], df2_jackknife = a[["df2"]], df2_unbiased = u[["df2"]], gap_neg_jackknife = a[["cov2"]] < a[["cov3"]], gap_neg_unbiased = u[["cov2"]] < u[["cov3"]]) })) }, mc.cores = CORES, mc.set.seed = FALSE))
  stopifnot(nrow(res) == NSIM, all(is.finite(res[, 1:2])))
  row <- data.frame(design_id = k$design_id, hypothesis = hyp, structure = k$structure, inference = k$inference, J = k$J, N = k$N, n_sim = NSIM, seed = seed,
    reject_jackknife = mean(res[, "rej_jackknife"]), reject_unbiased = mean(res[, "rej_unbiased"]), mean_difference = mean(res[, "dbar"]), sd_difference = sd(res[, "dbar"]),
    median_ddf_jackknife = if (k$inference == "random") median(res[, "df2_jackknife"]) else NA, median_ddf_unbiased = if (k$inference == "random") median(res[, "df2_unbiased"]) else NA,
    share_cov2_below_cov3_jackknife = mean(res[, "gap_neg_jackknife"]), share_cov2_below_cov3_unbiased = mean(res[, "gap_neg_unbiased"]), seconds = round(proc.time()[3] - t0, 1))
  write.table(row, outF, sep = ",", row.names = FALSE, col.names = !file.exists(outF), append = file.exists(outF), qmethod = "double")
  runs[[length(runs) + 1]] <- data.frame(design_id = k$design_id, hypothesis = hyp, N = k$N, seed = seed, result = sprintf("simulated on %s", format(Sys.Date())))
  cat(sprintf("%-16s %-11s N %4d  jackknife %.4f  unbiased %.4f  (%.0f s)\n", k$design_id, hyp, k$N, row$reject_jackknife, row$reject_unbiased, row$seconds))
}
if (main) write.csv(do.call(rbind, runs), file.path(here, "results/simulation-runs.csv"), row.names = FALSE)
writeLines(capture.output(sessionInfo()), file.path(here, "R-session.txt"))
