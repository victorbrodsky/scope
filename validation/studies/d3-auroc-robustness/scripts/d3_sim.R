# Validation study (d3), step 2: the AUROC plans of SCOPE under score shapes other than the planning model (protocol.md).
#   CAP style (designs K1-K6): the coverage of the interval SCOPE plans, [expit(logit A - q_U S), expit(logit A + q_L S)], S = sqrt(V_D) / (A (1 - A)),
#     V_D the DeLong variance of the empirical AUROC, at SCOPE's counts and multipliers; beside it (comparison, no criterion) the earlier plan
#     (before #682): the logit interval with the large-sample Hanley-McNeil standard error at the estimate and z, at the count of its closed form.
#   FDA style (designs F1-F4): the type I error of the planned score-form test, (A - AUROC_0) / SE_0 > z_(1 - alpha), SE_0 the large-sample
#     Hanley-McNeil standard error at the floor with the study's own class counts, at SCOPE's counts, with the true AUROC at the floor.
#   Shapes: binormal and bilogistic scores whose positive-score SD is r times the negative-score SD, r on the grid of the default score-spread
#   range (0.5, 0.59, 0.71, 0.84, 1, 1.41, 2), and the bi-exponential shape of Hanley and McNeil.
#   Criteria fixed in the protocol: coverage at least 0.95 - 3 SE - 0.006; type I error at most 0.025 + 3 SE + 0.003.
# Run from the repository root:  Rscript validation/studies/d3-auroc-robustness/scripts/d3_sim.R
#   D3_OUT the results folder (default <study>/results, which holds scope-values.json); D3_REPS a factor on the numbers of studies (a
#   development run uses 0.1; the registered run 1); D3_CORES the workers (default 4)
suppressMessages(library(parallel))
ST <- "validation/studies/d3-auroc-robustness"
OUT <- Sys.getenv("D3_OUT", file.path(ST, "results")); FACT <- as.numeric(Sys.getenv("D3_REPS", "1")); CORES <- as.integer(Sys.getenv("D3_CORES", "4"))
NSIM <- max(1000L, as.integer(round(20000 * FACT)))
SV <- jsonlite::fromJSON(file.path(OUT, "scope-values.json"), simplifyVector = FALSE)
stopifnot(all(vapply(SV$designs, function(d) isTRUE(d$parity) && identical(d$scope$version, "93.370"), logical(1))))
logit <- function(p) log(p / (1 - p)); expit <- function(x) 1 / (1 + exp(-x))
auc_delong <- function(pos, neg) { m <- length(pos); n <- length(neg); r_all <- rank(c(pos, neg)); r_pos <- rank(pos); r_neg <- rank(neg)
  v10 <- (r_all[1:m] - r_pos) / n; v01 <- 1 - (r_all[(m + 1):(m + n)] - r_neg) / m; c(auc = mean(v10), var = var(v10) / m + var(v01) / n) }
hm_var_ls <- function(A, m, n) { Q1s <- A / (2 - A) - A^2; Q2s <- 2 * A^2 / (1 + A) - A^2; Q1s / n + Q2s / m }
# the earlier plan's count (before #682, the closed form SCOPE keeps as the start of its search): n = z^2 sigma^2_eff / ({A(1 - A)}^2 s(1 - s) d^2),
# sigma^2_eff = s(Q1 - A^2) + (1 - s)(Q2 - A^2), d the logit half-width whose back-transformed half-width is W; per class (enriched) or cases (natural)
earlier_count <- function(A, W, s, nat) { z <- qnorm(0.975); sh <- if (nat) s else 0.5; sig <- sh * (A / (2 - A) - A^2) + (1 - sh) * (2 * A^2 / (1 + A) - A^2)
  l <- logit(A); d <- uniroot(function(d) (expit(l + d) - expit(l - d)) / 2 - W, c(1e-9, 20), tol = 1e-14)$root
  N <- z^2 * sig / (A * (1 - A))^2 / (sh * (1 - sh) * d^2); if (nat) ceiling(N - 1e-9) else ceiling(N / 2 - 1e-9) }
bl_auc <- function(mu, r) integrate(function(x) plogis(x) * dlogis(x, mu, r), mu - 80 * r, mu + 80 * r, subdivisions = 2000L, rel.tol = 1e-10)$value
gen <- function(fam, r, A) switch(fam,
  "binormal" = { mu <- sqrt(1 + r^2) * qnorm(A); list(pos = function(m) rnorm(m, mu, r), neg = function(n) rnorm(n)) },
  "bilogistic" = { mu <- uniroot(function(u) bl_auc(u, r) - A, c(-20, 60), tol = 1e-12)$root; list(pos = function(m) rlogis(m, mu, r), neg = function(n) rlogis(n)) },
  "biexponential" = { q <- (1 - A) / A; list(pos = function(m) rexp(m, q), neg = function(n) rexp(n, 1)) })
