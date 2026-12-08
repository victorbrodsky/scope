#!/usr/bin/env Rscript
# Validation study (c2): robustness of the weighted-kappa plan to grade shares and disagreement patterns other than planned.
# Run from the repository root (normally through scripts/run_c2.sh):
#   Rscript validation/studies/c2-kappa-robustness/scripts/c2_sim.R [check|run] [reps] [cores]
# Environment:
#   C2_OUT    folder of the outputs: results (the registered run only) or results-dev (development runs); default results-dev
#   C2_SEED0  seed base: 64300000 for the registered run (protocol.md); development runs must use another (run_c2.sh dev: 69300000)
#   C2_VALUES the page reading (study c's scope_values.js output); default <C2_OUT>/scope-values.json
#   C2_DRIFT  the page reading of the drift checks (scripts/drift_values.js); default <C2_OUT>/drift-values.json
#   C2_UNFROZEN=1  development runs only: accept a page reading of a build that is not the frozen release (a test of the code)
# SCOPE's counts, critical values and planning specifications are read from the page readings only; no number is typed here.
# The functions marked "study c" are copied unchanged from validation/c-weighted-kappa/scripts/kappa_sim.R (the independent R
# implementation of that study, checked there against DescTools::CohenKappa and mvtnorm::pmvnorm), the planned statistic among them (the
# one-sided Wald test of ln(1 - kappa_w) with the standard error at the study's own table, protocol.md); the departure tables are new.
suppressPackageStartupMessages({ library(mvtnorm); library(pbivnorm); library(parallel); library(jsonlite) })
args <- commandArgs(trailingOnly = TRUE)
MODE <- if (length(args) >= 1) args[1] else "check"
REPS <- if (length(args) >= 2) as.integer(args[2]) else 100000L
CORES <- if (length(args) >= 3) as.integer(args[3]) else 2L
PUB <- "validation"
DIR <- file.path(PUB, "validation", "c2-kappa-robustness")
CDIR <- file.path(PUB, "validation", "c-weighted-kappa")
OUT <- Sys.getenv("C2_OUT", file.path(DIR, "results-dev"))
SEED0 <- as.integer(Sys.getenv("C2_SEED0", "69300000"))
VALUES <- Sys.getenv("C2_VALUES", file.path(OUT, "scope-values.json"))
DRIFTV <- Sys.getenv("C2_DRIFT", file.path(OUT, "drift-values.json"))
VEPS <- 1e-12                                                 # a per-case variance at or below this is zero (study c)
ONLY <- Sys.getenv("C2_ONLY", "")                             # development only: a comma-separated subset of designs (a timing probe)
REG_REPS <- 100000L; REG_SEED0 <- 64300000L                  # the registered numbers (protocol.md)
SHARE_DIR <- 0.80                                             # share of disagreements in the stated direction (patterns D5, D6)
RHO_MAX <- 0.99999                                            # largest latent correlation tried (as study c's dgm_table)
Z975 <- qnorm(0.975)
# the registered results folder takes only the registered run; a development run never uses the registered seeds
IS_RESULTS <- basename(normalizePath(OUT, mustWork = FALSE)) == "results"
if (IS_RESULTS && (MODE == "run" && (REPS != REG_REPS || SEED0 != REG_SEED0)))
  stop("results/ takes only the registered run (", REG_REPS, " studies per cell, seed base ", REG_SEED0, "); use C2_OUT=results-dev for a development run")
if (!IS_RESULTS && SEED0 == REG_SEED0) stop("a development run must not use the registered seed base ", REG_SEED0)
if (IS_RESULTS && nzchar(ONLY)) stop("results/ takes every design: C2_ONLY is for development runs only")
UNFROZEN <- Sys.getenv("C2_UNFROZEN", "") == "1"
if (IS_RESULTS && UNFROZEN) stop("results/ takes only a reading of the frozen release: C2_UNFROZEN is for development runs only")
dir.create(OUT, showWarnings = FALSE, recursive = TRUE)

# ---------- study c: weights, kappa_w and its large-sample variances (vectorised over studies) ----------
# A joint table is stored row-major: element (i - 1) K + j is P(AI grade i, reference grade j).
wmat <- function(K, scheme) { d <- abs(outer(1:K, 1:K, "-")); if (scheme == "linear") 1 - d / (K - 1) else 1 - d^2 / (K - 1)^2 }
idx <- function(K) list(i = rep(1:K, each = K), j = rep(1:K, times = K))
margins <- function(Pm, K) { ix <- idx(K); A <- outer(ix$i, 1:K, "==") * 1; B <- outer(ix$j, 1:K, "==") * 1; list(r = Pm %*% A, c = Pm %*% B) }
# kappa_w and the per-case variance v (Var(kappa_hat) = v / n) of Fleiss, Cohen & Everitt 1969, eq. for weighted kappa:
# v = { sum_ij p_ij [w_ij (1 - pe) - (wbar_i. + wbar_.j)(1 - po)]^2 - (po pe - 2 pe + po)^2 } / (1 - pe)^4
kappa_fce <- function(Pm, W) {
  if (is.null(dim(Pm))) Pm <- matrix(Pm, nrow = 1)
  K <- nrow(W); ix <- idx(K); w <- as.vector(t(W)); m <- margins(Pm, K)
  po <- as.vector(Pm %*% w); pe <- rowSums((m$r %*% W) * m$c)
  wr <- m$c %*% t(W)            # wbar_i. = sum_j w_ij p_.j
  wc <- m$r %*% W               # wbar_.j = sum_i w_ij p_i.
  term <- outer(1 - pe, w) - (wr[, ix$i, drop = FALSE] + wc[, ix$j, drop = FALSE]) * (1 - po)
  v <- (rowSums(Pm * term^2) - (po * pe - 2 * pe + po)^2) / (1 - pe)^4
  list(kappa = (po - pe) / (1 - pe), v = v, po = po, pe = pe, r = m$r, c = m$c)
}
# the gradient of kappa_w with respect to the cells (delta method), used for the reference-error designs
kappa_grad <- function(Pm, W) {
  if (is.null(dim(Pm))) Pm <- matrix(Pm, nrow = 1)
  K <- nrow(W); ix <- idx(K); w <- as.vector(t(W)); m <- margins(Pm, K)
  po <- as.vector(Pm %*% w); pe <- rowSums((m$r %*% W) * m$c); kap <- (po - pe) / (1 - pe)
  wr <- m$c %*% t(W); wc <- m$r %*% W
  g <- (matrix(w, nrow(Pm), K * K, byrow = TRUE) - (1 - kap) * (wr[, ix$i, drop = FALSE] + wc[, ix$j, drop = FALSE])) / (1 - pe)
  list(g = g, kappa = kap, pe = pe, r = m$r, c = m$c)
}
# adjacent-grade reference error: row = true grade, column = reference grade
grade_matrix <- function(K, e) { M <- diag(1 - e, K); for (t in 1:K) { if (t == 1) M[1, 2] <- M[1, 2] + e else if (t == K) M[K, K - 1] <- M[K, K - 1] + e else { M[t, t - 1] <- M[t, t - 1] + e / 2; M[t, t + 1] <- M[t, t + 1] + e / 2 } }; M }
# per-case variance of the corrected kappa_w (computed from P_obs M^-1) when the true table is Ptrue and the study observes Ptrue M
var_through_M <- function(Ptrue, W, M) {
  K <- nrow(W); Mi <- solve(M); gg <- kappa_grad(Ptrue, W)
  Pobs <- Ptrue %*% kronecker(diag(K), M)
  G <- gg$g %*% kronecker(diag(K), t(Mi))
  rowSums(Pobs * G^2) - rowSums(Pobs * G)^2
}

