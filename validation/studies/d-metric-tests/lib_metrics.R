# Validation study (d): estimators, tests and intervals, written independently of SCOPE's source code.
# Every analysis is the one SCOPE's methods paragraph names for the design (see protocol.md, "Methods"); comparison analyses are marked.
# Vectorised over simulated studies wherever the data are a 2 x 2 table.

expit <- function(x) 1 / (1 + exp(-x))
logit <- function(p) log(p / (1 - p))

# ---------------------------------------------------------------------------------------------------------------
# 2 x 2 table metrics as functions of (a, b, p): a = sensitivity (recall), b = specificity, p = positive share
# ---------------------------------------------------------------------------------------------------------------
mcc_abp <- function(a, b, p) {
  TP <- p * a; FN <- p * (1 - a); FP <- (1 - p) * (1 - b); TN <- (1 - p) * b
  (TP * TN - FP * FN) / sqrt((TP + FP) * (TP + FN) * (TN + FP) * (TN + FN))
}
f1_abp <- function(a, b, p) {
  TP <- p * a; FN <- p * (1 - a); FP <- (1 - p) * (1 - b)
  2 * TP / (2 * TP + FP + FN)
}
metric_fun <- function(metric) if (metric == "mcc") mcc_abp else f1_abp

# Delta-method variance per total case at (a, b, p), by numerical (central-difference) derivatives of the metric.
#   fixed strata (enriched):  V = (dM/da)^2 a(1-a)/p + (dM/db)^2 b(1-b)/(1-p)
#   multinomial (natural):    V = the above + (dM/dp)^2 p(1-p)
# The second form equals g' (diag(q) - q q') g for the four cell proportions q (the multinomial covariance), because
# (p, a, b) is a one-to-one map of the cells whose estimates have that diagonal covariance.
delta_var <- function(metric, a, b, p, design = c("enriched", "natural"), h = 1e-6) {
  design <- match.arg(design); f <- metric_fun(metric)
  da <- (f(a + h, b, p) - f(a - h, b, p)) / (2 * h)
  db <- (f(a, b + h, p) - f(a, b - h, p)) / (2 * h)
  V <- da^2 * a * (1 - a) / p + db^2 * b * (1 - b) / (1 - p)
  if (design == "natural") { dp <- (f(a, b, p + h) - f(a, b, p - h)) / (2 * h); V <- V + dp^2 * p * (1 - p) }
  V
}

# One-sided Wald test of H0: metric <= M0 on the transformed scale (Fisher z for MCC, logit for F1) with the delta-method
# standard error at the observed table. x = true positives among nP reference positives, y = true negatives among nN
# reference negatives. A perfect table (metric = 1) rejects; a table with no defined metric does not reject.
met_wald_reject <- function(metric, x, y, nP, nN, M0, alpha, design) {
  n <- nP + nN; a <- x / nP; b <- y / nN; p <- nP / n
  M <- suppressWarnings(metric_fun(metric)(a, b, p))
  defined <- is.finite(M) & (if (metric == "f1") x > 0 else TRUE)
  perfect <- defined & M >= 1 - 1e-12
  V <- suppressWarnings(delta_var(metric, a, b, p, design))
  if (metric == "mcc") { g <- atanh(pmin(M, 1 - 1e-15)); g0 <- atanh(M0); gd <- 1 / (1 - M^2) } else { g <- logit(pmin(M, 1 - 1e-15)); g0 <- logit(M0); gd <- 1 / (M * (1 - M)) }
  se <- sqrt(pmax(V, 0) / n) * gd
  rej <- (g - g0) > qnorm(1 - alpha) * se
  rej[!defined | !is.finite(rej)] <- FALSE; rej[perfect] <- TRUE
  rej
}
# Two-sided transformed interval (Fisher z for MCC, logit for F1): returns lower, upper, whether it covers Mt, and the
# half-width (half the interval's width). A perfect table gives a degenerate interval that does not cover (width 0).
met_interval <- function(metric, x, y, nP, nN, level, design, Mt) {
  n <- nP + nN; a <- x / nP; b <- y / nN; p <- nP / n; z <- qnorm(1 - (1 - level) / 2)
  M <- suppressWarnings(metric_fun(metric)(a, b, p))
  defined <- is.finite(M) & (if (metric == "f1") x > 0 else TRUE)
  perfect <- defined & M >= 1 - 1e-12
  V <- suppressWarnings(delta_var(metric, a, b, p, design))
  if (metric == "mcc") { g <- atanh(pmin(M, 1 - 1e-15)); gd <- 1 / (1 - M^2); inv <- tanh; gt <- atanh(Mt) } else { g <- logit(pmin(M, 1 - 1e-15)); gd <- 1 / (M * (1 - M)); inv <- expit; gt <- logit(Mt) }
  se <- sqrt(pmax(V, 0) / n) * gd
  lo <- inv(g - z * se); hi <- inv(g + z * se)
  cover <- abs(g - gt) <= z * se; hw <- (hi - lo) / 2
  cover[!defined | !is.finite(cover)] <- FALSE; cover[perfect] <- FALSE
  hw[perfect] <- 0; hw[!defined] <- NA
  list(lo = lo, hi = hi, cover = cover, hw = hw, defined = defined, perfect = perfect)
}

