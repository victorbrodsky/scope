# #566 follow-up (a): the power of the planned clustered analysis at the parts SCOPE plans, for the claims on units inside a part whose plan
# is the design effect alone (no clustered check): an imperfect reference (corrected Se, MOVER-Wilson), balanced accuracy (Farrington-Manning
# score test), MCC (Fisher z) and F1 (logit) Wald tests, and the drift check of a periodic check (one-sample score test on the misses).
# The clustered analysis is the planned test with each stratum's counts at their effective size (x / f, N / f; f = sum m (1 + (m - 1) rho) / N,
# the within-part correlation known, as study k's analysis Dknown). Data: study k's generators (beta-binomial calls per part; 25 units per
# part, or a zero-truncated negative binomial with mean 25 and CV 0.5). One class (or reference stratum) per part.
#   Rscript sim_outside.R cells.csv NSIM out.csv      (a cell's own column nsim, when present, overrides NSIM)
args <- commandArgs(TRUE); cells <- read.csv(args[1], stringsAsFactors = FALSE); NSIM <- as.integer(args[2]); OUT <- args[3]
MU <- 25; CVM <- 0.5; NB_SIZE <- MU^2 / ((CVM * MU)^2 - MU)
rbb <- function(m, p, rho) { n <- length(m); if (length(p) == 1) p <- rep(p, n)
  if (rho <= 0) return(rbinom(n, m, p)); if (rho >= 1) return(m * rbinom(n, 1, p))
  s <- 1 / rho - 1; rbinom(n, m, rbeta(n, p * s, (1 - p) * s)) }
rtnb <- function(n) { x <- rnbinom(n, size = NB_SIZE, mu = MU); z <- which(x == 0L)
  while (length(z)) { x[z] <- rnbinom(length(z), size = NB_SIZE, mu = MU); z <- z[x[z] == 0L] }; x }
# one stratum: nsim studies of C parts; returns N (units), X (events), f (design effect of the realized part sizes at the known rho)
stratum <- function(nsim, C, m, cv, p, rho) {
  M <- if (m == 1) matrix(1L, nsim, C) else if (cv > 0) matrix(rtnb(nsim * C), nsim, C) else matrix(as.integer(m), nsim, C)
  Y <- matrix(rbb(as.vector(M), p, if (m == 1) 0 else rho), nsim, C)
  N <- rowSums(M); list(N = N, X = rowSums(Y), f = rowSums(M * (1 + (M - 1) * (if (m == 1) 0 else rho))) / N) }
wilson <- function(p, n, z) { den <- 1 + z^2 / n; ctr <- (p + z^2 / (2 * n)) / den; hw <- z * sqrt(pmax(0, p * (1 - p) / n + z^2 / (4 * n^2))) / den; list(lo = ctr - hw, hi = ctr + hw) }
# restricted MLE of (p1, p2) with p1 - p2 = d0 (Farrington-Manning), by golden section on p2 (vectorized); n1, n2 effective sizes
fm_tilde <- function(x1, n1, x2, n2, d0) {
  lo <- rep(max(1e-12, -d0 + 1e-12), length(x1)); hi <- rep(min(1 - 1e-12, 1 - d0 - 1e-12), length(x1))
  ll <- function(p2) x1 * log(p2 + d0) + (n1 - x1) * log(1 - p2 - d0) + x2 * log(p2) + (n2 - x2) * log(1 - p2)
  g <- (sqrt(5) - 1) / 2; c <- hi - g * (hi - lo); d <- lo + g * (hi - lo); fc <- ll(c); fd <- ll(d)
  for (i in 1:80) { k <- fc < fd; lo[k] <- c[k]; c[k] <- d[k]; fc[k] <- fd[k]; d[k] <- lo[k] + g * (hi[k] - lo[k]); fd[k] <- ll(d[k])
    hi[!k] <- d[!k]; d[!k] <- c[!k]; fd[!k] <- fc[!k]; c[!k] <- hi[!k] - g * (hi[!k] - lo[!k]); fc[!k] <- ll(c[!k]) }
  p2 <- (lo + hi) / 2; list(p1 = p2 + d0, p2 = p2) }
metric <- function(kind, a, b, pE) { tp <- pE * a; fp <- (1 - pE) * (1 - b); fn <- pE * (1 - a); tn <- (1 - pE) * b
  if (kind == 'mcc') (tp * tn - fp * fn) / sqrt((tp + fp) * (tp + fn) * (tn + fp) * (tn + fn)) else 2 * tp / (2 * tp + fp + fn) }