# ---------- planning tables ----------
mixture_table <- function(S, kappa) {   # S: studies x K shares
  if (is.null(dim(S))) S <- matrix(S, nrow = 1)
  K <- ncol(S); ix <- idx(K); A <- S[, ix$i, drop = FALSE]; B <- S[, ix$j, drop = FALSE]
  D <- matrix(as.numeric(ix$i == ix$j), nrow(S), K * K, byrow = TRUE)
  (1 - kappa) * A * B + kappa * A * D
}
# latent-normal table for each study's shares and latent correlation (pbivnorm: Genz's bivariate normal, Fortran)
latent_table <- function(S, rho) {
  if (is.null(dim(S))) S <- matrix(S, nrow = 1)
  R <- nrow(S); K <- ncol(S); cum <- t(apply(S, 1, cumsum)); if (R == 1) cum <- matrix(cum, nrow = 1)
  cum[, K] <- 1; cum <- pmin(pmax(cum, 0), 1)
  Tm <- qnorm(pmin(pmax(cum[, 1:(K - 1), drop = FALSE], 1e-15), 1 - 1e-15))
  Fa <- array(0, c(R, K + 1, K + 1))            # Fa[, i + 1, j + 1] = P(X < t_i, Y < t_j), t_0 = -Inf, t_K = +Inf
  for (i in 1:(K - 1)) { Fa[, i + 1, K + 1] <- cum[, i]; Fa[, K + 1, i + 1] <- cum[, i] }
  Fa[, K + 1, K + 1] <- 1
  rr <- rep_len(rho, R)
  for (i in 1:(K - 1)) for (j in i:(K - 1)) { v <- pbivnorm(Tm[, i], Tm[, j], rr); v <- pmin(v, cum[, i], cum[, j]); Fa[, i + 1, j + 1] <- v; Fa[, j + 1, i + 1] <- v }
  Pm <- matrix(0, R, K * K)
  for (i in 1:K) for (j in 1:K) Pm[, (i - 1) * K + j] <- pmax(0, Fa[, i + 1, j + 1] - Fa[, i, j + 1] - Fa[, i + 1, j] + Fa[, i, j])
  Pm
}
# latent correlation at which the table's kappa_w equals the target, by bisection (vectorised over studies)
latent_rho <- function(S, kappa, W, iters = 46) {
  if (is.null(dim(S))) S <- matrix(S, nrow = 1)
  R <- nrow(S); lo <- rep(-0.999, R); hi <- rep(0.999999, R)
  for (it in 1:iters) { mid <- (lo + hi) / 2; k <- kappa_fce(latent_table(S, mid), W)$kappa; up <- is.finite(k) & (k < kappa); lo[up] <- mid[up]; hi[!up] <- mid[!up] }
  (lo + hi) / 2
}
planning_table <- function(S, kappa, W, model) if (model == "latent" && ncol(W) > 2) latent_table(S, latent_rho(S, kappa, W)) else mixture_table(S, kappa)
# per-case variance of the planned estimate at the planning table (through M when the reference has an adjacent-grade error)
planning_var <- function(S, kappa, W, model, M = NULL) { P <- planning_table(S, kappa, W, model); if (is.null(M)) kappa_fce(P, W)$v else var_through_M(P, W, M) }
# the design's own planning table with mvtnorm (TVPACK), independent of pbivnorm; used for the data-generating table
latent_table_mvt <- function(p, rho) {
  K <- length(p); cum <- cumsum(p)[1:(K - 1)]; t <- qnorm(cum); S <- matrix(c(1, rho, rho, 1), 2)
  Fm <- matrix(0, K + 1, K + 1)                 # Fm[i + 1, j + 1] = P(X < t_i, Y < t_j), t_0 = -Inf, t_K = +Inf
  Fm[K + 1, 2:K] <- cum; Fm[2:K, K + 1] <- cum; Fm[K + 1, K + 1] <- 1
  for (i in 1:(K - 1)) for (j in 1:(K - 1)) Fm[i + 1, j + 1] <- pmvnorm(lower = c(-Inf, -Inf), upper = c(t[i], t[j]), corr = S, algorithm = TVPACK(abseps = 1e-14))
  P <- matrix(0, K, K); for (i in 1:K) for (j in 1:K) P[i, j] <- max(0, Fm[i + 1, j + 1] - Fm[i, j + 1] - Fm[i + 1, j] + Fm[i, j])
  P / sum(P)
}
dgm_table <- function(p, kappa, W, model) {
  K <- length(p)
  if (model == "latent" && K > 2) {
    f <- function(rho) kappa_fce(as.vector(t(latent_table_mvt(p, rho))), W)$kappa - kappa
    rho <- uniroot(f, c(-0.999, 0.99999), tol = 1e-13)$root
    list(P = latent_table_mvt(p, rho), rho = rho)
  } else list(P = kappa * diag(p) + (1 - kappa) * outer(p, p), rho = NA)
}