# ---------------------------------------------------------------------------------------------------------------
# Balanced accuracy
# ---------------------------------------------------------------------------------------------------------------
# Farrington-Manning (1990) score test of H0: p1 - p2 <= d0 for two independent binomials, with the variance at the
# maximum-likelihood estimates restricted to p1 - p2 = d0. The restricted estimate of p2 is the root of the (concave)
# log-likelihood's score, found here by bisection (not by the closed-form cubic), vectorised over studies.
# x1 of n1 (positive calls among reference positives, rate Se); x2 of n2 (positive calls among reference negatives, 1 - Sp).
fm_restricted <- function(x1, n1, x2, n2, d0) {
  lo <- rep(max(0, -d0), length(x1)) + 1e-12; hi <- rep(min(1, 1 - d0), length(x1)) - 1e-12
  score <- function(p2) x1 / (p2 + d0) - (n1 - x1) / (1 - p2 - d0) + x2 / p2 - (n2 - x2) / (1 - p2)
  for (i in 1:60) { mid <- (lo + hi) / 2; s <- score(mid); up <- s > 0; lo[up] <- mid[up]; hi[!up] <- mid[!up] }
  p2 <- (lo + hi) / 2
  cbind(p1 = p2 + d0, p2 = p2)
}
fm_score_z <- function(x1, n1, x2, n2, d0) {
  r <- fm_restricted(x1, n1, x2, n2, d0)
  (x1 / n1 - x2 / n2 - d0) / sqrt(r[, "p1"] * (1 - r[, "p1"]) / n1 + r[, "p2"] * (1 - r[, "p2"]) / n2)
}
# BA test: BA = (1 + Se - FPR)/2, so H0: BA <= BA1 - Delta is Se - FPR <= J0 = Se1 + Sp1 - 1 - 2 Delta.
ba_fm_reject <- function(x, y, nP, nN, J0, alpha) {
  z <- fm_score_z(x, nP, nN - y, nN, J0)
  r <- z > qnorm(1 - alpha); r[!is.finite(r)] <- FALSE; r
}
# Exact operating characteristics of the Farrington-Manning test at whole counts (no simulation): the rejection region is the set of
# tables (x true positives of nP, y true negatives of nN) that reject; the rejection probability at (Se, Sp) is the sum of the binomial
# probabilities of those tables. ba_rej_matrix returns the (nP + 1) x (nN + 1) logical matrix of the region (rows x = 0..nP, columns y = 0..nN).
ba_rej_matrix <- function(nP, nN, J0, alpha) {
  g <- expand.grid(x = 0:nP, y = 0:nN); r <- logical(nrow(g))
  cand <- g$x / nP - (nN - g$y) / nN - J0 > 0        # a table can reject only when the observed difference is above J0 (Z > z_alpha > 0)
  if (any(cand)) r[cand] <- ba_fm_reject(g$x[cand], g$y[cand], nP, nN, J0, alpha)
  matrix(r, nP + 1, nN + 1)
}
ba_exact_prob <- function(R, Se, Sp) { nP <- nrow(R) - 1; nN <- ncol(R) - 1; as.numeric(dbinom(0:nP, nP, Se) %*% (R %*% dbinom(0:nN, nN, Sp))) }
# the same probability for many (Se, Sp) pairs at once (rows of the result follow the pairs)
ba_exact_prob_many <- function(R, Se, Sp) { nP <- nrow(R) - 1; nN <- ncol(R) - 1
  PX <- outer(Se, 0:nP, function(p, x) dbinom(x, nP, p)); PY <- outer(Sp, 0:nN, function(p, y) dbinom(y, nN, p)); rowSums((PX %*% R) * PY) }
