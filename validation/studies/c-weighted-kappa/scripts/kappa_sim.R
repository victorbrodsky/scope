#!/usr/bin/env Rscript
# Validation study (c): independent simulation of the weighted-kappa designs SCOPE plans.
# Run from the repository root:
#   Rscript validation/studies/c-weighted-kappa/scripts/kappa_sim.R [check|run] [reps] [cores]
# Nothing here calls or copies SCOPE's code: the generator, kappa_w, its standard error, the latent-normal table and the reference
# tables are written for this study. SCOPE's planned count n and critical value c are read from results/scope-values.json (the
# readable build; C_RESULTS names another results folder, for example results-dev).
# The planned test (deviation of the protocol for the sixth build of 93.36, #654): T = (1 - kappa_hat) [ln(1 - kappa_0) - ln(1 - kappa_hat)]
# / sqrt(V_hat / n), V_hat the Fleiss-Cohen-Everitt variance of kappa_hat at the study's own (corrected) table; reject when T > c. Seeds: SEED0 + 1000 * (design index) + cell code, R's Mersenne-Twister; they share nothing with the page's
# planning simulation (sfc32, seed 20261108) or with the regression record kept with the calculator (seed base 20261201).
# Enriched cells: the per-grade counts are those the page publishes for the design under Sampling design = Enriched
# (results/scope-values-enriched.json, read by scope_values.js with SAMPLING=enriched); the planned statistic uses their total.
suppressPackageStartupMessages({ library(mvtnorm); library(pbivnorm); library(parallel); library(jsonlite) })
args <- commandArgs(trailingOnly = TRUE)
MODE <- if (length(args) >= 1) args[1] else "run"
REPS <- if (length(args) >= 2) as.integer(args[2]) else 100000L
CORES <- if (length(args) >= 3) as.integer(args[3]) else 2L
FULL <- 100000L                                   # the protocol's number of simulated studies per cell
DIR <- "validation/studies/c-weighted-kappa"
RES <- file.path(DIR, Sys.getenv("C_RESULTS", "results"))   # the results folder (results; results-dev for a development run)
VEPS <- 1e-12                                     # a per-case variance at or below this is zero (a degenerate study)
SEED0 <- as.integer(Sys.getenv("C_SEED0", "93350000"))   # the protocol's seed base; a development run uses another (run_c.sh dev)
Z975 <- qnorm(0.975)
GRID <- round(seq(-0.060, 0.060, by = 0.005), 3)  # offsets from c at which the rejection proportion is also recorded (exploratory)

# ---------- weights, kappa_w and its large-sample variances (vectorised over studies) ----------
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