# gradient of the planning model's null variance with respect to the grade shares: central differences with step h, each shifted share
# vector renormalized to sum to 1 (the definition SCOPE's methods paragraph names: "normalized central differences, step 0.0001")
# the number the methods paragraph prints: the critical value, to three decimals ("n = 162, with the critical value 2.020 in place of z...")
printed_values <- function(methods) {
  mc <- regmatches(methods, regexec("with the critical value ([0-9.]+) in place of z", methods))[[1]]
  list(crit = if (length(mc) == 2) as.numeric(mc[2]) else NA_real_)
}
# the reference table with every disagreement two or more grades apart (both margins p, weighted kappa kappa): P = diag(p) + t (F - diag(F 1)),
# F_ij = p_i p_j for |i - j| >= 2; NULL when it does not exist (two grades, or a diagonal cell would be negative)
distant_table <- function(p, kappa, W) {
  K <- length(p); if (K < 3) return(NULL)
  F <- outer(p, p) * (abs(outer(1:K, 1:K, "-")) >= 2); pe <- sum(outer(p, p) * W); s <- sum(F * (1 - W)); tt <- (1 - kappa) * (1 - pe) / s
  P <- diag(p) + tt * (F - diag(rowSums(F))); if (any(diag(P) < -1e-9)) return(NULL); diag(P) <- pmax(diag(P), 0); P
}
# the planned statistic of a set of studies (the page's rule): kh = kappa_hat, vhat = its per-case variance at the study's own table, ok = a test
# exists (not every case in one grade), k0 = the null value, s = +1 for a claim above k0 and -1 for a drop below it (a drift check). A study whose
# V_hat is 0 or whose kappa_hat is 1 or more passes exactly when kappa_hat lies beyond k0 in the claim's direction.
planned_stat <- function(kh, vhat, ok, n, k0, s = 1) {
  dev <- s * (kh - k0); edge <- ok & (!(vhat > VEPS) | !(kh < 1))
  Tt <- suppressWarnings(s * (1 - kh) * (log(1 - k0) - log(1 - kh)) / sqrt(pmax(vhat, VEPS) / n))
  Tt[edge] <- ifelse(dev[edge] > 0, Inf, -Inf); Tt[!ok] <- -Inf; Tt[is.nan(Tt)] <- -Inf
  Tt
}

# ---------- the departure tables (new in this study) ----------
# Every table is K x K, rows = AI grade, columns = reference grade (the true grade when the reference has a grade error).
kap1 <- function(P, W) kappa_fce(as.vector(t(P)), W)$kappa
# (S1 to S3) the rarest planned grade: the smallest share; among shares equal to within 1e-6, the highest grade
rarest <- function(p) max(which(p <= min(p) + 1e-6))
scaled_shares <- function(p, factor) { r <- rarest(p); q <- p * (1 - factor * p[r]) / (1 - p[r]); q[r] <- factor * p[r]; q }
other_profile <- function(sharesName, des) { o <- if (grepl("_equal$", sharesName)) sub("_equal$", "_skew", sharesName) else sub("_skew$", "_equal", sharesName); unlist(des$shares[[o]]) }
# (D1 to D3) chance placement restricted to a set of distances: P = diag(q) + t (F - diag(F 1)), F_ij = q_i q_j when |i - j| is in D.
# Both margins stay q; kappa_w is linear in t, so t is solved in closed form; the table exists while every diagonal cell is >= 0.
dist_table <- function(q, kappa, W, D) {
  K <- length(q); dd <- abs(outer(1:K, 1:K, "-")); F <- matrix(outer(q, q) * (dd %in% D), K, K)
  pe <- sum(outer(q, q) * W); s <- sum(F * (1 - W)); t <- (1 - kappa) * (1 - pe) / s
  rs <- rowSums(F); P <- diag(q) + t * (F - diag(rs)); ok <- all(diag(P) >= -1e-9)      # the edge of the family (a diagonal cell of 0) is included
  if (ok) { diag(P) <- pmax(diag(P), 0); P <- P / sum(P) }
  list(P = P, ok = ok, par1 = t, par2 = min(q[rs > 0] / rs[rs > 0]), note = if (ok) "" else sprintf("not constructible: t = %.4f exceeds its largest value %.4f (a diagonal cell would be negative)", t, min(q[rs > 0] / rs[rs > 0])))
}
# (D4 to D6) threshold model with the AI's latent score shifted by delta: AI grade = cut(X + delta), reference grade = cut(Y), both cut at
# the normal quantiles of the cumulative shares p, corr(X, Y) = rho. Cell probabilities by mvtnorm::pmvnorm (TVPACK), as study c's dgm_table.
shift_table_mvt <- function(p, rho, delta) {
  K <- length(p); cum <- cumsum(p)[1:(K - 1)]; b <- qnorm(cum); a <- b - delta; S <- matrix(c(1, rho, rho, 1), 2)
  Fm <- matrix(0, K + 1, K + 1)                 # Fm[i + 1, j + 1] = P(X + delta < t_i, Y < t_j), t_0 = -Inf, t_K = +Inf
  Fm[K + 1, 2:K] <- cum; Fm[2:K, K + 1] <- pnorm(a); Fm[K + 1, K + 1] <- 1
  for (i in 1:(K - 1)) for (j in 1:(K - 1)) Fm[i + 1, j + 1] <- pmvnorm(lower = c(-Inf, -Inf), upper = c(a[i], b[j]), corr = S, algorithm = TVPACK(abseps = 1e-14))
  P <- matrix(0, K, K); for (i in 1:K) for (j in 1:K) P[i, j] <- max(0, Fm[i + 1, j + 1] - Fm[i, j + 1] - Fm[i + 1, j] + Fm[i, j])
  P / sum(P)
}
share_up <- function(P) sum(P[lower.tri(P)]) / (1 - sum(diag(P)))      # AI grade above the reference grade, among disagreements
# delta (sign +1: over-grading, -1: under-grading) and rho solved jointly: kappa_w = target and SHARE_DIR of the disagreements in the stated
# direction. Along the curve of constant kappa_w the share rises from 0.5 (delta = 0) toward 1 (rho -> 1).
dir_table <- function(p, kappa, W, sign) {
  rho_for <- function(delta) { f <- function(r) kap1(shift_table_mvt(p, r, sign * delta), W) - kappa
    if (f(RHO_MAX) < 0) return(NA_real_); uniroot(f, c(-0.99, RHO_MAX), tol = 1e-13)$root }
  share_at <- function(delta) { r <- rho_for(delta); if (!is.finite(r)) return(NA_real_); s <- share_up(shift_table_mvt(p, r, sign * delta)); if (sign < 0) 1 - s else s }
  lo <- 0; hi <- 0.05
  repeat {
    s <- share_at(hi)
    if (!is.finite(s)) {                                       # kappa_w no longer reachable: find the largest reachable shift
      a <- lo; b <- hi; for (k in 1:50) { m <- (a + b) / 2; if (is.finite(share_at(m))) a <- m else b <- m }
      if (share_at(a) < SHARE_DIR) return(list(P = NULL, ok = FALSE, par1 = NA, par2 = a, note = sprintf("not constructible: largest reachable shift %.4f gives a share below %.2f", a, SHARE_DIR)))
      hi <- a; break }
    if (s >= SHARE_DIR) break
    lo <- hi; hi <- hi * 1.5
    if (hi > 20) return(list(P = NULL, ok = FALSE, par1 = NA, par2 = NA, note = "not constructible: no shift reached the share"))
  }
  delta <- uniroot(function(x) share_at(x) - SHARE_DIR, c(lo, hi), tol = 1e-12)$root
  rho <- rho_for(delta); P <- shift_table_mvt(p, rho, sign * delta)
  list(P = P, ok = TRUE, par1 = rho, par2 = sign * delta, note = "")
}
PATTERNS <- c(P0 = 0L, S1 = 1L, S2 = 2L, S3 = 3L, D1 = 4L, D2 = 5L, D3 = 6L, D4 = 7L, D5 = 8L, D6 = 9L, C1 = 10L, C2 = 11L, C3 = 12L, C4 = 13L)
# the reference set of the planned test: the null tables, at the planned shares, under which SCOPE simulates the critical value and takes the largest
REFSET <- c("P0", "D2", "D3", "D4")
LABEL <- c(P0 = "planning table (control)", S1 = "rarest grade's share halved", S2 = "rarest grade's share doubled", S3 = "other share profile (equal and skewed exchanged)",
           D1 = "disagreements one grade apart only", D2 = "disagreements at every distance, as chance would place them (diagonal mixture)",
           D3 = "disagreements two or more grades apart only", D4 = "threshold (latent-normal) table", D5 = "systematic over-grading (80% of disagreements)",
           D6 = "systematic under-grading (80% of disagreements)", C1 = "rarest grade's share doubled, with the other planning table",
           C2 = "rarest grade's share doubled, with disagreements two or more grades apart only", C3 = "other share profile, with the other planning table",
           C4 = "other share profile, with disagreements two or more grades apart only")