# the null boundary Se - (1 - Sp) = J0, indexed by the false-positive rate f = 1 - Sp in (0, 1 - J0): rejection probability on a grid of f,
# then a one-dimensional refinement around the largest grid value. Returns the largest rejection probability and where it is attained.
ba_max_size <- function(R, J0, ngrid = 2001) {
  f <- seq(0, 1 - J0, length.out = ngrid + 2)[-c(1, ngrid + 2)]; v <- ba_exact_prob_many(R, f + J0, 1 - f); i <- which.max(v)
  o <- optimize(function(ff) ba_exact_prob(R, ff + J0, 1 - ff), c(f[max(1, i - 1)], f[min(ngrid, i + 1)]), maximum = TRUE, tol = 1e-10)
  if (o$objective >= v[i]) list(size = o$objective, at = o$maximum, grid_max = v[i]) else list(size = v[i], at = f[i], grid_max = v[i])
}
# natural sampling: the reference-positive count K ~ Binomial(n, s); a study with an empty class cannot reject. The rejection probability is
# the binomial mixture over K of the fixed-count probabilities. ba_nat_regions builds the regions once for every K whose probability
# matters (all K with dbinom > tail, tail = 1e-13 by default), so that many (Se, Sp) pairs can be evaluated.
ba_nat_regions <- function(n, s, J0, alpha, tail = 1e-13) { k <- 1:(n - 1); w <- dbinom(k, n, s); keep <- w > tail
  list(k = k[keep], w = w[keep], R = lapply(k[keep], function(kk) ba_rej_matrix(kk, n - kk, J0, alpha)), dropped_mass = 1 - sum(w[keep]) - dbinom(0, n, s) - dbinom(n, n, s)) }
ba_nat_prob_many <- function(G, Se, Sp) { acc <- numeric(length(Se)); for (i in seq_along(G$k)) acc <- acc + G$w[i] * ba_exact_prob_many(G$R[[i]], Se, Sp); acc }

# Price & Bonett (2004) adjusted Wald interval for a linear function of binomial proportions; for BA = (Se + Sp)/2 the
# coefficients are (1/2, 1/2), k = 2 non-zero coefficients, so 2/k = 1 success and 4/k = 2 trials are added to each group.
ba_pb_interval <- function(x, y, nP, nN, level, BAt) {
  z <- qnorm(1 - (1 - level) / 2)
  a <- (x + 1) / (nP + 2); b <- (y + 1) / (nN + 2)
  est <- (a + b) / 2; se <- 0.5 * sqrt(a * (1 - a) / (nP + 2) + b * (1 - b) / (nN + 2))
  list(lo = est - z * se, hi = est + z * se, cover = abs(est - BAt) <= z * se, hw = z * se)
}

# ---------------------------------------------------------------------------------------------------------------
# AUROC: empirical (Mann-Whitney) estimate with the DeLong, DeLong & Clarke-Pearson (1988) variance (rank form)
# ---------------------------------------------------------------------------------------------------------------
auc_delong <- function(pos, neg) {
  m <- length(pos); n <- length(neg)
  r_all <- rank(c(pos, neg)); r_pos <- rank(pos); r_neg <- rank(neg)
  v10 <- (r_all[1:m] - r_pos) / n                 # per positive: share of negatives it exceeds
  v01 <- 1 - (r_all[(m + 1):(m + n)] - r_neg) / m # per negative: share of positives exceeding it
  A <- mean(v10)
  c(auc = A, var = var(v10) / m + var(v01) / n)
}
# Hanley & McNeil (1982) variance at an AUROC value A with m positives and n negatives (their formula with the finite-count terms)
hm_var <- function(A, m, n) { Q1 <- A / (2 - A); Q2 <- 2 * A^2 / (1 + A); (A * (1 - A) + (m - 1) * (Q1 - A^2) + (n - 1) * (Q2 - A^2)) / (m * n) }
# The large-sample form of the same variance, the one SCOPE's methods paragraph writes out for the score form of the AUROC test:
# SE0^2 = Q1*(A)/n_neg + Q2*(A)/n_pos with Q1* = A/(2 - A) - A^2 and Q2* = 2A^2/(1 + A) - A^2
hm_var_ls <- function(A, m, n) { Q1s <- A / (2 - A) - A^2; Q2s <- 2 * A^2 / (1 + A) - A^2; Q1s / n + Q2s / m }
# Score form of the one-sample AUROC test (the planned analysis): z = (A-hat - A0)/SE0 with SE0 from hm_var_ls at the floor A0 and the
# study's own class counts; reject when z > z_{1 - alpha}.
auroc_score_reject <- function(Ahat, A0, m, n, alpha) (Ahat - A0) > qnorm(1 - alpha) * sqrt(hm_var_ls(A0, m, n))