# ---------- one cell: R studies of n cases ----------
# sampling = "multinomial": n pairs from the (observed) table. "enriched": quota[j] cases with reference grade j (n = sum(quota)),
# the estimate reweighted to the clinical shares p. pv = the number the methods paragraph prints (printed_values); kidx = the index of
# SCOPE's order statistic (each reference table's critical value is the kidx-th smallest of 100,000 null statistics).
run_cell <- function(d, p, n, crit, kappa_true, seed, reps, sampling = "multinomial", pv = NULL, kidx = NA, quota = NULL, Ptab = NULL) {
  set.seed(seed)
  K <- d$K; W <- wmat(K, d$weights); M <- if (d$eps > 0) grade_matrix(K, d$eps) else NULL; ix <- idx(K)
  tab <- if (is.null(Ptab)) dgm_table(p, kappa_true, W, d$model) else list(P = Ptab, rho = NA_real_); Ptrue <- tab$P
  Pobs <- if (is.null(M)) Ptrue else Ptrue %*% M
  Pobs <- pmax(Pobs, 0); Pobs <- Pobs / sum(Pobs)
  if (sampling == "multinomial") {
    Ph <- t(rmultinom(reps, n, as.vector(t(Pobs)))) / n
  } else {
    q <- quota; stopifnot(length(q) == K, all(q >= 1), sum(q) == n)
    Ph <- matrix(0, reps, K * K)
    for (j in 1:K) { cj <- rmultinom(reps, q[j], Pobs[, j] / sum(Pobs[, j])); for (i in 1:K) Ph[, (i - 1) * K + j] <- p[j] * cj[i, ] / q[j] }
  }
  Pc <- if (is.null(M)) Ph else Ph %*% kronecker(diag(K), solve(M))      # the matrix-method estimate of the true table
  est <- kappa_fce(Pc, W); kh <- est$kappa; ok <- is.finite(kh) & (1 - est$pe > 1e-9)
  # the standard error at the study's own (corrected) table: the planned test and the textbook test both use it
  vhat <- if (is.null(M)) est$v else { Mi <- solve(M); gg <- kappa_grad(Pc, W); G <- gg$g %*% kronecker(diag(K), t(Mi)); rowSums(Ph * G^2) - rowSums(Ph * G)^2 }
  # analysis A, the planned test: the Wald statistic of ln(1 - kappa_w) with that standard error
  TA <- planned_stat(kh, vhat, ok, n, d$k0)
  critP <- if (!is.null(pv) && is.finite(pv$crit)) pv$crit else NA_real_
  zB <- (kh - d$k0) / sqrt(vhat / n); zB[!ok] <- -Inf; zB[ok & !(vhat > 0) & kh > d$k0] <- Inf; zB[ok & !(vhat > 0) & !(kh > d$k0)] <- -Inf
  hw <- Z975 * sqrt(pmax(vhat, 0) / n); cover <- ok & (abs(kh - kappa_true) <= hw)
  pm <- function(x) { m <- mean(x); c(m, sqrt(m * (1 - m) / length(x))) }
  a <- pm(TA > crit); az <- pm(TA > Z975); ap <- if (is.finite(critP)) pm(TA > critP) else c(NA, NA); b <- pm(zB > Z975); cv <- pm(cover)
  sT <- sort(TA)
  row <- data.frame(design_id = d$id, sampling = sampling, kappa_true = kappa_true, n = n, reps = reps, seed = seed, crit = crit, crit_printed = critP,
    rej_A = a[1], mcse_A = a[2], count_A = sum(TA > crit), rej_Az = az[1], mcse_Az = az[2], rej_Aprint = ap[1], mcse_Aprint = ap[2], rej_B = b[1], mcse_B = b[2],
    coverage_B = cv[1], mcse_cov = cv[2], median_halfwidth = median(hw[ok]), mean_kappa_hat = mean(kh[ok]), sd_kappa_hat = sd(kh[ok]),
    mean_v_hat = mean(vhat[ok]), stat_q975 = sT[ceiling(0.975 * reps)], stat_order_k = if (is.finite(kidx)) sT[min(reps, ceiling(kidx / 100000 * reps))] else NA_real_,   # a development run: the same fraction of its studies
    degenerate = mean(!ok), v_hat_zero = mean(ok & !(vhat > VEPS)), dgm_rho = tab$rho, stringsAsFactors = FALSE)
  grid <- data.frame(design_id = d$id, sampling = sampling, kappa_true = kappa_true, n = n, reps = reps, crit = crit, offset = GRID, critical_value = crit + GRID,
    rej_A = sapply(GRID, function(g) mean(TA > crit + g)), stringsAsFactors = FALSE)
  list(row = row, grid = grid, stat = TA)
}