patterns_of <- function(d) c("P0", "S1", "S2", "S3", "D1", if (d$model == "latent") "D2" else "D4", "D3", "D5", "D6")
COMBINED <- c("C1", "C2", "C3", "C4")                          # secondary aim: two departures at once (the shares and the pattern)
# the true table of one cell; kappa = the target weighted kappa (null value or planned value)
build_table <- function(d, p, pat, kappa, des) {
  K <- d$K; W <- wmat(K, d$weights)
  x <- switch(pat,
    P0 = { g <- dgm_table(p, kappa, W, d$model); list(P = g$P, ok = TRUE, par1 = g$rho, par2 = NA, note = "") },
    S1 = { q <- scaled_shares(p, 0.5); g <- dgm_table(q, kappa, W, d$model); list(P = g$P, ok = TRUE, par1 = g$rho, par2 = NA, note = "") },
    S2 = { q <- scaled_shares(p, 2); g <- dgm_table(q, kappa, W, d$model); list(P = g$P, ok = TRUE, par1 = g$rho, par2 = NA, note = "") },
    S3 = { q <- other_profile(d$shares, des); g <- dgm_table(q, kappa, W, d$model); list(P = g$P, ok = TRUE, par1 = g$rho, par2 = NA, note = "") },
    D1 = dist_table(p, kappa, W, 1),
    D2 = { g <- dgm_table(p, kappa, W, "mixture"); list(P = g$P, ok = TRUE, par1 = NA, par2 = NA, note = "") },
    D3 = dist_table(p, kappa, W, 2:(K - 1)),
    D4 = { g <- dgm_table(p, kappa, W, "latent"); list(P = g$P, ok = TRUE, par1 = g$rho, par2 = NA, note = "") },
    D5 = dir_table(p, kappa, W, +1),
    D6 = dir_table(p, kappa, W, -1),
    C1 = { q <- scaled_shares(p, 2); g <- dgm_table(q, kappa, W, if (d$model == "latent") "mixture" else "latent"); list(P = g$P, ok = TRUE, par1 = g$rho, par2 = NA, note = "") },
    C2 = dist_table(scaled_shares(p, 2), kappa, W, 2:(K - 1)),
    C3 = { q <- other_profile(d$shares, des); g <- dgm_table(q, kappa, W, if (d$model == "latent") "mixture" else "latent"); list(P = g$P, ok = TRUE, par1 = g$rho, par2 = NA, note = "") },
    C4 = dist_table(other_profile(d$shares, des), kappa, W, 2:(K - 1)))
  x$pattern <- pat; x
}
# what the table is, and how its sampling variance compares with the planning model's (explanatory: the planned test estimates its standard
# error from the study's own table, so a larger true variance than the planning model's at the same shares and weighted kappa lowers the power)
table_props <- function(d, p, P, kappa) {
  K <- d$K; W <- wmat(K, d$weights); M <- if (d$eps > 0) grade_matrix(K, d$eps) else NULL
  dd <- abs(outer(1:K, 1:K, "-")); dis <- 1 - sum(diag(P)); pbar <- (rowSums(P) + colSums(P)) / 2
  vt <- if (is.null(M)) kappa_fce(as.vector(t(P)), W)$v else var_through_M(matrix(as.vector(t(P)), 1), W, M)
  vm <- planning_var(matrix(pbar, 1), kappa, W, d$model, M)                                   # planning model, same shares, same kappa_w
  vp <- planning_var(matrix(p, 1), kappa, W, d$model, M)                                      # planning model, planned shares, same kappa_w (the variance the count was planned with)
  list(kappa_check = kap1(P, W), ai_shares = rowSums(P), ref_shares = colSums(P), agreement = 1 - dis, share_one_apart = sum(P[dd == 1]) / dis,
       share_two_plus = sum(P[dd >= 2]) / dis, share_ai_higher = share_up(P), v_true = vt, v_model_same_shares = vm, v_model_planned = vp)
}

