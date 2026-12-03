# Validation study (b): Roe-Metz rating data, the Obuchowski-Rockette (OR) analysis of the empirical AUC with the jackknife
# and the unbiased covariance estimators, written directly from the MRMCaov 0.3.1 formulas (summary.mrmc_rrrc / summary.mrmc_frrc,
# jackknife(), unbiased_balanced()). b_equivalence.R proves the equality with MRMCaov::mrmc(). No calculator code is used here.

# Roe-Metz (1997) model, equal-variance binormal (b = 1), as parameterised by Hillis (2018) and MRMCaov::RMH_to_OR:
#   X_ijkt = t*delta_i + R_jt + (tau R)_ijt + C_k + (tau C)_ik + (RC)_jk + e_ijk,  t = truth of case k (0 / 1),
#   R_jt ~ N(0, var_R), (tau R)_ijt ~ N(0, var_TR) drawn separately for each truth state, case components summing to 1.
structures <- list(
  A = list(label = "A: low reader variance, high case correlation", var_R = 0.0055, var_TR = 0.0055, var_C = 0.3, var_TC = 0.3, var_RC = 0.2, var_error = 0.2),
  B = list(label = "B: high reader variance, low case correlation", var_R = 0.011,  var_TR = 0.011,  var_C = 0.1, var_TC = 0.1, var_RC = 0.2, var_error = 0.6))

# population (reader-averaged) AUC for separation delta: Phi(delta / sqrt(V)), V = 2 + 2 (var_R + var_TR)
pop_auc <- function(S, delta) pnorm(delta / sqrt(2 + 2 * (S$var_R + S$var_TR)))
delta_for_auc <- function(S, auc) qnorm(auc) * sqrt(2 + 2 * (S$var_R + S$var_TR))

# reader effects: list(R = J x 2 [truth 0, 1], TR = 2 x J x 2 [test, reader, truth])
draw_readers <- function(S, J) list(R = matrix(rnorm(2 * J, 0, sqrt(S$var_R)), J, 2), TR = array(rnorm(4 * J, 0, sqrt(S$var_TR)), c(2, J, 2)))
# true (conditional) AUC of each test-reader pair: 2 x J
reader_auc <- function(rd, delta) { J <- nrow(rd$R); t(sapply(1:2, function(i) pnorm((delta[i] + rd$R[, 2] - rd$R[, 1] + rd$TR[i, , 2] - rd$TR[i, , 1]) / sqrt(2)))) }

# one simulated study: N cases (m = N/2 diseased first), J readers, both tests; returns the score sums the two covariance estimators need
gen_study <- function(S, J, N, delta, rd = NULL, keep_ratings = FALSE) {
  if (is.null(rd)) rd <- draw_readers(S, J)
  m <- N %/% 2; n <- N - m; tr <- c(rep(1, m), rep(0, n))
  C <- rnorm(N, 0, sqrt(S$var_C)); TC <- matrix(rnorm(2 * N, 0, sqrt(S$var_TC)), 2, N); RC <- matrix(rnorm(J * N, 0, sqrt(S$var_RC)), J, N)
  K <- 2 * J; scores <- matrix(0, m * n, K); SP <- matrix(0, m, K); SN <- matrix(0, n, K); test <- integer(K); reader <- integer(K)
  X <- if (keep_ratings) array(0, c(2, J, N)) else NULL; col <- 0
  for (i in 1:2) for (j in 1:J) {
    col <- col + 1; test[col] <- i; reader[col] <- j
    x <- tr * (delta[i] + rd$R[j, 2] + rd$TR[i, j, 2]) + (1 - tr) * (rd$R[j, 1] + rd$TR[i, j, 1]) + C + TC[i, ] + RC[j, ] + rnorm(N, 0, sqrt(S$var_error))
    if (keep_ratings) X[i, j, ] <- x
    s <- outer(x[1:m], x[(m + 1):N], ">") + 0          # continuous ratings: no ties
    scores[, col] <- s; SP[, col] <- rowSums(s); SN[, col] <- colSums(s)
  }
  list(m = m, n = n, N = N, J = J, test = test, reader = reader, scores = scores, SP = SP, SN = SN, X = X, truth = tr)
}

# covariance matrices of the 2J empirical AUCs
cov_unbiased <- function(g) { mn <- g$m * g$n; dl <- mn^2 / (g$n * (g$n - 1) * g$m * (g$m - 1)); Ssum <- colSums(g$SP)
  ((1 - dl) * tcrossprod(Ssum) + dl * (crossprod(g$SP) + crossprod(g$SN) - crossprod(g$scores))) / mn^2 }
cov_jackknife <- function(g) { Ssum <- colSums(g$SP)
  loo <- rbind(sweep(-g$SP, 2, Ssum, "+") / ((g$m - 1) * g$n), sweep(-g$SN, 2, Ssum, "+") / (g$m * (g$n - 1)))
  ((g$N - 1) / g$N) * crossprod(scale(loo, scale = FALSE)) }

# OR components and the two tests of H0: equal reader-averaged AUC, as MRMCaov computes them
or_analysis <- function(g, V) {
  J <- g$J; th <- colSums(g$SP) / (g$m * g$n); t1 <- th[g$test == 1]; t2 <- th[g$test == 2]
  sameT <- outer(g$test, g$test, "=="); sameR <- outer(g$reader, g$reader, "==")
  v <- mean(diag(V)); c1 <- mean(V[!sameT & sameR]); c2 <- mean(V[sameT & !sameR]); c3 <- mean(V[!sameT & !sameR])
  dj <- t2 - t1; db <- mean(dj); MST <- J * db^2 / 2; MSTR <- sum((dj - db)^2) / (2 * (J - 1))
  den <- MSTR + J * max(c2 - c3, 0); Fst <- MST / den; df2 <- den^2 / (MSTR^2 / (J - 1))          # random readers, random cases (RRRC)
  denF <- v - c1 + (J - 1) * max(c2 - c3, 0); X2 <- MST / denF                                      # fixed readers, random cases (FRRC)
  c(dbar = db, var = v, cov1 = c1, cov2 = c2, cov3 = c3, MST = MST, MSTR = MSTR, F = Fst, df2 = df2, p_rrrc = 1 - pf(Fst, 1, df2), X2 = X2, p_frrc = 1 - pchisq(X2, 1))
}