# ---------- implementation checks ----------
checks <- function(sv, des) {
  out <- c(); add <- function(...) out <<- c(out, paste0(...))
  add("Implementation checks, validation study (c). ", format(Sys.time(), "%Y-%m-%d %H:%M:%S %Z")); add("")
  # 1. kappa_w and its standard error against DescTools::CohenKappa
  if (requireNamespace("DescTools", quietly = TRUE)) {
    set.seed(11); mx <- 0; ms <- 0
    for (r in 1:60) { K <- sample(3:5, 1); n <- sample(c(40, 120, 400), 1); scheme <- sample(c("linear", "quadratic"), 1)
      P <- dgm_table(rep(1 / K, K), runif(1, 0.3, 0.8), wmat(K, scheme), "mixture")$P; tb <- matrix(rmultinom(1, n, as.vector(t(P))), K, K, byrow = TRUE)
      ck <- DescTools::CohenKappa(as.table(tb), weights = if (scheme == "linear") "Equal-Spacing" else "Fleiss-Cohen", conf.level = 0.95)
      me <- kappa_fce(as.vector(t(tb)) / n, wmat(K, scheme)); se <- sqrt(me$v / n); seD <- (ck[["upr.ci"]] - ck[["lwr.ci"]]) / (2 * Z975)
      if (is.finite(seD) && ck[["upr.ci"]] < 1 && ck[["lwr.ci"]] > -1) ms <- max(ms, abs(se - seD)); mx <- max(mx, abs(me$kappa - ck[["kappa"]])) }
    add("1. kappa_w and its Fleiss-Cohen-Everitt SE against DescTools::CohenKappa ", as.character(packageVersion("DescTools")), ", 60 random tables (K 3 to 5, both weights): largest |kappa difference| = ", signif(mx, 3), "; largest |SE difference| = ", signif(ms, 3))
  } else add("1. DescTools not installed: check skipped")
  # 2. gradient (delta-method) form equals the published closed form
  set.seed(12); mg <- 0
  for (r in 1:40) { K <- sample(3:5, 1); W <- wmat(K, sample(c("linear", "quadratic"), 1)); P <- as.vector(rmultinom(1, 500, runif(K * K))) / 500; gg <- kappa_grad(P, W); vg <- sum(P * gg$g^2) - sum(P * gg$g)^2; mg <- max(mg, abs(vg - kappa_fce(P, W)$v)) }
  add("2. Delta-method (gradient) variance against the closed form, 40 random tables: largest |difference| = ", signif(mg, 3))
  # 3. pbivnorm latent table against mvtnorm (TVPACK)
  mt <- 0
  for (p in list(c(1, 1, 1) / 3, c(0.6, 0.3, 0.1), c(0.4, 0.3, 0.2, 0.1), c(0.35, 0.25, 0.2, 0.12, 0.08), rep(0.2, 5))) for (rho in c(0.3, 0.6, 0.8, 0.9, 0.95, 0.98)) mt <- max(mt, max(abs(latent_table(matrix(p, 1), rho) - as.vector(t(latent_table_mvt(p, rho))))))
  add("3. Latent-normal cell probabilities, pbivnorm against mvtnorm::pmvnorm (TVPACK), 5 share vectors x 6 correlations: largest |difference| = ", signif(mt, 3))
  # 4. V0, V1 and the large-sample count against the values SCOPE publishes
  add("4. Planning variances and large-sample count against SCOPE (independent R value / SCOPE value):")
  mv <- 0; mn <- 0
  for (s in sv$designs) { d <- s$design; p <- unlist(s$spec$p); W <- wmat(d$K, d$weights); M <- if (d$eps > 0) grade_matrix(d$K, d$eps) else NULL
    V0 <- planning_var(matrix(p, 1), d$k0, W, d$model, M); V1 <- planning_var(matrix(p, 1), d$kw, W, d$model, M); n0 <- (s$spec$za * sqrt(V0) + qnorm(d$power) * sqrt(V1))^2 / (d$kw - d$k0)^2
    mv <- max(mv, abs(V0 - s$V0), abs(V1 - s$V1)); mn <- max(mn, abs(n0 - s$spec$n0))
    add(sprintf("   %s: V0 %.6f / %.6f; V1 %.6f / %.6f; n_LS %.3f / %.3f", d$id, V0, s$V0, V1, s$V1, n0, s$spec$n0)) }
  add("   largest |variance difference| = ", signif(mv, 3), "; largest |n_LS difference| = ", signif(mn, 3))
  # 5. the reference tables of the critical value (the planning table, the other planning table and the table whose disagreements all lie
  #    two or more grades apart, at the planned shares and kappa_0; two grades: one table): the tables the page names exist in this code
  #    and no other, the critical value is the largest of the page's values, the methods paragraph prints it to three decimals, and (descriptive)
  #    the plain 97.5th percentile of this code's statistic under each table at SCOPE's count, 20,000 null studies, against the page's value
  #    (which lies slightly above the percentile by its allowance for Monte Carlo error)
  add("5. Reference tables of the critical value, the critical value and the methods paragraph:")
  mc <- 0; mt <- 0; nq <- 0L
  for (s in sv$designs) { d <- s$design; p <- unlist(s$spec$p); W <- wmat(d$K, d$weights); pv <- printed_values(s$methods)
    if (!is.finite(pv$crit)) stop("critical value not found in the methods paragraph of ", d$id)
    mc <- max(mc, abs(pv$crit - s$res$crit))
    other <- if (d$model == "latent") "mixture" else "latent"
    want <- c(d$model, if (d$K > 2) other, if (!is.null(distant_table(p, d$k0, W))) "distant")
    refs <- unlist(s$res$refTables); ce <- unlist(s$res$critEach)
    okr <- identical(refs, want) && length(ce) == length(refs) && abs(s$res$crit - max(ce)) < 1e-12; if (!okr) mt <- mt + 1L
    k <- match(d$id, sapply(des$designs, function(x) x$id)); qs <- c()
    for (r in seq_along(refs)) { Pt <- if (refs[r] == "distant") distant_table(p, d$k0, W) else dgm_table(p, d$k0, W, refs[r])$P
      x <- run_cell(d, p, s$res$n, s$res$crit, d$k0, SEED0 + 1000L * k + 50L + r, 20000L, Ptab = Pt)$stat; qs <- c(qs, sort(x)[ceiling(0.975 * 20000)]); nq <- nq + 1L }
    add(sprintf("   %s: tables %s (page: %s); page critical values %s, largest %.4f = c %.4f; plain 97.5th percentile here %s", d$id, paste(want, collapse = ", "), paste(refs, collapse = ", "),
      paste(sprintf("%.4f", ce), collapse = " / "), max(ce), s$res$crit, paste(sprintf("%.4f", qs), collapse = " / "))) }
  add("   designs whose tables or critical value differ from the rule: ", mt, " of ", length(sv$designs), "; percentiles simulated: ", nq)
  add("   critical value printed in the methods paragraph (three decimals) against the full-precision value, all ", length(sv$designs), " designs: largest |difference| = ", signif(mc, 3), " (rounding allows 5e-04)")
  if (mt > 0) stop("the reference tables or the critical value of ", mt, " designs differ from the rule")
  # 6. what was read from the page
  add("6. Page reads: ", length(sv$designs), " designs; version ", paste(unique(sapply(sv$designs, function(s) s$version)), collapse = ", "), "; controls and specification equal to designs.json in ",
      sum(sapply(sv$designs, function(s) isTRUE(s$check$ok))), "; simulated plan status ok in ", sum(sapply(sv$designs, function(s) identical(s$simStatus, "ok"))),
      "; the Download record equal to the published result in ", sum(sapply(sv$designs, function(s) isTRUE(s$check$downloadRecordEqualsPublished))), "; build SHA-256 ", sv$buildSha256)
  writeLines(out, file.path(RES, "implementation-checks.txt")); cat(out, sep = "\n")
}