G <- function(kind, M) if (kind == 'mcc') atanh(M) else qlogis(M)
Gd <- function(kind, M) if (kind == 'mcc') 1 / (1 - M^2) else 1 / (M * (1 - M))
reject <- function(cl, nsim) {
  z <- qnorm(1 - cl$alpha); C <- cl$parts; m <- cl$m; cv <- cl$cv; rho <- cl$rho
  if (cl$kind == 'drift') { s <- stratum(nsim, C, m, cv, cl$p1, rho)
    zz <- (s$X - s$N * cl$p0) / sqrt(cl$p0 * (1 - cl$p0) * s$N * s$f); return(zz > z) }
  if (cl$kind == 'imp') {
    pi <- cl$pi; ra <- cl$ra; rb <- cl$rb; se <- cl$se; sp <- cl$sp
    r <- pi * ra + (1 - pi) * (1 - rb); wp <- pi * ra / r; wm <- pi * (1 - ra) / (1 - r); dd <- wp - wm
    u <- wp * se + (1 - wp) * (1 - sp); v <- wm * se + (1 - wm) * (1 - sp); cu <- (1 - wm) / dd; cv_ <- -(1 - wp) / dd
    A <- stratum(nsim, C, m, cv, u, rho); B <- stratum(nsim, if (is.na(cl$parts2)) C else cl$parts2, m, cv, v, rho)
    pu <- A$X / A$N; pv <- B$X / B$N; Ui <- wilson(pu, A$N / A$f, z); Vi <- wilson(pv, B$N / B$f, z)
    est <- cu * pu + cv_ * pv; lo <- est - sqrt((cu * (pu - Ui$lo))^2 + (cv_ * (pv - Vi$hi))^2); return(lo > cl$p0) }
  P <- stratum(nsim, C, m, cv, cl$se, rho); Q <- stratum(nsim, if (is.na(cl$parts2)) C else cl$parts2, m, cv, cl$sp, rho)   # correct calls among positives, among negatives
  n1 <- P$N / P$f; n2 <- Q$N / Q$f; a <- P$X / P$N; b <- Q$X / Q$N
  if (cl$kind == 'ba') { d0 <- 2 * cl$m0 - 1; x1 <- a * n1; x2 <- (1 - b) * n2; t <- fm_tilde(x1, n1, x2, n2, d0)
    v <- t$p1 * (1 - t$p1) / n1 + t$p2 * (1 - t$p2) / n2; zz <- ifelse(v > 0, (a - (1 - b) - d0) / sqrt(v), ifelse(a - (1 - b) > d0, Inf, -Inf)); return(zz > z) }
  pE <- if (!is.null(cl$pefix) && !is.na(cl$pefix)) rep(cl$pefix, length(a)) else P$N / (P$N + Q$N); M <- metric(cl$kind, a, b, pE); h <- 1e-6
  da <- (metric(cl$kind, pmin(1, a + h), b, pE) - metric(cl$kind, pmax(0, a - h), b, pE)) / (pmin(1, a + h) - pmax(0, a - h))
  db <- (metric(cl$kind, a, pmin(1, b + h), pE) - metric(cl$kind, a, pmax(0, b - h), pE)) / (pmin(1, b + h) - pmax(0, b - h))
  sev <- sqrt(da^2 * a * (1 - a) / n1 + db^2 * b * (1 - b) / n2)
  perfect <- is.finite(M) & M >= 1 - 1e-12
  zz <- (G(cl$kind, M) - G(cl$kind, cl$m0)) / (Gd(cl$kind, M) * sev)
  out <- perfect | (is.finite(zz) & zz > z); out[is.na(out)] <- FALSE; out }
res <- NULL
for (i in seq_len(nrow(cells))) {
  cl <- cells[i, ]; set.seed(20261202L + i); k <- 0; rej <- 0; t0 <- Sys.time()
  ns <- if (!is.null(cl$nsim) && !is.na(cl$nsim)) as.integer(cl$nsim) else NSIM
  while (k < ns) { b <- min(2000L, ns - k); rej <- rej + sum(reject(cl, b)); k <- k + b }
  pw <- rej / ns; mcse <- sqrt(pw * (1 - pw) / ns)
  res <- rbind(res, data.frame(cell = cl$cell, kind = cl$kind, cv = cl$cv, rho = cl$rho, parts = cl$parts, n0 = cl$n0, D = cl$D, share = if (!is.null(cl$pefix) && !is.na(cl$pefix)) 'planned' else 'observed', n_sim = ns, power = pw, mcse = mcse, stated = cl$stated,
    short_beyond_mc = pw < cl$stated - 3 * mcse, secs = round(as.numeric(difftime(Sys.time(), t0, units = 'secs')), 1)))
  cat(sprintf('%-28s power %.4f (MCSE %.4f) stated %.2f %s\n', cl$cell, pw, mcse, cl$stated, if (pw < cl$stated - 3 * mcse) 'SHORT' else ''))
  write.csv(res, OUT, row.names = FALSE)
}