# ---------------------------------------------------------------------------------------------------------------
# AUPRC: area under the interpolated precision-recall curve (Davis & Goadrich 2006), continuous scores (no ties).
# Each positive, taken in decreasing score order with tp positives and fp negatives above it, adds the precision
# integrated over its recall step, int_0^1 (tp + u)/(tp + u + fp) du = 1 - fp log((tp + 1 + fp)/(tp + fp)) (1 when fp = 0).
# ---------------------------------------------------------------------------------------------------------------
auprc_interp <- function(pos, neg) {
  m <- length(pos); ps <- sort(pos, decreasing = TRUE); ns <- sort(neg)
  fp <- length(ns) - findInterval(ps, ns)   # negatives scoring above each positive
  tp <- 0:(m - 1)
  term <- ifelse(fp > 0, 1 - fp * log((tp + 1 + fp) / (tp + fp)), 1)
  mean(term)
}
# Population AUPRC of a score model at prevalence pi: AP = int prec(t) f1(t) dt, prec = pi S1 / (pi S1 + (1 - pi) S0)
auprc_pop <- function(S1, S0, f1, pi, lower, upper) {
  integrand <- function(t) { x <- S1(t); y <- S0(t); d <- pi * x + (1 - pi) * y; ifelse(d > 0, pi * x / d, 1) * f1(t) }
  integrate(integrand, lower, upper, subdivisions = 2000L, rel.tol = 1e-10)$value
}
# separation mu of a binormal model (positives N(mu, sd1^2), negatives N(0, 1)) whose population AUPRC at pi equals a
binormal_mu_for_auprc <- function(a, pi, sd1 = 1) {
  f <- function(mu) auprc_pop(function(t) pnorm(t, mu, sd1, lower.tail = FALSE), function(t) pnorm(t, lower.tail = FALSE), function(t) dnorm(t, mu, sd1), pi, min(0, mu) - 10 * max(1, sd1), max(0, mu) + 10 * max(1, sd1)) - a
  uniroot(f, c(-3, 20), tol = 1e-10)$root
}
# the same for logistic scores (positives Logistic(mu, 1), negatives Logistic(0, 1)): heavier tails than normal scores
logistic_mu_for_auprc <- function(a, pi) {
  f <- function(mu) auprc_pop(function(t) plogis(t, mu, 1, lower.tail = FALSE), function(t) plogis(t, lower.tail = FALSE), function(t) dlogis(t, mu, 1), pi, min(0, mu) - 40, max(0, mu) + 40) - a
  uniroot(f, c(-4, 40), tol = 1e-10)$root
}
# Bootstrap of the interpolated AUPRC, resampling positives and negatives separately with replacement, B resamples at once.
# With the positives in decreasing score order, positive i has F_i resampled negatives above it and is drawn d_i times after T_i earlier
# draws; its d_i copies add sum_{t = T_i}^{T_i + d_i - 1} [1 - F_i log((t + 1 + F_i)/(t + F_i))] = d_i - F_i log((T_i + d_i + F_i)/(T_i + F_i)),
# which is what auprc_interp returns for the resampled vectors (tied copies are taken one after another). Returns the B bootstrap estimates.
auprc_boot_counts <- function(pos, neg, D, C) {            # D: m x B draws of each positive (in decreasing score order); C: n x B draws of each negative (decreasing)
  m <- length(pos); n <- length(neg); ps <- sort(pos, decreasing = TRUE)
  k <- n - findInterval(ps, sort(neg))                       # original negatives above each positive (0..n)
  Tm <- apply(D, 2, cumsum) - D                             # draws of higher-ranked positives
  Cc <- rbind(0, apply(C, 2, cumsum)); Fm <- Cc[k + 1, , drop = FALSE]      # resampled negatives above each positive
  term <- D - ifelse(Fm > 0 & D > 0, Fm * log((Tm + D + Fm) / (Tm + Fm)), 0)
  colSums(term) / m
}
auprc_boot <- function(pos, neg, B) { m <- length(pos); n <- length(neg); auprc_boot_counts(pos, neg, rmultinom(B, m, rep(1 / m, m)), rmultinom(B, n, rep(1 / n, n))) }
# Large-sample (influence-function) variance of logit(AUPRC-hat) per positive case under the equal-variance binormal
# model with `ratio` negatives per positive (derived independently; see protocol.md): the AUPRC functional is
# AP = int H(S1, S0) dF1 with H(x, y) = pi x/(pi x + (1 - pi) y); a positive X has influence
# H(S1(X), S0(X)) - AP + int H_x [1(X > t) - S1(t)] dF1(t), a negative Y has int H_y [1(Y > t) - S0(t)] dF1(t).
# Returns the separation, the AUPRC, the two variance components (v1 from the positives, v0 from the negatives, on the AUPRC scale) and
# V = (v1 + v0/ratio) / (AP (1 - AP))^2. v1 and v0 depend on (a, pi) only, so V for any negatives-per-positive ratio follows from them.
binormal_auprc_logit_var <- function(a, pi, ratio, N = 4000) {
  mu <- binormal_mu_for_auprc(a, pi); t <- seq(min(0, mu) - 8, max(0, mu) + 8, length.out = N + 1); h <- t[2] - t[1]
  w <- rep(h, N + 1); w[c(1, N + 1)] <- h / 2
  S1 <- pnorm(t, mu, lower.tail = FALSE); S0 <- pnorm(t, lower.tail = FALSE); f1 <- dnorm(t, mu); f0 <- dnorm(t)
  d <- pi * S1 + (1 - pi) * S0; H <- pi * S1 / d; Hx <- pi * (1 - pi) * S0 / d^2; Hy <- -pi * (1 - pi) * S1 / d^2
  AP <- sum(H * f1 * w)
  gx <- Hx * f1 * w; gy <- Hy * f1 * w
  cx <- cumsum(gx) - gx / 2; cy <- cumsum(gy) - gy / 2   # int_{t < X} H_x dF1 as a function of X on the grid (midpoint rule: half of the cell at X)
  i1 <- H - AP + cx - sum(gx * S1); i0 <- cy - sum(gy * S0)
  v1 <- sum(i1^2 * f1 * w) - sum(i1 * f1 * w)^2; v0 <- sum(i0^2 * f0 * w) - sum(i0 * f0 * w)^2
  c(mu = mu, AP = AP, V = (v1 + v0 / ratio) / (AP * (1 - AP))^2, v1 = v1, v0 = v0)
}
# The interval a CAP-style AUPRC study reports: expit(logit A-hat +/- z sqrt(V(A-hat)/n_pos)), V the binormal variance per positive case at
# the estimate, at the prevalence pi of the plan and at the study's own negatives per positive. ap_var_table tabulates the two variance
# components over the AUPRC value once per prevalence (a natural spline between grid points; verified in verify_implementations.R);
# ap_logit_interval then gives the limits, the half-width (half the interval's width) and whether the interval is defined: it is not
# defined at an estimate of exactly 1 (or 0), nor at an estimate at or below 1.0001 pi (a score with no discrimination).
ap_var_table <- function(pi, N = 4000) {
  grid <- plogis(seq(qlogis(pi + 0.02), qlogis(0.9999), length.out = 121)); x <- qlogis(grid)   # 121 AUPRC values, evenly spaced on the logit scale
  M <- vapply(grid, function(a) binormal_auprc_logit_var(a, pi, 1, N)[c("v1", "v0")], c(0, 0))
  s1 <- splinefun(x, log(M[1, ]), method = "natural"); s0 <- splinefun(x, log(M[2, ]), method = "natural")   # log component against logit AUPRC
  list(pi = pi, v1 = function(a) exp(s1(qlogis(a))), v0 = function(a) exp(s0(qlogis(a))), range = range(grid))
}
ap_logit_interval <- function(a, nPos, nNeg, tab, level = 0.95) {
  z <- qnorm(1 - (1 - level) / 2); ok <- is.finite(a) & a > tab$pi * 1.0001 & a < 1 - 1e-12 & nPos >= 2 & nNeg >= 1
  ac <- ifelse(ok, a, 0.5); V <- (tab$v1(ac) + tab$v0(ac) / (nNeg / nPos)) / (ac * (1 - ac))^2; h <- z * sqrt(V / nPos)
  lo <- expit(logit(ac) - h); hi <- expit(logit(ac) + h)
  list(defined = ok, lo = ifelse(ok, lo, NA), hi = ifelse(ok, hi, NA), hw = ifelse(ok, (hi - lo) / 2, NA), h = ifelse(ok, h, NA), V = ifelse(ok, V, NA))
}
# The planned AUPRC analyses of the sixth build of 93.36 (#665, #673, #674; the dated deviation of protocol.md). The jackknife variance of
# the estimate (each case left out in turn: within each class when the class counts are fixed, over all cases under natural sampling),
# written here from its definition: with the positives in decreasing score order, positive l (T = l positives and F_l negatives above it)
# adds ap_term(T, F_l); leaving one positive out, the positives below it have one positive fewer above them; leaving one negative out,
# the positives below it have one negative fewer above them. Checked against a brute-force leave-one-out and against the R script SCOPE
# publishes (verify_implementations.R). The studentized test T = [logit A - logit A0] A (1 - A) / sqrt(V) (V = 0 or A = 1: a pass when
# A > A0) and the interval [expit(logit A - qU S), expit(logit A + qL S)], S = sqrt(V) / (A (1 - A)) (V = 0 or A = 1: no interval).
ap_term <- function(T, F) ifelse(F > 0, 1 - F * log((T + 1 + F) / (T + F)), 1)
auprc_jack <- function(pos, neg, natural = FALSE) {
  m <- length(pos); n <- length(neg); ps <- sort(pos, decreasing = TRUE)
  Fk <- n - findInterval(ps, sort(neg)); k <- 0:(m - 1)
  full <- ap_term(k, Fk); A <- sum(full) / m
  P <- c(0, cumsum(full))                                        # P[j + 1]: the terms of the j highest positives
  Sd <- c(rev(cumsum(rev(ap_term(k - 1, Fk)))), 0)               # the terms of the positives from j on, one positive fewer above each
  lp <- (P[1:m] + Sd[2:(m + 1)]) / (m - 1)                       # one positive out
  Sm <- c(rev(cumsum(rev(ap_term(k, pmax(Fk - 1, 0))))), 0)      # the terms with one negative fewer above
  pa <- m - findInterval(neg, sort(pos))                         # positives above each negative
  ln <- if (n > 1) (P[pa + 1] + Sm[pa + 1]) / m else numeric(0)  # one negative out (a lone negative has no leave-one-out value)
  v <- function(x) if (length(x) > 1) (length(x) - 1) / length(x) * sum((x - mean(x))^2) else 0
  c(A, max(if (natural) v(c(lp, ln)) else v(lp) + v(ln), 0))
}
ap_T <- function(A, V, a0) ifelse(is.finite(A) & V > 0 & A < 1, (logit(pmin(A, 1 - 1e-15)) - logit(a0)) * A * (1 - A) / sqrt(pmax(V, 1e-300)), ifelse(is.finite(A) & A > a0, Inf, -Inf))
ap_jack_interval <- function(A, V, qU, qL) {
  ok <- is.finite(A) & is.finite(V) & V > 0 & A < 1 & A > 0; Ac <- ifelse(ok, A, 0.5); S <- sqrt(pmax(V, 0)) / (Ac * (1 - Ac))
  lo <- expit(logit(Ac) - qU * S); hi <- expit(logit(Ac) + qL * S)
  list(defined = ok, lo = ifelse(ok, lo, NA), hi = ifelse(ok, hi, NA), hw = ifelse(ok, (hi - lo) / 2, NA), S = ifelse(ok, S, NA))
}