# ---------- main ----------
sv <- fromJSON(Sys.getenv("SCOPE_VALUES", file.path(RES, "scope-values.json")), simplifyVector = FALSE)   # SCOPE_VALUES: another file, for code tests only
des <- fromJSON(file.path(DIR, "scripts", "designs.json"), simplifyVector = FALSE)
stopifnot(all(sapply(sv$designs, function(s) identical(as.character(s$version), "93.370"))))
stopifnot(all(sapply(sv$designs, function(s) isTRUE(s$check$ok))))
if (MODE == "check") { checks(sv, des); quit(save = "no") }
enr <- unlist(des$enriched_sensitivity)
ids <- sapply(des$designs, function(x) x$id)
# the enriched plan the page publishes for each enriched-sensitivity design: the same simulated plan (count and critical value) and
# per-grade collection targets N / K, recruited as whole cases
sve <- fromJSON(file.path(RES, "scope-values-enriched.json"), simplifyVector = FALSE)
stopifnot(identical(as.character(sve$sampling), "enriched"), all(sapply(sve$designs, function(s) isTRUE(s$check$ok) && identical(as.character(s$version), "93.370"))))
quota_of <- function(id, s) { e <- sve$designs[[which(sapply(sve$designs, function(z) z$id) == id)]]
  stopifnot(identical(e$simStatus, "ok"), e$res$n == s$res$n, e$res$crit == s$res$crit, identical(toJSON(e$spec), toJSON(s$spec)))
  q <- ceiling(unlist(e$perRowTarget) - 1e-9); stopifnot(length(q) == s$design$K, sum(q) == as.numeric(gsub("[^0-9]", "", e$total))); q }