# ---------- one cell: R studies of n cases from the true table, analysed with the planned test (A) and the textbook test (B) ----------
# Analysis A is SCOPE's planned test (study c's analysis A since the deviation of its protocol for the sixth build of 93.36): kappa_hat (through
# M^-1 when eps_grade > 0) and V_hat, the Fleiss-Cohen-Everitt variance of kappa_hat at the study's own (corrected) table; T = s (1 - kappa_hat)
# [ln(1 - kappa_0) - ln(1 - kappa_hat)] / sqrt(V_hat / n), s = +1 for a claim above kappa_0 and -1 for a drop (the drift check); reject when
# T > c, the critical value SCOPE publishes at full precision; V_hat = 0 or kappa_hat >= 1 rejects when kappa_hat lies beyond kappa_0 in the
# claim's direction; every case in one grade never rejects. Analysis B: the Wald test s (kappa_hat - kappa_0) / sqrt(V_hat / n) against 1.960.
run_cell <- function(d, p, n, crit, Ptrue, kappa_true, k0, seed, reps, s = 1) {
  set.seed(seed)
  K <- d$K; W <- wmat(K, d$weights); M <- if (d$eps > 0) grade_matrix(K, d$eps) else NULL
  Pv <- as.vector(t(Ptrue)); Pobs <- if (is.null(M)) Pv else as.vector(t(Ptrue %*% M)); Pobs <- pmax(Pobs, 0); Pobs <- Pobs / sum(Pobs)
  Ph <- t(rmultinom(reps, n, Pobs)) / n
  Pc <- if (is.null(M)) Ph else Ph %*% kronecker(diag(K), solve(M))
  est <- kappa_fce(Pc, W); kh <- est$kappa; ok <- is.finite(kh) & (1 - est$pe > 1e-9)
  vhat <- if (is.null(M)) est$v else { Mi <- solve(M); gg <- kappa_grad(Pc, W); G <- gg$g %*% kronecker(diag(K), t(Mi)); rowSums(Ph * G^2) - rowSums(Ph * G)^2 }
  TA <- planned_stat(kh, vhat, ok, n, k0, s)
  zB <- s * (kh - k0) / sqrt(vhat / n); zB[!ok] <- -Inf; zB[ok & !(vhat > 0) & s * (kh - k0) > 0] <- Inf; zB[ok & !(vhat > 0) & !(s * (kh - k0) > 0)] <- -Inf
  pm <- function(x) { m <- mean(x); c(m, sqrt(m * (1 - m) / length(x))) }
  a <- pm(TA > crit); b <- pm(zB > Z975)
  data.frame(rej_A = a[1], mcse_A = a[2], count_A = sum(TA > crit), rej_B = b[1], mcse_B = b[2], no_rejection_possible = mean(!ok), v_hat_zero = mean(ok & !(vhat > VEPS)),
             mean_kappa_hat = mean(kh[ok]), sd_kappa_hat = sd(kh[ok]), mean_v_hat = mean(vhat[ok]), stringsAsFactors = FALSE)
}

# ---------- inputs ----------
des <- fromJSON(file.path(CDIR, "scripts", "designs.json"), simplifyVector = FALSE)
ids <- sapply(des$designs, function(x) x$id)
sv <- fromJSON(VALUES, simplifyVector = FALSE)
manifest <- read.delim(file.path(PUB, "freeze", "manifest-v93.370.tsv"), header = FALSE, comment.char = "#", stringsAsFactors = FALSE)
frozenSha <- manifest$V1[manifest$V3 == "pathology-ai-sample-size-calculator.html"]
tagLine <- grep("^# tag", readLines(file.path(PUB, "freeze", "manifest-v93.370.tsv")), value = TRUE)
frozenVersion <- sub("^v", "", trimws(sub("^# tag", "", tagLine)))                     # v93.370 -> "93.370"
stopifnot(length(sv$designs) == length(ids), setequal(sapply(sv$designs, function(s) s$id), ids))
stopifnot(all(sapply(sv$designs, function(s) identical(as.character(s$version), frozenVersion))))
stopifnot(all(sapply(sv$designs, function(s) isTRUE(s$check$ok) && identical(s$simStatus, "ok"))))
if (!identical(sv$buildSha256, frozenSha)) { if (!UNFROZEN) stop("the page reading is not of the frozen build (", sv$buildSha256, " against the manifest's ", frozenSha, ")")
  message("C2_UNFROZEN=1: the page reading is of a build that is not the frozen release (a development test of the code)") }
# the drift checks (secondary aim): the page reading of the same build by scripts/drift_values.js
dv <- fromJSON(DRIFTV, simplifyVector = FALSE)
stopifnot(identical(dv$buildSha256, sv$buildSha256), setequal(sapply(dv$designs, function(s) s$id), ids), all(sapply(dv$designs, function(s) isTRUE(s$check$ok) && identical(s$simStatus, "ok"))))
DV <- setNames(dv$designs, sapply(dv$designs, function(s) s$id))
# study c's own reading of the same build, when there is one, must give the same numbers
cv <- if (file.exists(file.path(CDIR, "results", "scope-values.json"))) fromJSON(file.path(CDIR, "results", "scope-values.json"), simplifyVector = FALSE) else NULL
same_as_c <- function(s) { if (is.null(cv) || !identical(cv$buildSha256, sv$buildSha256)) return(NA)
  x <- cv$designs[[which(sapply(cv$designs, function(z) z$id) == s$id)]]
  identical(x$res$n, s$res$n) && identical(x$res$crit, s$res$crit) && identical(x$res$critIndex, s$res$critIndex) &&
    identical(toJSON(x$res$refTables), toJSON(s$res$refTables)) && identical(toJSON(x$res$critEach, digits = NA), toJSON(s$res$critEach, digits = NA)) &&
    identical(toJSON(x$spec, digits = NA), toJSON(s$spec, digits = NA)) }