RATIOS <- c(0.5, 0.59, 0.71, 0.84, 1, 1.41, 2)
num <- function(x) as.numeric(if (is.null(x)) NA else x)
cells <- list()
for (d in SV$designs) { s <- d$scope; nat <- identical(d$sampling, "natural"); share <- if (nat) num(d$share) else NA_real_
  if (identical(d$style, "fda")) { pe <- vapply(s$perRowEval, num, 1); cnt <- if (nat) ceiling(sum(pe) - 1e-9) else ceiling(pe[1] - 1e-9)
    base <- list(id = d$id, style = "fda", nat = nat, share = share, count = cnt, A = num(d$a0), A0 = num(d$a0), qU = NA, qL = NA)
  } else { r <- s$rec; stopifnot(identical(s$simStatus, "ok"), identical(r$status, "ok"), identical(r$metric, "auroc"))
    base <- list(id = d$id, style = "cap", nat = nat, share = share, count = if (nat) num(r$cases) else num(r$n), A = num(d$a1), A0 = NA, qU = num(r$qHi), qL = num(r$qLo),
      old = earlier_count(num(d$a1), num(d$W), share, nat)) }
  for (fam in c("binormal", "bilogistic")) for (rr in RATIOS) cells[[length(cells) + 1]] <- c(base, list(fam = fam, r = rr))
  cells[[length(cells) + 1]] <- c(base, list(fam = "biexponential", r = NA)) }
run <- function(k) { cl <- cells[[k]]; set.seed(20261205 + k); g <- gen(cl$fam, cl$r, cl$A); t0 <- proc.time()[3]; z <- qnorm(0.975)
  if (!cl$nat) { nP <- rep(cl$count, NSIM); nN <- nP } else { nP <- rbinom(NSIM, cl$count, cl$share); nN <- cl$count - nP }
  hit <- logical(NSIM); hw <- rep(NA_real_, NSIM)
  for (i in seq_len(NSIM)) { if (nP[i] < 2 || nN[i] < 2) next
    e <- auc_delong(g$pos(nP[i]), g$neg(nN[i])); A <- e[1]; V <- e[2]
    if (cl$style == "fda") { hit[i] <- (A - cl$A0) > z * sqrt(hm_var_ls(cl$A0, nP[i], nN[i])); next }
    if (!(A < 1) || !(V > 0)) next
    S <- sqrt(V) / (A * (1 - A)); lo <- logit(A) - cl$qU * S; hi <- logit(A) + cl$qL * S; tl <- logit(cl$A)
    hit[i] <- tl >= lo && tl <= hi; hw[i] <- (expit(hi) - expit(lo)) / 2 }
  # the earlier plan (comparison): its count, the Hanley-McNeil logit interval at the estimate with z (a study with A = 1 does not cover)
  hm <- NA_real_
  if (cl$style == "cap") { set.seed(20261205 + k + 100000L); if (!cl$nat) { oP <- rep(cl$old, NSIM); oN <- oP } else { oP <- rbinom(NSIM, cl$old, cl$share); oN <- cl$old - oP }
    hmc <- logical(NSIM); tl <- logit(cl$A)
    for (i in seq_len(NSIM)) { if (oP[i] < 2 || oN[i] < 2) next; A <- auc_delong(g$pos(oP[i]), g$neg(oN[i]))[1]; if (!(A < 1)) next
      hmc[i] <- abs(logit(A) - tl) <= z * sqrt(max(hm_var_ls(A, oP[i], oN[i]), 0)) / (A * (1 - A)) }
    hm <- mean(hmc) }
  p <- mean(hit); se <- sqrt(max(p, 1 / NSIM) * (1 - max(p, 1 / NSIM)) / NSIM)
  if (cl$style == "fda") { lim <- 0.025 + 3 * sqrt(0.025 * 0.975 / NSIM) + 0.003; within <- p <= lim } else { lim <- 0.95 - 3 * sqrt(0.95 * 0.05 / NSIM) - 0.006; within <- p >= lim }
  data.frame(k = k, design_id = cl$id, style = cl$style, sampling = if (cl$nat) "natural" else "enriched", share = cl$share, count = cl$count, auroc = cl$A, q_upper = cl$qU, q_lower = cl$qL,
    family = cl$fam, ratio = cl$r, quantity = if (cl$style == "fda") "type1" else "coverage", rate = p, mcse = se, limit = lim, within = within,
    earlier_count = if (cl$style == "fda") NA else cl$old, earlier_coverage = hm, median_half_width = if (cl$style == "fda") NA else median(hw, na.rm = TRUE),
    n_sim = NSIM, seconds = round(proc.time()[3] - t0, 1)) }
res <- do.call(rbind, mclapply(seq_along(cells), run, mc.cores = CORES, mc.preschedule = FALSE))
dir.create(OUT, showWarnings = FALSE, recursive = TRUE)
write.csv(res, file.path(OUT, "cells.csv"), row.names = FALSE)
writeLines(capture.output(sessionInfo()), file.path(OUT, "R-session.txt"))
cat(sprintf("cells %d (studies per cell %d); within the criterion %d\n", nrow(res), NSIM, sum(res$within)))
for (id in unique(res$design_id)) { x <- res[res$design_id == id, ]; cat(sprintf("%s (%s, %d %s): %s %.4f to %.4f; outside the criterion %d of %d%s\n", id, x$style[1], x$count[1],
  if (x$sampling[1] == "natural") "cases" else "per class", x$quantity[1], min(x$rate), max(x$rate), sum(!x$within), nrow(x),
  if (x$style[1] == "cap") sprintf("; the earlier plan (%d, Hanley-McNeil interval) %.4f to %.4f", x$earlier_count[1], min(x$earlier_coverage), max(x$earlier_coverage)) else "")) }