jobs <- list()
for (s in sv$designs) { d <- s$design; k <- match(d$id, ids)             # the design index is its position in designs.json
  if (!identical(s$simStatus, "ok")) { cat("SKIPPED (no simulated plan in SCOPE):", d$id, s$simStatus, "\n"); next }
  p <- unlist(s$spec$p); n <- s$res$n; crit <- s$res$crit; pv <- printed_values(s$methods); kidx <- s$res$critIndex
  jobs[[length(jobs) + 1]] <- list(d = d, p = p, n = n, crit = crit, kt = d$kw, seed = SEED0 + 1000L * k + 1L, sampling = "multinomial", pv = pv, kidx = kidx)
  jobs[[length(jobs) + 1]] <- list(d = d, p = p, n = n, crit = crit, kt = d$k0, seed = SEED0 + 1000L * k + 2L, sampling = "multinomial", pv = pv, kidx = kidx)
  if (d$id %in% enr) { q <- quota_of(d$id, s)
    jobs[[length(jobs) + 1]] <- list(d = d, p = p, n = sum(q), crit = crit, kt = d$kw, seed = SEED0 + 1000L * k + 3L, sampling = "enriched", pv = pv, kidx = kidx, quota = q)
    jobs[[length(jobs) + 1]] <- list(d = d, p = p, n = sum(q), crit = crit, kt = d$k0, seed = SEED0 + 1000L * k + 4L, sampling = "enriched", pv = pv, kidx = kidx, quota = q) } }

cat(length(jobs), "cells,", REPS, "studies each,", CORES, "cores; build SHA-256", sv$buildSha256, "\n")
t0 <- Sys.time()
res <- mclapply(jobs, function(j) { r <- tryCatch(run_cell(j$d, j$p, j$n, j$crit, j$kt, j$seed, REPS, j$sampling, j$pv, j$kidx, j$quota), error = function(e) { message("ERROR ", j$d$id, ": ", conditionMessage(e)); NULL })
  if (!is.null(r)) cat(sprintf("%s %s kappa %.2f n %d c %.4f: A %.4f  A-z %.4f  A-print %.4f  B %.4f  [%s]\n", r$row$design_id, r$row$sampling, r$row$kappa_true, r$row$n, r$row$crit, r$row$rej_A, r$row$rej_Az, r$row$rej_Aprint, r$row$rej_B, format(Sys.time(), "%H:%M:%S"))); r$stat <- NULL; r }, mc.cores = CORES, mc.preschedule = FALSE)
bad <- sapply(res, is.null); if (any(bad)) cat(sum(bad), "cells failed\n")
rows <- do.call(rbind, lapply(res[!bad], function(r) r$row)); grid <- do.call(rbind, lapply(res[!bad], function(r) r$grid))
# a run with fewer simulated studies than the protocol's is a development run: it writes only into a folder other than results/
DEVRUN <- REPS < FULL
if (DEVRUN && basename(RES) == "results") stop("a run with fewer than ", FULL, " simulated studies per cell writes to a development folder: set C_RESULTS=results-dev")
write.csv(rows, file.path(RES, "cells.csv"), row.names = FALSE)
write.csv(grid, file.path(RES, "critical-value-grid.csv"), row.names = FALSE)
cat("written", RES, "in", round(as.numeric(difftime(Sys.time(), t0, units = "mins")), 1), "min\n")
writeLines(capture.output(sessionInfo()), if (DEVRUN) file.path(RES, "R-session.txt") else file.path(DIR, "R-session.txt"))