# every table of the study, with its properties (deterministic; no random numbers). aim "primary": the control and the eight departures of
# each design at kappa_0 (null) and the planned kappa_w (alternative), at the count and critical value of the validation plan; "combined"
# (secondary): two departures at once; "drift" (secondary): the drift check of the design (a drop from the validated kappa_w), its null value
# under the control and the eight departures and its alternative under the planning table, at the count and critical value of that check.
build_all <- function() {
  jobs <- list()
  only <- if (nzchar(ONLY)) strsplit(ONLY, ",")[[1]] else ids
  for (s in sv$designs) if (s$id %in% only) {
    for (pat in patterns_of(s$design)) for (cell in c("alternative", "null")) jobs[[length(jobs) + 1]] <- list(s = s, aim = "primary", pat = pat, cell = cell)
    for (pat in COMBINED) for (cell in c("alternative", "null")) jobs[[length(jobs) + 1]] <- list(s = s, aim = "combined", pat = pat, cell = cell)
    for (pat in patterns_of(s$design)) jobs[[length(jobs) + 1]] <- list(s = s, aim = "drift", pat = pat, cell = "null")
    jobs[[length(jobs) + 1]] <- list(s = s, aim = "drift", pat = "P0", cell = "alternative") }
  mclapply(jobs, function(j) { s <- j$s; d <- s$design; p <- unlist(s$spec$p)
    dr <- DV[[d$id]]; kt <- if (j$aim == "drift") (if (j$cell == "null") dr$spec$kH0 else dr$spec$kH1) else (if (j$cell == "null") d$k0 else d$kw)
    tb <- tryCatch(build_table(d, p, j$pat, kt, des), error = function(e) list(P = NULL, ok = FALSE, par1 = NA, par2 = NA, note = paste("error:", conditionMessage(e))))
    pr <- if (isTRUE(tb$ok)) table_props(d, p, tb$P, kt) else NULL
    list(id = d$id, k = match(d$id, ids), aim = j$aim, pat = j$pat, cell = j$cell, kappa = kt, tb = tb, pr = pr, s = s,
         n = if (j$aim == "drift") dr$res$n else s$res$n, crit = if (j$aim == "drift") dr$res$crit else s$res$crit,
         k0 = if (j$aim == "drift") dr$spec$kH0 else d$k0, sgn = if (j$aim == "drift") -1L else 1L, target = d$power) }, mc.cores = CORES, mc.preschedule = FALSE)
}
fmtv <- function(x, d = 6) paste(formatC(x, format = "f", digits = d), collapse = " ")
tables_frame <- function(B) do.call(rbind, lapply(B, function(b) data.frame(design_id = b$id, aim = b$aim, pattern = b$pat, pattern_label = unname(LABEL[b$pat]), in_reference_set = b$pat %in% REFSET, cell = b$cell, kappa_target = b$kappa,
  status = if (isTRUE(b$tb$ok)) "ok" else "not constructible", note = b$tb$note, par1 = b$tb$par1, par2 = b$tb$par2,
  kappa_check = if (is.null(b$pr)) NA else b$pr$kappa_check, ai_shares = if (is.null(b$pr)) "" else fmtv(b$pr$ai_shares), ref_shares = if (is.null(b$pr)) "" else fmtv(b$pr$ref_shares),
  agreement = if (is.null(b$pr)) NA else b$pr$agreement, share_one_apart = if (is.null(b$pr)) NA else b$pr$share_one_apart, share_two_plus = if (is.null(b$pr)) NA else b$pr$share_two_plus,
  share_ai_higher = if (is.null(b$pr)) NA else b$pr$share_ai_higher, v_true = if (is.null(b$pr)) NA else b$pr$v_true, v_model_same_shares = if (is.null(b$pr)) NA else b$pr$v_model_same_shares,
  v_ratio = if (is.null(b$pr)) NA else b$pr$v_true / b$pr$v_model_same_shares, v_model_planned = if (is.null(b$pr)) NA else b$pr$v_model_planned,
  v_ratio_planned = if (is.null(b$pr)) NA else b$pr$v_true / b$pr$v_model_planned, stringsAsFactors = FALSE)))

# ---------- implementation checks ----------
checks <- function(B) {
  out <- c(); add <- function(...) out <<- c(out, paste0(...))
  add("Implementation checks, validation study (c2). ", format(Sys.time(), "%Y-%m-%d %H:%M:%S %Z"), "; outputs in ", OUT); add("")
  add("1. Page reading: ", length(sv$designs), " designs, version ", frozenVersion, ", controls and specification equal to designs.json and simulated plan status ok in all; build SHA-256 ", sv$buildSha256,
      if (identical(sv$buildSha256, frozenSha)) " = the readable build of freeze/manifest-v93.370.tsv" else " (NOT the frozen build: a development test of the code, C2_UNFROZEN=1)")
  sc <- sapply(sv$designs, same_as_c)
  add("2. Study c's reading of the same build (", if (is.null(cv)) "none" else cv$buildSha256, "): ",
      if (all(is.na(sc))) "not of this build, so not compared" else sprintf("n, critical value (full precision), its order-statistic index, the reference tables and their critical values, and the planning specification identical in %d of %d designs", sum(sc, na.rm = TRUE), length(sc)))
  if (any(sc %in% FALSE)) stop("study c's reading of the same build differs in ", paste(sapply(sv$designs, function(s) s$id)[sc %in% FALSE], collapse = ", "))
  # 3. the reference set: the null tables the page names for the critical value (validation plan and drift check) are those of the rule, at the
  #    planned shares: the planning table, the other planning table and the table whose disagreements all lie two or more grades apart
  mt <- 0L
  for (s in sv$designs) for (r in list(s$res, DV[[s$id]]$res)) { d <- s$design; p <- unlist(s$spec$p); W <- wmat(d$K, d$weights)
    want <- c(d$model, if (d$K > 2) (if (d$model == "latent") "mixture" else "latent"), if (!is.null(distant_table(p, if (identical(r, s$res)) d$k0 else DV[[s$id]]$spec$kH0, W))) "distant")
    if (!identical(unlist(r$refTables), want) || abs(r$crit - max(unlist(r$critEach))) > 1e-12) mt <- mt + 1L }
  add("3. Reference tables of the critical value (", 2 * length(sv$designs), " plans: validation and drift check): the page's tables follow the rule and its critical value is their largest in all but ", mt)
  add("   drift checks read: ", length(dv$designs), " designs, Detect objective, controls equal to designs.json, simulated plan status ok in all; counts ", paste(range(sapply(dv$designs, function(x) x$res$n)), collapse = " to "),
      "; modes ", paste(names(table(sapply(dv$designs, function(x) x$res$mode))), table(sapply(dv$designs, function(x) x$res$mode)), sep = ": ", collapse = ", "))
  if (mt > 0) stop("the page's reference tables or critical value differ from the rule in ", mt, " plans")
  # 4. the tables
  ok <- B[sapply(B, function(b) isTRUE(b$tb$ok))]; nb <- length(B) - length(ok)
  e_sum <- max(sapply(ok, function(b) abs(sum(b$tb$P) - 1))); e_neg <- min(sapply(ok, function(b) min(b$tb$P)))
  e_kap <- max(sapply(ok, function(b) abs(b$pr$kappa_check - b$kappa)))
  e_ref <- max(sapply(ok, function(b) { d <- b$s$design; p <- unlist(b$s$spec$p); q <- switch(b$pat, S1 = scaled_shares(p, 0.5), S2 = , C1 = , C2 = scaled_shares(p, 2), S3 = , C3 = , C4 = other_profile(d$shares, des), p); max(abs(colSums(b$tb$P) - q)) }))
  sym <- ok[!sapply(ok, function(b) b$pat %in% c("D5", "D6"))]; e_sym <- max(sapply(sym, function(b) max(abs(b$tb$P - t(b$tb$P)))))
  dist <- function(b) abs(outer(1:b$s$design$K, 1:b$s$design$K, "-"))
  e_d1 <- max(c(0, unlist(lapply(ok[sapply(ok, function(b) b$pat == "D1")], function(b) sum(b$tb$P[dist(b) >= 2])))))
  e_d3 <- max(c(0, unlist(lapply(ok[sapply(ok, function(b) b$pat %in% c("D3", "C2", "C4"))], function(b) sum(b$tb$P[dist(b) == 1])))))
  e_dir <- max(c(0, unlist(lapply(ok[sapply(ok, function(b) b$pat %in% c("D5", "D6"))], function(b) abs((if (b$pat == "D5") b$pr$share_ai_higher else 1 - b$pr$share_ai_higher) - SHARE_DIR)))))
  add("4. Tables: ", length(B), " (", length(ok), " constructible, ", nb, " not constructible: ", paste(sapply(B[!sapply(B, function(b) isTRUE(b$tb$ok))], function(b) paste(b$id, b$aim, b$pat, b$cell)), collapse = ", "), ")")
  add("   largest |sum - 1| ", signif(e_sum, 3), "; smallest cell ", signif(e_neg, 3), "; largest |kappa_w - target| ", signif(e_kap, 3), "; largest |reference shares - stated shares| ", signif(e_ref, 3))
  add("   symmetric patterns: largest |P - t(P)| ", signif(e_sym, 3), "; adjacent only: largest mass two or more grades apart ", signif(e_d1, 3), "; two or more apart: largest mass one grade apart ", signif(e_d3, 3))
  add("   directional patterns: largest |share of disagreements in the stated direction - ", SHARE_DIR, "| ", signif(e_dir, 3))
  if (e_sum > 1e-12 || e_neg < 0 || e_kap > 1e-9 || e_ref > 1e-9 || e_sym > 1e-12 || e_d1 > 1e-15 || e_d3 > 1e-15 || e_dir > 1e-6) stop("a table fails its definition")
  # 5. the control tables are study c's data-generating tables: latent correlation against study c's cells.csv
  cc <- if (file.exists(file.path(CDIR, "results", "cells.csv"))) read.csv(file.path(CDIR, "results", "cells.csv"), stringsAsFactors = FALSE) else NULL
  if (!is.null(cc)) { r0 <- unlist(lapply(ok[sapply(ok, function(b) b$aim == "primary" && b$pat == "P0" && b$s$design$model == "latent")], function(b) { x <- cc[cc$design_id == b$id & cc$sampling == "multinomial" & abs(cc$kappa_true - b$kappa) < 1e-9, ]; abs(x$dgm_rho - b$tb$par1) }))
    add("5. Control tables: latent correlation against study c's data-generating tables (results/cells.csv, dgm_rho): largest |difference| ", signif(max(r0), 3), " over ", length(r0), " latent-normal cells") }
  # 6. the shifted threshold table at a zero shift is the latent-normal table
  e6 <- 0; for (p in list(c(1, 1, 1) / 3, c(0.6, 0.3, 0.1), c(0.4, 0.3, 0.2, 0.1), c(0.35, 0.25, 0.2, 0.12, 0.08))) for (rho in c(0.5, 0.8, 0.95)) e6 <- max(e6, max(abs(shift_table_mvt(p, rho, 0) - latent_table_mvt(p, rho))))
  add("6. Shifted threshold table at shift 0 against study c's latent_table_mvt, 4 share vectors x 3 correlations: largest |difference| ", signif(e6, 3))
  # 7. mirror identity: with equal shares (and a reference error that is symmetric under reversal) under-grading is over-grading reversed
  e7 <- 0; nm <- 0
  for (s in sv$designs) { if (!grepl("_equal$", s$design$shares)) next
    for (cell in c("alternative", "null")) { b5 <- Find(function(b) b$id == s$id && b$aim == "primary" && b$pat == "D5" && b$cell == cell, B); b6 <- Find(function(b) b$id == s$id && b$aim == "primary" && b$pat == "D6" && b$cell == cell, B)
      if (isTRUE(b5$tb$ok) && isTRUE(b6$tb$ok)) { K <- s$design$K; e7 <- max(e7, max(abs(b6$tb$P - b5$tb$P[K:1, K:1]))); nm <- nm + 1 } } }
  add("7. Mirror identity (equal shares): under-grading table against the over-grading table with the grade order reversed, ", nm, " pairs: largest |difference| ", signif(e7, 3))
  # 8. kappa_w and its standard error against DescTools::CohenKappa (study c's check 1, same seed)
  if (requireNamespace("DescTools", quietly = TRUE)) {
    set.seed(11); mx <- 0; ms <- 0
    for (r in 1:60) { K <- sample(3:5, 1); n <- sample(c(40, 120, 400), 1); scheme <- sample(c("linear", "quadratic"), 1)
      P <- dgm_table(rep(1 / K, K), runif(1, 0.3, 0.8), wmat(K, scheme), "mixture")$P; tbl <- matrix(rmultinom(1, n, as.vector(t(P))), K, K, byrow = TRUE)
      ck <- DescTools::CohenKappa(as.table(tbl), weights = if (scheme == "linear") "Equal-Spacing" else "Fleiss-Cohen", conf.level = 0.95)
      me <- kappa_fce(as.vector(t(tbl)) / n, wmat(K, scheme)); se <- sqrt(me$v / n); seD <- (ck[["upr.ci"]] - ck[["lwr.ci"]]) / (2 * Z975)
      if (is.finite(seD) && ck[["upr.ci"]] < 1 && ck[["lwr.ci"]] > -1) ms <- max(ms, abs(se - seD)); mx <- max(mx, abs(me$kappa - ck[["kappa"]])) }
    add("8. kappa_w and its Fleiss-Cohen-Everitt SE against DescTools::CohenKappa ", as.character(packageVersion("DescTools")), ", 60 random tables: largest |kappa difference| ", signif(mx, 3), "; largest |SE difference| ", signif(ms, 3))
  } else add("8. DescTools not installed: check skipped")
  writeLines(out, file.path(OUT, "implementation-checks.txt")); cat(out, sep = "\n")
}

# ---------- main ----------
t0 <- Sys.time()
B <- build_all()
errs <- Filter(function(b) grepl("^error", b$tb$note), B); if (length(errs)) stop("table construction failed: ", paste(sapply(errs, function(b) paste(b$id, b$aim, b$pat, b$cell, b$tb$note)), collapse = "; "))
TF <- tables_frame(B)
write.csv(TF, file.path(OUT, "tables.csv"), row.names = FALSE)
writeLines(toJSON(lapply(B, function(b) list(design_id = b$id, aim = b$aim, pattern = b$pat, cell = b$cell, kappa_target = b$kappa, status = if (isTRUE(b$tb$ok)) "ok" else "not constructible",
  table_rows_ai_columns_reference = if (isTRUE(b$tb$ok)) unname(split(b$tb$P, row(b$tb$P))) else NULL)), digits = NA, auto_unbox = TRUE, pretty = FALSE), file.path(OUT, "tables.json"))
cat(sprintf("%d tables built in %.1f s\n", length(B), as.numeric(difftime(Sys.time(), t0, units = "secs"))))
checks(B)
if (MODE == "check") quit(save = "no")

jobs <- B[sapply(B, function(b) isTRUE(b$tb$ok))]
cat(length(jobs), "cells,", REPS, "studies each,", CORES, "cores, seed base", SEED0, "; build SHA-256", sv$buildSha256, "\n")
t1 <- Sys.time()
# seeds: 64300000 + 1000 x (design index) + 10 x (table code; drift-check cells add 20) + cell code (1 alternative, 2 null)
res <- mclapply(jobs, function(b) { s <- b$s; d <- s$design; p <- unlist(s$spec$p)
  seed <- SEED0 + 1000L * b$k + 10L * (PATTERNS[[b$pat]] + if (b$aim == "drift") 20L else 0L) + (if (b$cell == "alternative") 1L else 2L)
  r <- tryCatch(run_cell(d, p, b$n, b$crit, b$tb$P, b$kappa, b$k0, seed, REPS, b$sgn), error = function(e) { message("ERROR ", b$id, " ", b$aim, " ", b$pat, " ", b$cell, ": ", conditionMessage(e)); NULL })
  if (is.null(r)) return(NULL)
  row <- data.frame(design_id = d$id, aim = b$aim, pattern = b$pat, cell = b$cell, kappa_true = b$kappa, kappa_null = b$k0, direction = if (b$sgn > 0) "above" else "drop",
                    n = b$n, reps = REPS, seed = seed, crit = b$crit, target_power = b$target, r, stringsAsFactors = FALSE)
  cat(sprintf("%s %-8s %s %-11s kappa %.2f n %d: A %.4f  B %.4f  [%s]\n", d$id, b$aim, b$pat, b$cell, b$kappa, b$n, r$rej_A, r$rej_B, format(Sys.time(), "%H:%M:%S"))); row }, mc.cores = CORES, mc.preschedule = FALSE)
bad <- sapply(res, is.null); if (any(bad)) stop(sum(bad), " cells failed")
cells <- do.call(rbind, res)
cells <- merge(cells, TF[, c("design_id", "aim", "pattern", "cell", "in_reference_set", "par1", "par2", "kappa_check", "ai_shares", "ref_shares", "agreement", "share_one_apart", "share_two_plus", "share_ai_higher", "v_true", "v_model_same_shares", "v_ratio", "v_model_planned", "v_ratio_planned")],
               by = c("design_id", "aim", "pattern", "cell"), sort = FALSE)
cells <- cells[order(match(cells$design_id, ids), match(cells$aim, c("primary", "combined", "drift")), PATTERNS[cells$pattern], cells$cell), ]
write.csv(cells, file.path(OUT, "cells.csv"), row.names = FALSE)
cat("written", OUT, "in", round(as.numeric(difftime(Sys.time(), t1, units = "mins")), 2), "min of simulation;", round(as.numeric(difftime(Sys.time(), t0, units = "mins")), 2), "min in all\n")
writeLines(capture.output(sessionInfo()), file.path(OUT, "R-session.txt"))
