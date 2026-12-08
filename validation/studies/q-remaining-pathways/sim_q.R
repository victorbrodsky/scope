# Study (q): independent simulation and exact checks of the remaining pathways of SCOPE 93.37.
# Protocol: protocol.md (written before this script was run). Nothing here calls SCOPE's code: the counts SCOPE plans, the rule of each
# claim and the values SCOPE states are read from results/scope-values.json and results/scope-functions.json; every test, interval and
# probability is implemented in R.
# Run from the repository root:
#   Rscript validation/studies/q-remaining-pathways/sim_q.R [family numbers, e.g. 1 2 6] [calibrate]
# Families: 1 correlation, 2 limits of agreement and mean difference, 3 reader study (correlation), 4 selective prediction,
# 5 lower-limit target, 6 McNemar, 7 reclassification, 8 three classes, 10 reader study (mean signed error) and its drift check.
# Each cell sets its own seed, so the result does not depend on which families run together.
suppressMessages(library(jsonlite))
HERE <- 'validation/studies/q-remaining-pathways'
SV <- fromJSON(file.path(HERE, 'results/scope-values.json'), simplifyVector = FALSE)
SF <- if (file.exists(file.path(HERE, 'results/scope-functions.json'))) fromJSON(file.path(HERE, 'results/scope-functions.json'), simplifyVector = FALSE) else list()
args <- commandArgs(trailingOnly = TRUE); FAM <- suppressWarnings(as.integer(args)); FAM <- FAM[!is.na(FAM)]; if (!length(FAM)) FAM <- c(1:8, 10)
NSIM <- 20000L; SEED <- 20261122L
mcse <- function(p, n) sqrt(p * (1 - p) / n)
rows <- list()
add <- function(family, design_id, description, quantity, scope_value, simulated, n_sim, target = NA, alpha = NA, nominal = NA, exact = NA, note = '') {
  se <- if (n_sim > 0) mcse(simulated, n_sim) else 0
  primary <- if (!is.na(exact)) exact else simulated; pse <- if (!is.na(exact)) 0 else se
  ok <- switch(quantity,
    power = (abs(primary - scope_value) <= 3 * pse + 0.010) && (is.na(target) || primary >= target - 3 * pse - 0.010),
    type1 = primary <= alpha + 3 * pse + 0.003,
    coverage = primary >= nominal - 3 * pse - 0.010,
    width_attainment = NA, identity = isTRUE(all.equal(primary, scope_value)), NA)
  if (!is.na(exact)) note <- paste0('independent exact value ', formatC(exact, digits = 4, format = 'f'), if (n_sim > 0) ' (criterion applied to it; simulation shown)' else ' (no simulation)', if (nzchar(note)) paste0('; ', note) else '')
  rows[[length(rows) + 1]] <<- data.frame(study = 'q', family = family, design_id = design_id, description = description, quantity = quantity, scope_value = scope_value,
    simulated = if (n_sim > 0) simulated else exact, mcse = se, n_sim = n_sim, criterion_met = ok, exact_value = exact, target = target, note = note, stringsAsFactors = FALSE)
  cat(sprintf('%-44s %-16s scope %.4f  sim %.4f (se %.4f)%s  %s\n', design_id, quantity, scope_value, if (n_sim > 0) simulated else exact, se, if (!is.na(exact)) sprintf('  exact %.6f', exact) else '', if (is.na(ok)) '' else if (ok) 'ok' else 'OUTSIDE'))
  flush.console()
}
num <- function(x) as.numeric(x)
big <- function(x) formatC(x, big.mark = ',', format = 'd')                       # whole numbers in labels, with thousands separators
big1 <- function(x) formatC(x, big.mark = ',', format = 'f', digits = 1)        # one decimal
fget <- function(id, pat) { m <- regmatches(SV[[id]]$formula, regexpr(pat, SV[[id]]$formula, perl = TRUE)); if (length(m)) m else NA }
rowcor <- function(X, Y) { X <- X - rowMeans(X); Y <- Y - rowMeans(Y); rowSums(X * Y) / sqrt(rowSums(X * X) * rowSums(Y * Y)) }

## ---- 1. Pearson correlation, Autonomous: Fisher z test -------------------------------------------------------------------------
if (1 %in% FAM) {
  fam <- 'Pearson correlation (Fisher z test)'
  des <- list(list(id = 'q1a-corr-fda-default', sided = 1), list(id = 'q1b-corr-fda-0.90-vs-0.80', sided = 1), list(id = 'q1c-corr-cap-default', sided = 2), list(id = 'q1d-corr-fda-rhoref-0.90', sided = 1))
  k <- 0
  for (d in des) { k <- k + 1; v <- SV[[d$id]]; s <- v$scalars
    rho1 <- num(v$inputs$rhoTarget); rho0 <- num(v$inputs$rhoThreshold); alpha <- num(s$alpha); power <- 1 - num(s$beta); rref <- if (!is.null(v$inputs$rhoRef)) num(v$inputs$rhoRef) else 1
    a1 <- rho1 * sqrt(rref); a0 <- rho0 * sqrt(rref)                       # the correlations the study observes (attenuated when rho_ref < 1)
    zc <- if (d$sided == 1) qnorm(1 - alpha) else qnorm(1 - alpha / 2)
    n_formula <- ((zc + qnorm(power)) / (atanh(a1) - atanh(a0)))^2 + 3; n <- ceiling(n_formula - 1e-9)
    planned <- pnorm((atanh(a1) - atanh(a0)) * sqrt(n - 3) - zc)          # SCOPE's own formula at the whole-number count (checked against the page in scope_functions.js)
    sim <- function(rho_true, seed) { set.seed(seed)
      if (rref < 1) { Tt <- matrix(rnorm(NSIM * n), NSIM); X <- rho_true * Tt + sqrt(1 - rho_true^2) * matrix(rnorm(NSIM * n), NSIM); Y <- Tt + sqrt((1 - rref) / rref) * matrix(rnorm(NSIM * n), NSIM) }
      else { X <- matrix(rnorm(NSIM * n), NSIM); Y <- rho_true * X + sqrt(1 - rho_true^2) * matrix(rnorm(NSIM * n), NSIM) }
      z <- (atanh(rowcor(X, Y)) - atanh(a0)) * sqrt(n - 3); if (d$sided == 1) mean(z > zc) else mean(abs(z) > zc) }
    lab <- sprintf('rho %.2f vs %.2f, %s alpha %.3f, n = %d (formula %.2f)%s', rho1, rho0, if (d$sided == 1) 'one-sided' else 'two-sided', alpha, n, n_formula, if (rref < 1) sprintf(', reference reliability %.2f', rref) else '')
    add(fam, d$id, lab, 'power', planned, sim(rho1, SEED + 100 + k), NSIM, target = power, note = sprintf('SCOPE formula count %.3f on the page: %.3f', n_formula, num(s$nTpPerClass)))
    add(fam, d$id, lab, 'type1', alpha, sim(rho0, SEED + 150 + k), NSIM, alpha = alpha) }
}

## ---- 2. Continuous binned: exact limits of agreement (FDA) and the mean-bias t interval (CAP) -------------------------------------
# The exact tolerance factor k = t'_{1 - a1}(n - 1, z_g sqrt(n)) / sqrt(n). R's qt(ncp =) switches to an approximation above a noncentrality
# of 37.62 (?pt: 'for ncp > 37.62 ... an approximation'), which put k about 0.0015 too high at n near 380 (size 0.0120 at a level of 0.0125):
# above that noncentrality the quantile is the root of the noncentral t distribution function written as one integral over the chi-square
# (P(T <= t) = int Phi(t sqrt(x / nu) - delta) dchisq(x, nu) dx), exact to the integration tolerance (#694).
pnt_exact <- function(t, nu, delta) integrate(function(x) pnorm(t * sqrt(x / nu) - delta) * dchisq(x, nu), qchisq(1e-15, nu), qchisq(1 - 1e-15, nu), rel.tol = 1e-13, subdivisions = 5000L)$value
qnt_exact <- function(p, nu, delta) if (delta <= 37.62) qt(p, nu, ncp = delta) else uniroot(function(t) pnt_exact(t, nu, delta) - p, c(delta, delta + 12), tol = 1e-12)$root
loa_k <- function(n, zg, a1) qnt_exact(1 - a1, n - 1, zg * sqrt(n)) / sqrt(n)
loa_exact <- function(n, D, mu, sig, zg, a1) { k <- loa_k(n, zg, a1); nu <- n - 1
  f <- function(q) { s <- sig * sqrt(q / nu); pmax(0, pnorm((D - mu - k * s) / (sig / sqrt(n))) - pnorm((-D - mu + k * s) / (sig / sqrt(n)))) * dchisq(q, nu) }
  qhi <- nu * (D / (k * sig))^2; integrate(f, 0, min(qhi, qchisq(1 - 1e-13, nu)), rel.tol = 1e-10, subdivisions = 2000L)$value }
loa_sim <- function(n, D, mu, sig, zg, a1, seed) { set.seed(seed); k <- loa_k(n, zg, a1); X <- matrix(rnorm(NSIM * n, mu, sig), NSIM); m <- rowMeans(X); s <- sqrt(rowSums((X - m)^2) / (n - 1)); mean(m + k * s < D & m - k * s > -D) }
if (2 %in% FAM) {
  fam <- 'Limits of agreement (exact, binned continuous)'; k <- 0
  for (id in c('q2a-loa-fda-default', 'q2b-loa-fda-sigma4-power80', 'q2c-loa-fda-mu0-tol8')) { k <- k + 1; v <- SV[[id]]; s <- v$scalars; b <- v$obj$perBinBreakdown[[1]]
    n <- num(b$nMin_raw); sig <- num(b$sigma); D <- num(b$tol); mu <- num(v$inputs$mu_d); gam <- num(v$inputs$gamma); zg <- qnorm(1 - gam / 2); nb <- length(v$obj$perBinBreakdown); a1 <- num(s$alpha) / nb; power <- 1 - num(s$beta)
    printed <- num(sub('power ', '', fget(id, 'power [0-9.]+(?= at n = )')))
    ex <- loa_exact(n, D, mu, sig, zg, a1); exm1 <- loa_exact(n - 1, D, mu, sig, zg, a1)
    lab <- sprintf('mean %.0f, SD %.0f, tolerance %.0f, each limit at one-sided %.4f, n = %d per bin', mu, sig, D, a1, n)
    add(fam, id, lab, 'power', printed, loa_sim(n, D, mu, sig, zg, a1, SEED + 200 + k), NSIM, target = power, exact = ex, note = sprintf('exact power with one case fewer (%d): %.4f (%s the target %.2f)', n - 1, exm1, if (exm1 < power) 'below' else 'NOT below', power))
    muB <- D - zg * sig; sigB <- (D - mu) / zg       # null boundaries: the upper true limit of agreement equals the tolerance
    add(fam, id, paste0(lab, '; null boundary by a shifted mean (', formatC(muB, digits = 3, format = 'f'), ')'), 'type1', a1, loa_sim(n, D, muB, sig, zg, a1, SEED + 230 + k), NSIM, alpha = a1, exact = loa_exact(n, D, muB, sig, zg, a1))
    add(fam, id, paste0(lab, '; null boundary by a larger SD (', formatC(sigB, digits = 3, format = 'f'), ')'), 'type1', a1, loa_sim(n, D, mu, sigB, zg, a1, SEED + 260 + k), NSIM, alpha = a1, exact = loa_exact(n, D, mu, sigB, zg, a1)) }
  fam <- 'Mean difference t interval (binned continuous, CAP-style)'; k <- 0
  for (id in c('q2d-bias-cap-default', 'q2e-bias-cap-sigma5-W1.5')) { k <- k + 1; v <- SV[[id]]; b <- v$obj$perBinBreakdown[[1]]; n <- num(b$nMin_raw); sig <- num(b$sigma); W <- num(b$tol); nb <- length(v$obj$perBinBreakdown)
    lev <- 1 - (1 - num(v$inputs$reportedCiLevel)) / nb; tq <- qt(1 - (1 - lev) / 2, n - 1)
    stopifnot(tq * sig / sqrt(n) <= W, qt(1 - (1 - lev) / 2, n - 2) * sig / sqrt(n - 1) > W)   # n is the smallest count with half-width <= W at the anticipated SD
    set.seed(SEED + 280 + k); X <- matrix(rnorm(NSIM * n, 0.7, sig), NSIM); m <- rowMeans(X); sd_ <- sqrt(rowSums((X - m)^2) / (n - 1)); hw <- tq * sd_ / sqrt(n)
    lab <- sprintf('SD %.0f, half-width %.1f, %.1f%% interval per bin, n = %d per bin', sig, W, 100 * lev, n)
    add(fam, id, lab, 'coverage', lev, mean(abs(m - 0.7) <= hw), NSIM, nominal = lev, exact = lev, note = 'the t interval is exact for normal differences')
    add(fam, id, lab, 'width_attainment', NA, mean(hw <= W), NSIM, exact = pchisq((n - 1) * (W * sqrt(n) / (tq * sig))^2, n - 1), note = 'probability that the realized half-width is at most W (SCOPE makes no claim on it)') }
}

## ---- 3. Reader study of a continuous output, claim on the correlation with the reference: two correlated correlations ----------------
mrr_h <- function(ru, ra, rx) { rb2 <- (ru^2 + ra^2) / 2; f <- pmin(1, (1 - rx) / (2 * (1 - rb2))); (1 - f * rb2) / (1 - rb2) }
gen_readers <- function(n, J, ru, ra, w1, w2, wa = 0) {   # ra: vector of length J (reader-specific aided correlations); returns Y (n) and n x J matrices U, A
  # residual of a reading = sqrt(w1) C (case factor, all readings) + sqrt(w2) R_j (reader-by-case factor, both readings of reader j)
  #   + sqrt(wa) G (aided readings only, shared by all readers: the error of the AI output every reader sees) + independent noise
  Y <- rnorm(n); C <- rnorm(n); R <- matrix(rnorm(n * J), n); G <- rnorm(n)
  EU <- sqrt(w1) * C + sqrt(w2) * R + sqrt(1 - w1 - w2) * matrix(rnorm(n * J), n); EA <- sqrt(w1) * C + sqrt(w2) * R + sqrt(wa) * G + sqrt(1 - w1 - w2 - wa) * matrix(rnorm(n * J), n)
  list(Y = Y, U = ru * Y + sqrt(1 - ru^2) * EU, A = sweep(EA, 2, sqrt(1 - ra^2), `*`) + outer(Y, ra)) }
or_stats <- function(g) {   # Fisher z of every reader-condition correlation with the reference, and their influence-function covariance matrix
  n <- length(g$Y); V <- cbind(g$A, g$U); J <- ncol(g$A); y <- (g$Y - mean(g$Y)) / sqrt(mean((g$Y - mean(g$Y))^2)); Vs <- scale(V) * sqrt(n / (n - 1))
  r <- colMeans(y * Vs); IF <- (y * Vs - 0.5 * sweep(Vs^2 + y^2, 2, r, `*`)); IFz <- sweep(IF, 2, 1 - r^2, `/`); S <- crossprod(sweep(IFz, 2, colMeans(IFz))) / (n - 1) / n
  z <- atanh(r); d <- z[1:J] - z[(J + 1):(2 * J)]; list(d = d, S = S, J = J) }
or_test <- function(st, alpha2 = 0.05) { J <- st$J; d <- st$d; S <- st$S; dbar <- mean(d); L <- c(rep(1 / J, J), rep(-1 / J, J))
  zfix <- dbar / sqrt(drop(t(L) %*% S %*% L))                                   # fixed readers: z test of the mean difference with its estimated variance (not used by a design of this study)
  ia <- 1:J; iu <- (J + 1):(2 * J); off <- row(matrix(0, J, J)) != col(matrix(0, J, J))
  cov2 <- (mean(S[ia, ia][off]) + mean(S[iu, iu][off])) / 2; cov3 <- mean(S[ia, iu][off]); msTR <- sum((d - dbar)^2) / (2 * (J - 1)); den <- msTR + J * max(cov2 - cov3, 0)
  Fst <- J * dbar^2 / (2 * den); ddf <- (J - 1) * den^2 / msTR^2
  c(fixed = abs(zfix) > qnorm(1 - alpha2 / 2), random = Fst > qf(1 - alpha2, 1, ddf)) }
if (3 %in% FAM) {
  fam <- 'Reader study, correlation (Meng-Rosenthal-Rubin; OR model on Fisher z)'
  ru <- 0.85; ra <- 0.90; rx <- 0.80; dz <- atanh(ra) - atanh(ru); wsum <- (rx - ra * ru) / sqrt((1 - ra^2) * (1 - ru^2)); w1 <- w2 <- wsum / 2; J <- 6; cvR <- 0.40
  wa <- 0.80   # share of an aided reading's residual that all readers share (the error of the AI output every reader sees); protocol, family 3
  if (!is.null(SF$q3a)) {   # (a) one reader, exactly as the formula states
    n1 <- ceiling(num(SF$q3a$N_formula) - 1e-9); planned <- num(SF$q3a$power_at_n)
    one <- function(ra_true, seed) { set.seed(seed); Sg <- matrix(c(1, ra_true, ru, ra_true, 1, rx, ru, rx, 1), 3); Lc <- chol(Sg); rej <- logical(NSIM)
      for (b in seq(1, NSIM, by = 2000)) { idx <- b:min(NSIM, b + 1999); m <- length(idx); Z <- array(rnorm(m * n1 * 3), c(m * n1, 3)) %*% Lc
        Y <- matrix(Z[, 1], m); A <- matrix(Z[, 2], m); U <- matrix(Z[, 3], m); rya <- rowcor(Y, A); ryu <- rowcor(Y, U); rau <- rowcor(A, U)
        zst <- (atanh(rya) - atanh(ryu)) * sqrt((n1 - 3) / (2 * (1 - rau) * mrr_h(ryu, rya, rau))); rej[idx] <- abs(zst) > qnorm(0.975) }
      mean(rej) }
    lab <- sprintf('one reader: r 0.85 to 0.90, aided-unaided correlation 0.80, two-sided alpha 0.05, n = %d', n1)
    add(fam, 'q3a-one-reader-mrr', lab, 'power', planned, one(ra, SEED + 301), NSIM, target = 0.90, note = sprintf('SCOPE correlated-correlations formula with J = 1: N = %.2f', num(SF$q3a$N_formula)))
    add(fam, 'q3a-one-reader-mrr', lab, 'type1', 0.05, one(ru, SEED + 302), NSIM, alpha = 0.05, note = 'two-sided total; null: both correlations 0.85') }
  calfile <- file.path(HERE, 'results/reader-corr-calibration.json')
  if (!file.exists(calfile) || 'calibrate' %in% args) {   # calibration: the inter-reader correlation of the readers' Fisher z differences under this generator
    set.seed(SEED + 310); nc <- 240; Dm <- matrix(NA_real_, NSIM, J); Vd <- numeric(NSIM)
    for (i in 1:NSIM) { st <- or_stats(gen_readers(nc, J, ru, rep(ra, J), w1, w2, wa)); Dm[i, ] <- st$d; Vd[i] <- mean(diag(cbind(diag(J), -diag(J)) %*% st$S %*% t(cbind(diag(J), -diag(J))))) }
    Cm <- cor(Dm); rho_reader <- mean(Cm[row(Cm) != col(Cm)]); vard <- mean(apply(Dm, 2, var))
    cal <- list(n = nc, J = J, n_sim = NSIM, rho_reader = rho_reader, rho_reader_se = sd(Cm[row(Cm) < col(Cm)]) / sqrt(J * (J - 1) / 2), var_d_times_n_minus_3 = vard * (nc - 3), mrr_factor = 2 * (1 - rx) * mrr_h(ru, ra, rx),
      mean_estimated_var_d_times_n_minus_3 = mean(Vd) * (nc - 3), w1 = w1, w2 = w2, wa = wa, corr_AA = ra^2 + (1 - ra^2) * (w1 + wa), corr_UU = ru^2 + (1 - ru^2) * w1, corr_AU_other = ra * ru + sqrt((1 - ra^2) * (1 - ru^2)) * w1, mean_d = mean(Dm), dz = dz)
    write_json(cal, calfile, auto_unbox = TRUE, digits = 8, pretty = TRUE); cat('calibration:', toJSON(cal, auto_unbox = TRUE, digits = 5), '\n') }
  cal <- fromJSON(calfile)
  if (!is.null(SF$q3b) && !is.null(SF$q3c)) {
    runJ <- function(n, kind, null, seed) { set.seed(seed); rej <- 0L
      for (i in 1:NSIM) { raj <- if (kind == 'random') tanh(atanh(ru) + rnorm(J, if (null) 0 else dz, cvR * dz)) else rep(if (null) ru else ra, J)
        rej <- rej + or_test(or_stats(gen_readers(n, J, ru, raj, w1, w2, wa)))[[kind]] }
      rej / NSIM }
    nb <- num(SF$q3b$N_eval); nc_ <- num(SF$q3c$N_eval)
    labb <- sprintf('6 random readers, reader-benefit CV 0.40, inter-reader correlation %.3f (measured for the generator), n = %d evaluable cases (count set by the exact power of the planned test)', num(SF$q3b$rho_reader), nb)
    add(fam, 'q3b-six-random-readers-exact', labb, 'power', num(SF$q3b$power_exact_at_n), runJ(nb, 'random', FALSE, SEED + 324), NSIM, target = 0.90, note = sprintf('calibrated inter-reader correlation %.4f; the Hillis approximation gives %.4f at this count', cal$rho_reader, num(SF$q3b$power_hillis_at_n)))
    add(fam, 'q3b-six-random-readers-exact', labb, 'type1', 0.05, runJ(nb, 'random', TRUE, SEED + 325), NSIM, alpha = 0.05, note = sprintf('two-sided total; mean benefit 0, the same reader spread; SCOPE prints a model-based false-positive rate of %.4f at this count', num(SF$q3b$size_at_n)))
    labc <- sprintf('6 random readers, reader-benefit CV 0.40, inter-reader correlation %.3f (measured for the generator), n = %d evaluable cases (count of the Hillis approximation)', num(SF$q3c$rho_reader), nc_)
    add(fam, 'q3c-six-random-readers-hillis', labc, 'power', num(SF$q3c$power_exact_at_n), runJ(nc_, 'random', FALSE, SEED + 322), NSIM, note = sprintf('SCOPE states: the exact power of the planned test that SCOPE prints at the count of the approximation (the approximation itself gives %.4f); no target applies, because the approximation does not plan the exact power', num(SF$q3c$power_hillis_at_n)))
    add(fam, 'q3c-six-random-readers-hillis', labc, 'type1', 0.05, runJ(nc_, 'random', TRUE, SEED + 323), NSIM, alpha = 0.05, note = sprintf('two-sided total; mean benefit 0, the same reader spread; SCOPE prints a model-based false-positive rate of %.4f at this count', num(SF$q3c$size_at_n))) }
}

## ---- 4. Selective prediction: claims on the cases the AI answers, sized for the whole design ------------------------------------------------
# A rule is list(p0, p1, alpha, test = 'exact' | 'score') (a one-sided binomial rule) or list(step = N) (a tolerance statement, available from N covered cases).
cp_crit <- function(n, p0, a) { c <- qbinom(1 - a, n, p0) + 1; while (c <= n && pbinom(c - 1, n, p0, lower.tail = FALSE) > a) c <- c + 1; while (c > 0 && pbinom(c - 2, n, p0, lower.tail = FALSE) <= a) c <- c - 1; c }   # smallest c with P(X >= c | p0) <= a
cp_rej <- function(n, p0, a, p) { c <- cp_crit(n, p0, a); if (c > n) 0 else pbinom(c - 1, n, p, lower.tail = FALSE) }
cp_crit_v <- function(m, p0, a) {   # the same critical value for a vector of counts m
  c <- qbinom(1 - a, m, p0) + 1
  repeat { up <- (c <= m) & (pbinom(c - 1, m, p0, lower.tail = FALSE) > a); if (!any(up)) break; c[up] <- c[up] + 1 }
  repeat { dn <- (c > 0) & (pbinom(c - 2, m, p0, lower.tail = FALSE) <= a); if (!any(dn)) break; c[dn] <- c[dn] - 1 }
  c }
rule_pw <- function(rule, m, p) {   # P(the claim is met | m covered cases, true value p); m a vector; no covered case, no claim
  if (!is.null(rule$step)) return(as.numeric(m >= ceiling(num(rule$step) - 1e-9)))
  p0 <- num(rule$p0); a <- num(rule$alpha)
  cr <- if (identical(rule$test, 'score')) ceiling(m * p0 + qnorm(1 - a) * sqrt(m * p0 * (1 - p0)) - 1e-9) else cp_crit_v(m, p0, a)
  ifelse(m < 1 | cr > m, 0, pbinom(cr - 1, m, p, lower.tail = FALSE)) }
pw_env <- new.env()
pw_tab <- function(rule, p, mmax) {   # the conditional power for m = 0..mmax, kept so that a search over totals does not recompute it
  key <- paste(toJSON(rule, auto_unbox = TRUE, digits = 15), format(p, digits = 15)); t <- pw_env[[key]]
  if (is.null(t) || length(t) < mmax + 1) { t <- rule_pw(rule, 0:max(mmax, 2 * length(t)), p); pw_env[[key]] <- t }
  t[1:(mmax + 1)] }
claim_counts <- function(cl, T, ch) sapply(cl$comps, function(c) { x <- num(c$b) * (T - ch); if (isTRUE(c$ceil)) ceiling(x - 1e-9) else floor(x + 1e-9) })
claim_ps <- function(cl) sapply(cl$comps, function(c) num(c$p))
count_pmf <- function(ns, ps) {   # the distribution of a sum of independent Binomial(ns[j], ps[j]) counts, on 0..sum(ns), in full (no truncation)
  key <- round(ps * 1e12); pmf <- 1
  for (k in unique(key)) { n <- sum(ns[key == k]); p <- ps[key == k][1]; d <- dbinom(0:n, n, p)
    pmf <- if (length(pmf) == 1) pmf * d else { out <- numeric(length(pmf) + n); for (i in seq_along(pmf)) if (pmf[i] > 0) out[i:(i + n)] <- out[i:(i + n)] + pmf[i] * d; out } }
  pmf }
claim_prob <- function(cl, T, ch, p) { w <- count_pmf(claim_counts(cl, T, ch), claim_ps(cl)); sum(w * pw_tab(cl$rule, p, length(w) - 1)) }
claim_sim <- function(cl, T, ch, p, seed, shares = NULL) {   # 20,000 studies: coverage (and class membership under natural sampling) case by case, outcomes, then the named analysis
  set.seed(seed); ns <- claim_counts(cl, T, ch); ps <- claim_ps(cl); M <- integer(NSIM)
  for (j in seq_along(ns)) { if (!is.null(shares)) { nj <- rbinom(NSIM, ns[j], shares[j]); M <- M + rbinom(NSIM, nj, ps[j] / shares[j]) } else M <- M + rbinom(NSIM, ns[j], ps[j]) }
  r <- cl$rule
  if (!is.null(r$step)) return(list(rate = mean(M >= ceiling(num(r$step) - 1e-9)), M = M))
  X <- rbinom(NSIM, M, p); p0 <- num(r$p0); a <- num(r$alpha)
  ok <- if (identical(r$test, 'score')) (M >= 1) & ((X - M * p0) >= qnorm(1 - a) * sqrt(M * p0 * (1 - p0)) - 1e-9)   # the score (Wilson) one-sided rule
        else (M >= 1) & (X >= 1) & (suppressWarnings(qbeta(a, pmax(X, 1), M - X + 1)) >= p0)                               # the Clopper-Pearson lower limit at level 1 - a is at least p0
  list(rate = mean(ok), M = M) }
rule_lab <- function(r) if (!is.null(r$step)) sprintf('tolerance statement available from %d covered cases', ceiling(num(r$step) - 1e-9)) else sprintf('%s rule, %.3f against %.3f, one-sided %.4f', if (identical(r$test, 'score')) 'score' else 'exact', num(r$p1), num(r$p0), num(r$alpha))
if (4 %in% FAM) {
  fam <- 'Selective prediction (claims on the cases the AI answers)'
  # (i) the rule at a fixed covered count: the conditional counts SCOPE prints for reference
  k <- 0
  for (id in c('q4a-sp-one-row', 'q4b-sp-two-rows', 'q4c-sp-two-rows-fda-power90')) { k <- k + 1; v <- SV[[id]]; sp <- v$obj[['_v9335_sp']]; cl <- sp$claims[[1]]; r0 <- v$obj$per_row_cp_by_idx[[num(cl$row) + 1]]
    Ncov <- num(r0$N_hoeffding); A <- num(cl$rule$p1); lb <- num(cl$rule$p0); dl <- num(cl$rule$alpha); power <- num(sp$power); K <- num(v$scalars$cp_K_active)
    pw <- sapply(1:Ncov, function(n) cp_rej(n, lb, dl, A)); first <- which(pw >= power - 1e-12)[1]
    sfk <- c('one_row_power80', 'two_rows_power80', 'two_rows_power90')[k]; sc <- if (!is.null(SF$q4)) SF$q4[[sfk]] else NULL; stopifnot(is.null(sc) || num(sc$n) == Ncov)
    lab <- sprintf('the rule at a fixed covered count: accuracy %.3f against %.3f, one-sided %.4f (%d row%s with coverage below 1), %d covered cases', A, lb, dl, K, if (K > 1) 's' else '', Ncov)
    add(fam, paste0(id, '-conditional'), lab, 'power', if (is.null(sc)) num(r0$wd$powerAtCond) else num(sc$power), NA, 0, target = power, exact = pw[Ncov], note = sprintf('critical value %d of %d; first count that reaches the target among all counts from 1: %d (SCOPE: %d)', cp_crit(Ncov, lb, dl), Ncov, first, Ncov))
    add(fam, paste0(id, '-conditional'), lab, 'type1', dl, NA, 0, alpha = dl, exact = cp_rej(Ncov, lb, dl, lb), note = if (is.null(sc)) '' else sprintf('SCOPE reports size %.4f and critical value %d', num(sc$size), num(sc$c))) }
  # (ii) whole design: every claim on covered cases at the counts of SCOPE's Total
  SPD <- list(list(id = 'q4a-sp-one-row', lab = 'CAP-style, one row with coverage 0.80, enriched sampling'), list(id = 'q4b-sp-two-rows', lab = 'CAP-style, both rows at coverage 0.80, enriched sampling'),
    list(id = 'q4c-sp-two-rows-fda-power90', lab = 'FDA-style, both rows at coverage 0.80, enriched sampling'), list(id = 'q4d-sp-natural-cap-0.1-0.9', lab = 'CAP-style, natural sampling with class shares 0.1 and 0.9, both rows at coverage 0.80'),
    list(id = 'q4e-sp-natural-fda-0.3-0.7', lab = 'FDA-style, natural sampling with class shares 0.3 and 0.7, both rows at coverage 0.80'), list(id = 'q4f-sp-fda-margin-0.02', lab = 'FDA-style, margin 0.02, both rows at coverage 0.80, enriched sampling'),
    list(id = 'q4g-sp-cap-lower-limit', lab = 'CAP-style lower-limit target (exact rule), both rows at coverage 0.80, accuracy floor 0.90, coverage half-width 0.10'),
    list(id = 'q4h-sp-binned-tolerance', lab = 'continuous output in two ranges, CAP-style, both rows at coverage 0.80, coverage half-width 0.05'), list(id = 'q4i-sp-binned-default-precision', lab = 'continuous output in two ranges, CAP-style, both rows at coverage 0.80, coverage half-width 0.03'),
    list(id = 'q4o-sp-expected-drift-sesp-fda', rid = 'q4o-sp-drift-check-sesp-fda', lab = 'FDA-style periodic drift check (Detect), both rows at coverage 0.80, accuracy floor 0.90, coverage half-width 0.10, enriched sampling'))
  whole <- list(); dk <- 0
  for (d in SPD) { dk <- dk + 1; v <- SV[[d$id]]; if (is.null(v)) next; sp <- v$obj[['_v9335_sp']]; if (is.null(sp) || !identical(sp$status, 'ok')) { cat(d$id, 'no whole-design record\n'); next }
    T <- num(sp$total); ch <- num(sp$ch); power <- num(sp$power); rws <- v$obj$per_row_cp_by_idx; ck <- 0; seen <- character(0)
    allcl <- c(lapply(sp$claims, function(c) c(c, list(grp = 'covered'))), lapply(sp$primaryClaims, function(c) c(c, list(grp = 'primary'))))
    for (ci in seq_along(allcl)) { cl <- allcl[[ci]]; ns <- claim_counts(cl, T, ch); ps <- claim_ps(cl); row <- num(cl$row) + 1
      sig <- paste(cl$kind, toJSON(cl$rule, auto_unbox = TRUE, digits = 12), paste(ns, collapse = ','), paste(signif(ps, 12), collapse = ','))
      if (sig %in% seen) next   # rows with the same rule and the same counts are reported once
      seen <- c(seen, sig); ck <- ck + 1; r <- cl$rule; rw <- rws[[row]]; wd <- rw$wd
      natural <- identical(cl$model, 'natural'); shares <- if (natural) num(wd$share) else NULL
      drift <- identical(sp$primaryFamily, 'drift') && cl$grp == 'primary'   # the drift check: the rule counts misses (null 1 - Se, drifted 1 - Se + drift)
      what <- if (drift) switch(cl$kind, 'primary-positive' = 'drift check, misses among the covered cases of the class (sensitivity)', 'primary-negative' = 'drift check, misses among the covered cases of the other class (specificity)', cl$kind)
              else switch(cl$kind, 'covered-accuracy' = if (!is.null(r$step)) 'tolerance count on covered cases' else 'covered-case accuracy claim', 'primary-positive' = 'primary claim, sensitivity on the covered cases of the class', 'primary-negative' = 'primary claim, specificity on the covered cases of the other class(es)', cl$kind)
      cnt <- if (natural) sprintf('evaluable cohort %s, each case in the row with probability %.2f and answered by the AI with probability %.2f (expected %s covered)', big(ns[1]), shares, ps[1] / shares, big1(ns[1] * ps[1]))
             else sprintf('%s evaluable cases, each answered by the AI with probability %s (expected %s covered)', paste(big(ns), collapse = ' + '), paste(sprintf('%.2f', ps), collapse = ' / '), big1(sum(ns * ps)))
      lab <- sprintf('%s; Total %s; %s, row %d: %s; %s', d$lab, formatC(T, big.mark = ',', format = 'd'), what, row, cnt, if (drift) sprintf('exact binomial test of the miss rate, validated %.3f against drifted %.3f, one-sided %.4f', num(r$p0), num(r$p1), num(r$alpha)) else rule_lab(r))
      stated <- if (cl$grp == 'covered') num(wd$powerAtTotal) else { pr <- Filter(function(x) num(x$row) == num(cl$row) && identical(x$kind, cl$kind), sp$primaryRows); if (length(pr)) num(pr[[1]]$power) else NA }
      p1 <- if (is.null(r$step)) num(r$p1) else NA; p0 <- if (is.null(r$step)) num(r$p0) else NA
      ex1 <- claim_prob(cl, T, ch, p1); s1 <- claim_sim(cl, T, ch, p1, SEED + 4000 + 100 * dk + 2 * ck, shares)
      did <- sprintf('%s-%s-row%d', if (!is.null(d$rid)) d$rid else d$id, sub('covered-accuracy', if (!is.null(r$step)) 'tolerance' else 'accuracy', cl$kind), row)   # rid: the result id where it differs from the reading id
      add(fam, did, lab, 'power', stated, s1$rate, NSIM, target = power, exact = ex1, note = sprintf('whole design; exact enumeration over the covered count; |exact - SCOPE| = %.1e', abs(ex1 - stated)))
      if (is.null(r$step)) { ex0 <- claim_prob(cl, T, ch, p0); s0 <- claim_sim(cl, T, ch, p0, SEED + 4000 + 100 * dk + 2 * ck + 1, shares)
        add(fam, did, lab, 'type1', num(r$alpha), s0$rate, NSIM, alpha = num(r$alpha), exact = ex0, note = if (drift) sprintf('whole design; no drift (miss rate at its validated value); SCOPE prints a whole-design false-alarm probability of %.4f', num(sp$primarySize)) else 'whole design; the true value at the null value of the rule')
      } else {   # the tolerance bound in the studies in which it is available: the largest of the M covered values covers at least A_target of the population
        A <- num(rw$A_target); conf <- num(v$scalars$trial_conf); Nt <- ceiling(num(r$step) - 1e-9); w <- count_pmf(ns, ps); m <- 0:(length(w) - 1); av <- m >= Nt
        exc <- sum(w[av] * (1 - A^m[av])) / sum(w[av]); set.seed(SEED + 4000 + 100 * dk + 2 * ck + 1); Ms <- s1$M[s1$M >= Nt]; simc <- mean(rbeta(length(Ms), Ms, 1) >= A)
        add(fam, did, paste0(lab, '; the bound in the studies in which it is available'), 'coverage', conf, simc, length(Ms), nominal = conf, exact = exc, note = sprintf('the largest of the covered values is an upper bound for the %.2f quantile; conditional on at least %d covered cases', A, Nt)) }
      # is a smaller count enough? (a) the row alone: every smaller row count (cohort under natural sampling) from 1
      solo <- NA; solo_n <- NA; maxbelow <- NA
      if (cl$grp == 'covered' && !is.null(wd$n)) { solo_n <- num(wd$n); pr1 <- ps[1]; tab <- pw_tab(r, p1, solo_n)
        pb <- sapply(1:(solo_n - 1), function(n) sum(dbinom(0:n, n, pr1) * tab[1:(n + 1)])); maxbelow <- max(pb); solo <- all(pb < power - 1e-12) && (sum(dbinom(0:solo_n, solo_n, pr1) * tab[1:(solo_n + 1)]) >= power - 1e-12) }
      whole[[length(whole) + 1]] <- data.frame(design_id = if (!is.null(d$rid)) d$rid else d$id, claim = cl$kind, row = row, model = if (natural) 'natural' else 'quota', total = T, counts = paste(ns, collapse = '+'), retention = paste(signif(ps, 10), collapse = '/'), expected_covered = sum(ns * ps),
        target = power, scope_probability = stated, exact_probability = ex1, abs_diff = abs(ex1 - stated), simulated = s1$rate, mcse = mcse(s1$rate, NSIM),
        exact_type1 = if (is.null(r$step)) ex0 else NA, level = if (is.null(r$step)) num(r$alpha) else NA, conditional_count = if (cl$grp == 'covered') num(rw$N_hoeffding) else NA,
        row_requirement_alone = solo_n, largest_probability_at_a_smaller_row_count = maxbelow, row_requirement_is_smallest = solo, stringsAsFactors = FALSE) }
    # (b) the Total: every whole Total from the larger of the other requirements (primary at the expected covered count, coverage-rate precision) to Total - 1
    lowT <- max(num(sp$primaryExpectedTotal), num(sp$moeTotal), 1); passes <- integer(0)
    if (lowT < T) for (Tt in lowT:(T - 1)) { okall <- TRUE; for (cl in allcl) { r <- cl$rule; if (claim_prob(cl, Tt, ch, if (is.null(r$step)) num(r$p1) else NA) < power - 1e-12) { okall <- FALSE; break } }; if (okall) passes <- c(passes, Tt) }
    # for a primary claim averaged over the covered count: its largest probability at a smaller whole Total (the lowest over its endpoints at each Total)
    pcl <- if (identical(sp$primaryFamily, 'drift')) Filter(function(cl) cl$grp == 'primary', allcl) else list()
    mxp <- if (length(pcl) && lowT < T) max(sapply(lowT:(T - 1), function(Tt) min(sapply(pcl, function(cl) claim_prob(cl, Tt, ch, num(cl$rule$p1)))))) else NA
    whole[[length(whole) + 1]] <- data.frame(design_id = if (!is.null(d$rid)) d$rid else d$id, claim = 'TOTAL', row = NA, model = NA, total = T, counts = sprintf('%d..%d', lowT, T - 1), retention = NA, expected_covered = NA, target = power, scope_probability = NA, exact_probability = NA, abs_diff = NA, simulated = NA, mcse = NA,
      exact_type1 = NA, level = NA, conditional_count = NA, row_requirement_alone = NA, largest_probability_at_a_smaller_row_count = mxp, row_requirement_is_smallest = (length(passes) == 0), stringsAsFactors = FALSE)
    cat(sprintf('%s: Total %d; smaller whole Totals from %d that meet every claim: %s\n', d$id, T, lowT, if (length(passes)) paste(passes, collapse = ' ') else 'none')) }
  wh <- do.call(rbind, whole); write.csv(wh, file.path(HERE, 'results/selective-prediction-whole-design.csv'), row.names = FALSE); print(wh[, c('design_id', 'claim', 'row', 'total', 'counts', 'scope_probability', 'exact_probability', 'simulated', 'row_requirement_alone', 'row_requirement_is_smallest')])

  # (iii) primary claims on covered cases other than the binomial rules above.
  # (a) The FDA-style metric tests (balanced accuracy, MCC, F1) and the per-range test of a binned output, which SCOPE sizes for the whole design:
  #     the conditional power at every pair of covered counts by enumeration of every outcome table, averaged over the law of the counts.
  # (b) Primary claims that SCOPE plans at the expected covered count, at whole numbers: the AUROC test under enriched and natural sampling (simulated).
  # The periodic drift check of sensitivity and specificity, which SCOPE averages over the covered count, is checked with the claims of (ii).
  fm_restricted <- function(x1, n1, x2, n2, d0) { lo <- rep(max(0, -d0), length(x1)) + 1e-12; hi <- rep(min(1, 1 - d0), length(x1)) - 1e-12
    score <- function(p2) x1 / (p2 + d0) - (n1 - x1) / (1 - p2 - d0) + x2 / p2 - (n2 - x2) / (1 - p2)
    for (i in 1:60) { mid <- (lo + hi) / 2; s <- score(mid); up <- s > 0; lo[up] <- mid[up]; hi[!up] <- mid[!up] }
    p2 <- (lo + hi) / 2; cbind(p1 = p2 + d0, p2 = p2) }
  ba_reject <- function(x, y, nP, nN, J0, alpha) {   # x true positives of nP, y true negatives of nN (vectors allowed for all four); Farrington-Manning score test of Se - (1 - Sp) > J0
    r <- fm_restricted(x, nP, nN - y, nN, J0); z <- (x / nP - (nN - y) / nN - J0) / sqrt(r[, 'p1'] * (1 - r[, 'p1']) / nP + r[, 'p2'] * (1 - r[, 'p2']) / nN); rj <- z > qnorm(1 - alpha); rj[!is.finite(rj)] <- FALSE; rj }
  met_reject <- function(metric, tpC, fnC, fpC, tnC, M0, za, nat) {   # one-sided Wald test of MCC (Fisher z) or F1 (logit) > M0, delta-method SE at the observed table
    n <- tpC + fnC + fpC + tnC; nP <- tpC + fnC; nN <- fpC + tnC; pi <- nP / n; tp <- tpC / n; fn <- fnC / n; fp <- fpC / n; tn <- tnC / n; ah <- tpC / nP; bh <- tnC / nN
    if (metric == 'mcc') { m0 <- tp + fp; m1 <- tp + fn; m2 <- tn + fp; m3 <- tn + fn; ok <- m0 > 0 & m1 > 0 & m2 > 0 & m3 > 0; D <- sqrt(m0 * m1 * m2 * m3); M <- (tp * tn - fp * fn) / D; h <- M / 2
      g0 <- tn / D - h * (1 / m0 + 1 / m1); g1 <- -fn / D - h * (1 / m0 + 1 / m2); g2 <- -fp / D - h * (1 / m1 + 1 / m3); g3 <- tp / D - h * (1 / m2 + 1 / m3); ok <- ok & M > -1 }
    else { Dn <- 2 * tp + fp + fn; ok <- Dn > 0 & tp > 0; M <- 2 * tp / Dn; D2 <- Dn^2; g0 <- 2 * (fp + fn) / D2; g1 <- -2 * tp / D2; g2 <- g1; g3 <- 0 }
    perfect <- ok & M >= 1 - 1e-12
    if (nat) { mu <- g0 * tp + g1 * fp + g2 * fn + g3 * tn; V <- g0^2 * tp + g1^2 * fp + g2^2 * fn + g3^2 * tn - mu^2 } else { d1 <- g0 - g2; d2 <- g1 - g3; V <- pi * ah * (1 - ah) * d1^2 + (1 - pi) * bh * (1 - bh) * d2^2 }
    G <- function(m) if (metric == 'mcc') atanh(m) else log(m / (1 - m)); Gd <- if (metric == 'mcc') 1 / (1 - M^2) else 1 / (M * (1 - M))
    se <- sqrt(pmax(0, V) / n) * Gd
    rj <- perfect | (ok & !perfect & (G(M) - G(M0) > za * se)); rj[is.na(rj)] <- FALSE; rj }
  xwin <- function(n, p) { sd <- sqrt(n * p * (1 - p)) + 1; lo <- max(0, floor(n * p - 7 * sd)); hi <- min(n, ceiling(n * p + 7 * sd)); lo:hi }   # outcome window: outside it less than 1e-11
  met_cond <- function(R, k1, k2, p1, p2) {   # the claim's rejection probability at k1 covered positives and k2 covered negatives; p1 = P(positive called positive), p2 = P(negative called positive)
    if (k1 < 1 || k2 < 1) return(0); xs <- xwin(k1, p1); ys <- xwin(k2, p2); g <- expand.grid(x = xs, y = ys); w <- dbinom(g$x, k1, p1) * dbinom(g$y, k2, p2)
    rj <- if (R$fam == 'ba') ba_reject(g$x, k2 - g$y, k1, k2, R$d0, R$alpha) else met_reject(R$fam, g$x, k1 - g$x, g$y, k2 - g$y, R$M0, qnorm(1 - R$alpha), R$nat)
    sum(w[rj]) }
  twin <- function(n, p, tail = 1e-10) { if (n <= 0 || p <= 0) return(list(k = 0L, w = 1)); lo <- qbinom(tail / 2, n, p); hi <- qbinom(1 - tail / 2, n, p); list(k = lo:hi, w = dbinom(lo:hi, n, p)) }
  met_counts <- function(cl, T, ch) { X <- max(0, T - ch)   # the claim's counts at the total T: floor(b * (T - ch)), as SCOPE publishes them
    if (identical(cl$joint, 'multinomial')) list(kind = 'multinomial', N = floor(num(cl$b) * X + 1e-9), q1 = num(cl$q1), q2 = num(cl$q2))
    else list(kind = 'independent', nP = sapply(cl$pos, function(c) floor(num(c$b) * X + 1e-9)), cP = sapply(cl$pos, function(c) num(c$p)), nN = sapply(cl$neg, function(c) floor(num(c$b) * X + 1e-9)), cN = sapply(cl$neg, function(c) num(c$p))) }
  pmf_win <- function(ns, ps, tail = 1e-10) { w <- count_pmf(ns, ps); k <- 0:(length(w) - 1); cs <- cumsum(w); lo <- which(cs > tail / 2)[1]; hi <- which(rev(cumsum(rev(w))) > tail / 2); hi <- hi[length(hi)]; list(k = k[lo:hi], w = w[lo:hi]) }
  met_whole <- function(cl, T, ch, R, p1, p2, memo, file = NULL) {   # the whole-design probability: Σ P(K1 = k1, K2 = k2) · conditional power, and the probability mass left out
    L <- met_counts(cl, T, ch); f <- function(k1, k2) { key <- paste(k1, k2); v <- memo[[key]]; if (is.null(v)) { v <- met_cond(R, k1, k2, p1, p2); memo[[key]] <- v }; v }
    s <- 0; mass <- 0; tab <- NULL
    if (L$kind == 'multinomial') { w1 <- twin(L$N, L$q1); r2 <- L$q2 / (1 - L$q1)
      for (i in seq_along(w1$k)) { w2 <- twin(L$N - w1$k[i], r2); for (j in seq_along(w2$k)) { pw <- w1$w[i] * w2$w[j]; v <- f(w1$k[i], w2$k[j]); mass <- mass + pw; s <- s + pw * v; if (!is.null(file)) tab <- rbind(tab, c(w1$k[i], w2$k[j], pw, v)) } } }
    else { w1 <- pmf_win(L$nP, L$cP); w2 <- pmf_win(L$nN, L$cN)
      for (i in seq_along(w1$k)) for (j in seq_along(w2$k)) { pw <- w1$w[i] * w2$w[j]; v <- f(w1$k[i], w2$k[j]); mass <- mass + pw; s <- s + pw * v; if (!is.null(file)) tab <- rbind(tab, c(w1$k[i], w2$k[j], pw, v)) } }
    if (!is.null(file)) { colnames(tab) <- c('covered_positives', 'covered_negatives', 'probability_of_the_counts', 'conditional_power'); write.csv(tab, file, row.names = FALSE) }
    c(p = s, left_out = 1 - mass) }
  met_sim <- function(cl, T, ch, R, p1, p2, seed) { set.seed(seed); L <- met_counts(cl, T, ch)   # 20,000 studies: class membership (natural sampling) and coverage case by case, outcomes, the named test
    if (L$kind == 'multinomial') { K1 <- rbinom(NSIM, L$N, L$q1); K2 <- rbinom(NSIM, L$N - K1, L$q2 / (1 - L$q1)) }
    else { K1 <- Reduce(`+`, lapply(seq_along(L$nP), function(j) rbinom(NSIM, L$nP[j], L$cP[j]))); K2 <- Reduce(`+`, lapply(seq_along(L$nN), function(j) rbinom(NSIM, L$nN[j], L$cN[j]))) }
    x <- rbinom(NSIM, K1, p1); y <- rbinom(NSIM, K2, p2); ok <- K1 >= 1 & K2 >= 1; rj <- logical(NSIM); idx <- which(ok)
    rj[idx] <- if (R$fam == 'ba') ba_reject(x[idx], K2[idx] - y[idx], K1[idx], K2[idx], R$d0, R$alpha) else met_reject(R$fam, x[idx], K1[idx] - x[idx], y[idx], K2[idx] - y[idx], R$M0, qnorm(1 - R$alpha), R$nat)
    mean(rj) }
  MET <- list(list(id = 'q4j-sp-metric-ba-fda', lab = 'FDA-style balanced accuracy (Farrington-Manning score test), enriched sampling'), list(id = 'q4l-sp-metric-mcc-fda', lab = 'FDA-style MCC (Wald test on the Fisher z scale), enriched sampling'),
    list(id = 'q4m-sp-metric-f1-fda', lab = 'FDA-style F1 score (Wald test on the logit scale), enriched sampling'), list(id = 'q4p-sp-metric-ba-fda-natural', lab = 'FDA-style balanced accuracy (Farrington-Manning score test), natural sampling with class shares 0.3 and 0.7'))
  avg <- list(); mk <- 0
  for (d in MET) { mk <- mk + 1; v <- SV[[d$id]]; if (is.null(v) || !identical(v$status, 'ok')) { cat(d$id, 'not sized by SCOPE\n'); next }
    sp <- v$obj[['_v9335_sp']]; stopifnot(identical(sp$primaryFamily, 'metric'), length(sp$primaryMetricClaims) == 1)
    cl <- sp$primaryMetricClaims[[1]]; a <- cl$args; T <- num(sp$total); ch <- num(sp$ch); power <- num(sp$power); tv <- v$obj$metricRowModel$twoVar[[1]]
    Se <- num(v$inputs$Se); Sp <- num(v$inputs$Sp); nat <- identical(cl$joint, 'multinomial')
    R <- if (cl$fam == 'ba') list(fam = 'ba', d0 = num(a$d0), alpha = 1 - pnorm(num(a$zA))) else list(fam = cl$fam, M0 = num(a$M0), alpha = num(a$alpha), nat = identical(a$samp, 'natural'))
    p1 <- Se; p2 <- 1 - Sp; stopifnot(abs(p1 - (if (cl$fam == 'ba') num(a$p1) else num(a$a))) < 1e-9, abs(p2 - (if (cl$fam == 'ba') num(a$p2) else 1 - num(a$b))) < 1e-9)   # anticipated values: the inputs (the claim's record agrees)
    n1 <- if (cl$fam == 'ba') num(tv$Se0) else num(tv$a0); n2 <- 1 - (if (cl$fam == 'ba') num(tv$Sp0) else num(tv$b0))                                                       # the null table SCOPE publishes for the test's exact size
    pr <- Filter(function(x) identical(x$kind, 'primary-metric'), sp$primaryRows)[[1]]; stated <- num(pr$power)
    memo <- new.env(hash = TRUE); W <- met_whole(cl, T, ch, R, p1, p2, memo, if (d$id == 'q4j-sp-metric-ba-fda') file.path(HERE, 'results/selective-prediction-ba-conditional-power.csv') else NULL)
    memo0 <- new.env(hash = TRUE); W0 <- met_whole(cl, T, ch, R, n1, n2, memo0)
    T0 <- num(sp$primaryExpectedTotal); below <- if (T0 < T) sapply(T0:(T - 1), function(Tt) met_whole(cl, Tt, ch, R, p1, p2, memo)[['p']]) else numeric(0)
    Tcard <- num(gsub('[^0-9]', '', v$cards$nTotal)); Wc <- met_whole(cl, Tcard, ch, R, p1, p2, memo)
    L <- met_counts(cl, T, ch)
    cnt <- if (nat) sprintf('evaluable cohort %s, each case covered and of the claim\'s class with probability %.2f, covered and of the other class with probability %.2f (expected %s + %s covered)', big(L$N), L$q1, L$q2, big1(L$N * L$q1), big1(L$N * L$q2))
           else sprintf('%s + %s evaluable cases, each answered by the AI with probability %.2f (expected %s + %s covered)', big(sum(L$nP)), big(sum(L$nN)), L$cP[1], big1(sum(L$nP * L$cP)), big1(sum(L$nN * L$cN)))
    rl <- if (cl$fam == 'ba') sprintf('anticipated Se %.2f and Sp %.2f, null Se - (1 - Sp) = %.2f, one-sided %.3f', Se, Sp, R$d0, R$alpha) else sprintf('anticipated Se %.2f and Sp %.2f, floor %.2f, one-sided %.3f', Se, Sp, R$M0, R$alpha)
    lab <- sprintf('%s (%s), both rows at coverage 0.80; Total %s: %s', d$lab, rl, big(T), cnt)
    add(fam, d$id, paste0(lab, '; the primary claim, averaged over the covered counts'), 'power', stated, met_sim(cl, T, ch, R, p1, p2, SEED + 4900 + 10 * mk + 1), NSIM, target = power, exact = W[['p']],
        note = sprintf('whole design; exact enumeration over the two covered counts (probability left out %.1e); |exact - SCOPE| = %.1e; totals %s to %d examined: largest probability %s', W[['left_out']], abs(W[['p']] - stated), big(T0), T - 1, if (length(below)) formatC(max(below), digits = 4, format = 'f') else 'none (no smaller total from the expected-count total)'))
    add(fam, d$id, paste0(lab, sprintf('; null table Se %.4f, Sp %.4f', n1, 1 - n2)), 'type1', R$alpha, met_sim(cl, T, ch, R, n1, n2, SEED + 4900 + 10 * mk + 2), NSIM, alpha = R$alpha, exact = W0[['p']], note = 'whole design; the null table SCOPE publishes for the exact size of the test')
    avg[[length(avg) + 1]] <- data.frame(design_id = d$id, claim = cl$fam, model = if (nat) 'natural' else 'enriched', total = T, expected_count_total = T0, counts = if (nat) sprintf('N = %d', L$N) else sprintf('%d + %d', sum(L$nP), sum(L$nN)), target = power, scope_probability = stated,
      exact_probability = W[['p']], abs_diff = abs(W[['p']] - stated), probability_left_out = W[['left_out']], exact_type1 = W0[['p']], level = R$alpha, totals_examined_below = if (length(below)) sprintf('%d..%d', T0, T - 1) else '', largest_probability_below = if (length(below)) max(below) else NA,
      total_is_first_from_expected_count_total = all(below < power - 1e-12), card_total = Tcard, exact_probability_at_card_total = Wc[['p']], stringsAsFactors = FALSE) }
  # the per-range test of a binned output (exact limits of agreement)
  v <- SV[['q4k-sp-bin-loa-fda']]
  if (!is.null(v) && identical(v$status, 'ok')) { sp <- v$obj[['_v9335_sp']]; stopifnot(identical(sp$primaryFamily, 'bin')); cl <- sp$primaryBinClaims[[1]]; T <- num(sp$total); ch <- num(sp$ch); power <- num(sp$power); r <- cl$rule$bin
    D <- num(r$D); mu <- num(r$mu); sig <- num(r$sigD); zg <- num(r$zG); a1 <- num(cl$rule$a1); cc <- num(cl$comps[[1]]$p); bb <- num(cl$comps[[1]]$b)
    stopifnot(abs(mu - num(v$inputs$mu_d)) < 1e-9, abs(zg - qnorm(1 - num(v$inputs$gamma) / 2)) < 1e-6)
    nAt <- function(Tt) floor(bb * (Tt - ch) + 1e-9); pwm <- function(n, mu_) { m <- 0:n; sum(dbinom(m, n, cc) * sapply(m, function(k) if (k < 3) 0 else loa_exact(k, D, mu_, sig, zg, a1))) }
    nbin <- nAt(T); muB <- D - zg * sig; ex1 <- pwm(nbin, mu); ex0 <- pwm(nbin, muB); stated <- num(Filter(function(x) num(x$row) == 0, sp$primaryRows)[[1]]$power)
    T0 <- num(sp$primaryExpectedTotal); below <- if (T0 < T) sapply(T0:(T - 1), function(Tt) pwm(nAt(Tt), mu)) else numeric(0)
    Tcard <- num(gsub('[^0-9]', '', v$cards$nTotal)); exc <- pwm(nAt(Tcard), mu)
    sim <- function(mu_, seed) { set.seed(seed); M <- rbinom(NSIM, nbin, cc); ok <- logical(NSIM)
      for (k in sort(unique(M))) { idx <- which(M == k); if (k < 3) next; kf <- loa_k(k, zg, a1); X <- matrix(rnorm(length(idx) * k, mu_, sig), length(idx)); mm <- rowMeans(X); s <- sqrt(rowSums((X - mm)^2) / (k - 1)); ok[idx] <- (mm + kf * s < D) & (mm - kf * s > -D) }
      mean(ok) }
    lab <- sprintf('FDA-style exact limits of agreement (mean %.0f, SD %.0f, tolerance %.0f, each limit at one-sided %.4f), both ranges at coverage 0.80; Total %s: %d evaluable cases per range, each answered by the AI with probability %.2f (expected %.1f covered)', mu, sig, D, a1, big(T), nbin, cc, nbin * cc)
    add(fam, 'q4k-sp-bin-loa-fda', paste0(lab, '; the primary claim of one range, averaged over the covered count'), 'power', stated, sim(mu, SEED + 4911), NSIM, target = power, exact = ex1,
        note = sprintf('whole design; exact: the binomial covered count times the exact power at each count; |exact - SCOPE| = %.1e; totals %s to %d examined: largest probability %s', abs(ex1 - stated), big(T0), T - 1, if (length(below)) formatC(max(below), digits = 4, format = 'f') else 'none'))
    add(fam, 'q4k-sp-bin-loa-fda', paste0(lab, sprintf('; null boundary by a shifted mean (%.3f)', muB)), 'type1', a1, sim(muB, SEED + 4912), NSIM, alpha = a1, exact = ex0, note = 'whole design')
    avg[[length(avg) + 1]] <- data.frame(design_id = 'q4k-sp-bin-loa-fda', claim = 'limits of agreement, one range', model = 'enriched', total = T, expected_count_total = T0, counts = sprintf('%d per range', nbin), target = power, scope_probability = stated,
      exact_probability = ex1, abs_diff = abs(ex1 - stated), probability_left_out = 0, exact_type1 = ex0, level = a1, totals_examined_below = if (length(below)) sprintf('%d..%d', T0, T - 1) else '', largest_probability_below = if (length(below)) max(below) else NA,
      total_is_first_from_expected_count_total = all(below < power - 1e-12), card_total = Tcard, exact_probability_at_card_total = exc, stringsAsFactors = FALSE) }
  if (length(avg)) { am <- do.call(rbind, avg); write.csv(am, file.path(HERE, 'results/selective-prediction-averaged-primary.csv'), row.names = FALSE); print(am) }

  # (b) primary claims planned at the expected covered count, at whole numbers
  lim <- list()
  whole_n <- function(sp) { pw <- sp$primaryWhole; sapply(pw$rows, function(r) floor(num(r$s) / num(pw$infl) * (num(sp$total) - num(pw$ch)) + 1e-9)) }   # evaluable cases of each row at SCOPE's Total
  share_n <- function(sp) { pw <- sp$primaryWhole; sapply(pw$rows, function(r) ceiling(num(r$s) * num(pw$E) - 1e-9)) }                               # the plan's covered cases of each row (its whole-number share of the primary requirement)
  # (n) AUROC: the score form of the one-sample test with the Hanley-McNeil SE at the floor; scores exponential (the variance model of the planning equation)
  v <- SV[['q4n-sp-expected-auroc-fda']]
  if (!is.null(v) && identical(v$status, 'ok')) { sp <- v$obj[['_v9335_sp']]; stopifnot(is.null(sp$primaryFamily), !is.null(sp$primaryWhole), num(sp$primaryTotal) >= max(num(sp$coveredTotal), num(sp$moeTotal)))
    T <- num(sp$total); power <- num(sp$power); A1 <- num(v$inputs$AUROC_1); A0 <- num(v$inputs$AUROC_0); alpha <- num(v$scalars$alpha); cc <- sapply(sp$coverage, num)
    nrow_ <- whole_n(sp); mplan <- share_n(sp); za <- qnorm(1 - alpha)
    Qs <- function(A) c(Q1 = A / (2 - A) - A^2, Q2 = 2 * A^2 / (1 + A) - A^2)                    # Q1* and Q2* of Hanley & McNeil 1982
    se_hm <- function(A, nP, nN) { q <- Qs(A); sqrt(q[['Q1']] / nN + q[['Q2']] / nP) }
    # SCOPE's planning equation (printed in the Active formula) inverted at the plan's whole-number covered counts
    stated <- pnorm((abs(A1 - A0) - za * se_hm(A0, mplan[1], mplan[2])) / se_hm(A1, mplan[1], mplan[2]))
    auc_sim <- function(A, seed, whole) { set.seed(seed); rate <- 1 / A - 1; rej <- logical(NSIM)
      MP <- if (whole) rbinom(NSIM, nrow_[1], cc[1]) else rep(mplan[1], NSIM); MN <- if (whole) rbinom(NSIM, nrow_[2], cc[2]) else rep(mplan[2], NSIM)
      for (i in seq_len(NSIM)) { mp <- MP[i]; mn <- MN[i]; if (mp < 1 || mn < 1) next; s <- c(rexp(mp, rate), rexp(mn, 1)); rk <- rank(s); Ahat <- (sum(rk[1:mp]) - mp * (mp + 1) / 2) / (mp * mn)
        rej[i] <- (Ahat - A0) / se_hm(A0, mp, mn) > za }
      mean(rej) }
    lab <- sprintf('FDA-style AUROC (score test with the Hanley-McNeil SE at the floor; anticipated %.2f, floor %.2f, one-sided %.3f), both rows at coverage 0.80; Total %s: %d + %d evaluable cases (expected %.1f + %.1f covered; the plan needs %d + %d)', A1, A0, alpha, big(T), nrow_[1], nrow_[2], nrow_[1] * cc[1], nrow_[2] * cc[2], mplan[1], mplan[2])
    pf <- auc_sim(A1, SEED + 4921, FALSE); pw1 <- auc_sim(A1, SEED + 4921, TRUE); t0 <- auc_sim(A0, SEED + 4922, TRUE)
    add(fam, 'q4n-sp-expected-auroc-fda', paste0(lab, '; the primary claim, planned at the expected covered count'), 'power', stated, pw1, NSIM, target = power,
        note = sprintf('whole design (covered counts binomial); SCOPE states the power of its planning equation at the plan\'s covered counts (computed in R from the printed equation); simulated power at those counts held fixed: %.4f (Monte Carlo SE %.4f)', pf, mcse(pf, NSIM)))
    add(fam, 'q4n-sp-expected-auroc-fda', paste0(lab, '; AUROC at the floor'), 'type1', alpha, t0, NSIM, alpha = alpha, note = 'whole design; scores exponential at the floor')
    lim[[length(lim) + 1]] <- data.frame(design_id = 'q4n-sp-expected-auroc-fda', claim = 'AUROC (score test, Hanley-McNeil SE at the floor)', total = T, evaluable_per_row = paste(nrow_, collapse = ' + '), coverage = cc[1], expected_covered = paste(sprintf('%.1f', nrow_ * cc), collapse = ' + '),
      plan_covered = paste(mplan, collapse = ' + '), target = power, scope_stated_at_plan_count = stated, value_at_plan_count = pf, value_whole_design = pw1, kind = 'simulated (20,000 studies)', loss = pf - pw1, shortfall_against_target = power - pw1, type1_whole_design = t0, stringsAsFactors = FALSE) }
  # (q) AUROC as in (n), under natural sampling: the covered positives and negatives are multinomial counts of the evaluable cohort
  v <- SV[['q4q-sp-expected-auroc-fda-natural']]
  if (!is.null(v) && identical(v$status, 'ok')) { sp <- v$obj[['_v9335_sp']]; pw <- sp$primaryWhole
    stopifnot(is.null(sp$primaryFamily), !is.null(pw), num(sp$primaryTotal) >= max(num(sp$coveredTotal), num(sp$moeTotal)), all(sapply(pw$rows, function(r) num(r$s)) == 1))
    T <- num(sp$total); power <- num(sp$power); A1 <- num(v$inputs$AUROC_1); A0 <- num(v$inputs$AUROC_0); alpha <- num(v$scalars$alpha); cc <- num(sp$coverage[[1]]); za <- qnorm(1 - alpha)
    pi1 <- num(v$inputs$compPrev_0); Neval <- floor((T - num(pw$ch)) / num(pw$infl) + 1e-9); Ncov <- ceiling(num(pw$E) - 1e-9); mP <- round(pi1 * Ncov); mN <- Ncov - mP
    stopifnot(Neval * cc >= Ncov, floor((T - 1 - num(pw$ch)) / num(pw$infl) + 1e-9) * cc < Ncov)   # SCOPE's Total is the first whose expected covered cohort reaches the whole-number requirement
    Qs <- function(A) c(Q1 = A / (2 - A) - A^2, Q2 = 2 * A^2 / (1 + A) - A^2); se_hm <- function(A, nP, nN) { q <- Qs(A); sqrt(q[['Q1']] / nN + q[['Q2']] / nP) }
    stated <- pnorm((abs(A1 - A0) - za * se_hm(A0, pi1 * Ncov, (1 - pi1) * Ncov)) / se_hm(A1, pi1 * Ncov, (1 - pi1) * Ncov))   # the planning equation at the plan's covered cohort, positive share pi1
    auc_nat <- function(A, seed, whole) { set.seed(seed); rate <- 1 / A - 1; rej <- logical(NSIM)
      if (whole) { MP <- rbinom(NSIM, Neval, pi1 * cc); MN <- rbinom(NSIM, Neval - MP, (1 - pi1) * cc / (1 - pi1 * cc)) } else { MP <- rep(mP, NSIM); MN <- rep(mN, NSIM) }
      for (i in seq_len(NSIM)) { mp <- MP[i]; mn <- MN[i]; if (mp < 1 || mn < 1) next; s <- c(rexp(mp, rate), rexp(mn, 1)); rk <- rank(s); Ahat <- (sum(rk[1:mp]) - mp * (mp + 1) / 2) / (mp * mn)
        rej[i] <- (Ahat - A0) / se_hm(A0, mp, mn) > za }
      mean(rej) }
    lab <- sprintf('FDA-style AUROC (score test with the Hanley-McNeil SE at the floor; anticipated %.2f, floor %.2f, one-sided %.3f), natural sampling with class shares %.1f and %.1f, both rows at coverage 0.80; Total %s: evaluable cohort %d (expected %.1f + %.1f covered; the plan needs a covered cohort of %d, %.1f + %.1f)', A1, A0, alpha, pi1, 1 - pi1, big(T), Neval, Neval * pi1 * cc, Neval * (1 - pi1) * cc, Ncov, pi1 * Ncov, (1 - pi1) * Ncov)
    pf <- auc_nat(A1, SEED + 4941, FALSE); pw1 <- auc_nat(A1, SEED + 4941, TRUE); t0 <- auc_nat(A0, SEED + 4942, TRUE)
    add(fam, 'q4q-sp-expected-auroc-fda-natural', paste0(lab, '; the primary claim, planned at the expected covered count'), 'power', stated, pw1, NSIM, target = power,
        note = sprintf('whole design (covered positives and negatives multinomial); SCOPE states the power of its planning equation at the plan\'s covered cohort (computed in R from the printed equation); simulated power at the plan\'s counts %d + %d held fixed: %.4f (Monte Carlo SE %.4f)', mP, mN, pf, mcse(pf, NSIM)))
    add(fam, 'q4q-sp-expected-auroc-fda-natural', paste0(lab, '; AUROC at the floor'), 'type1', alpha, t0, NSIM, alpha = alpha, note = 'whole design; scores exponential at the floor')
    lim[[length(lim) + 1]] <- data.frame(design_id = 'q4q-sp-expected-auroc-fda-natural', claim = 'AUROC (score test, Hanley-McNeil SE at the floor), natural sampling 0.3 / 0.7', total = T, evaluable_per_row = sprintf('cohort %d', Neval), coverage = cc, expected_covered = sprintf('%.1f + %.1f', Neval * pi1 * cc, Neval * (1 - pi1) * cc),
      plan_covered = sprintf('%d + %d', mP, mN), target = power, scope_stated_at_plan_count = stated, value_at_plan_count = pf, value_whole_design = pw1, kind = 'simulated (20,000 studies)', loss = pf - pw1, shortfall_against_target = power - pw1, type1_whole_design = t0, stringsAsFactors = FALSE) }
  if (length(lim)) { lm <- do.call(rbind, lim); write.csv(lm, file.path(HERE, 'results/selective-prediction-expected-count-claims.csv'), row.names = FALSE); print(lm) }
}

## ---- 5. CAP-style lower confidence limit as the target: exact enumeration -----------------------------------------------------------------------------------
if (5 %in% FAM) {
  fam <- 'Lower-bound target (CAP-style Se/Sp)'
  for (id in c('q5a-lb-wilson', 'q5b-lb-exact', 'q5c-lb-exact-0.85-power90')) { v <- SV[[id]]; L <- v$obj$lowerBoundDesign; n <- num(L$n); p0 <- num(L$pmin); a <- num(L$alpha); power <- num(L$power); p1 <- num(v$inputs$Se); floor_ <- num(v$inputs$positiveDiagnosticUnitFloor)
    crit <- if (L$test == 'score') function(m) ceiling(m * p0 + qnorm(1 - a) * sqrt(m * p0 * (1 - p0)) - 1e-9) else function(m) cp_crit(m, p0, a)
    rej <- function(m, p) { c <- crit(m); if (c > m) 0 else pbinom(c - 1, m, p, lower.tail = FALSE) }
    pw <- sapply(floor_:n, function(m) rej(m, p1)); first <- (floor_:n)[which(pw >= power - 1e-12)[1]]
    lab <- sprintf('%s lower limit, anticipated %.2f against the minimum %.2f, one-sided %.2f, n = %d per endpoint', if (L$test == 'score') 'Wilson (score)' else 'exact (Clopper-Pearson)', p1, p0, a, n)
    add(fam, id, lab, 'power', num(L$positive$power), NA, 0, target = power, exact = rej(n, p1), note = sprintf('clearing threshold %d (SCOPE: %d); smallest count at or above the floor of %d that reaches the target: %d (SCOPE: %d)', crit(n), num(L$positive$c), floor_, first, n))
    # the protocol's type I criterion (the nominal level + 0.003 for an exact value) applies to both rules; "SCOPE states" is the nominal level, as for
    # every other type I error of this study, and the attained level that SCOPE prints beside the plan is kept in the note
    sz <- num(L$positive$size); ex0 <- rej(n, p0)
    add(fam, id, lab, 'type1', a, NA, 0, alpha = a, exact = ex0,
        note = sprintf('SCOPE prints an attained null clearing probability of %.4f beside the plan; %s', sz,
                       if (ex0 > a + 0.003) sprintf('the score rule is approximate: its attained level exceeds the nominal %.2f by more than the criterion allows', a) else 'at or below the nominal level')) }
}

## ---- 6. Management decision: McNemar ------------------------------------------------------------------------------------------------
mcn_exact <- function(N, pd, Dl, alpha2 = 0.05) { p <- (1 + Dl) / 2; Ds <- qbinom(1e-12, N, pd):qbinom(1 - 1e-12, N, pd); wD <- dbinom(Ds, N, pd); pa <- pe <- 0; zc <- qnorm(1 - alpha2 / 2)
  for (i in seq_along(Ds)) { D <- Ds[i]; if (D == 0) next; b <- 0:D
    ra <- (2 * b - D)^2 / D > zc^2                                                              # asymptotic McNemar, two-sided
    pv <- pmin(1, 2 * pmin(pbinom(b, D, 0.5), pbinom(b - 1, D, 0.5, lower.tail = FALSE))); re <- pv <= alpha2      # exact conditional test, two-sided (doubled smaller tail)
    db <- dbinom(b, D, p); pa <- pa + wD[i] * sum(db[ra]); pe <- pe + wD[i] * sum(db[re]) }
  c(asymptotic = pa, exact = pe) }
mcn_sim <- function(N, pd, Dl, seed, alpha2 = 0.05) { set.seed(seed); D <- rbinom(NSIM, N, pd); b <- rbinom(NSIM, D, (1 + Dl) / 2); mean((2 * b - D)^2 / pmax(D, 1) > qnorm(1 - alpha2 / 2)^2) }
if (6 %in% FAM) {
  fam <- 'Management decision (McNemar)'; k <- 0
  for (id in c('q6a-mcnemar-default', 'q6b-mcnemar-pdisc0.10-d0.25-power80', 'q6c-mcnemar-pdisc0.30-d0.30')) { k <- k + 1; v <- SV[[id]]; u <- v$obj$assistiveUno
    N <- num(u$N_patients_evaluable); pd <- num(u$p_discordant); Dl <- num(u$delta_discordant); a2 <- num(u$alpha_two_sided_total); power <- num(u$formula_power)
    Nf <- (qnorm(1 - a2 / 2) + qnorm(power) * sqrt(1 - Dl^2))^2 / (pd * Dl^2); stopifnot(abs(ceiling(Nf - 1e-9) - N) <= 1)
    planned <- pnorm((sqrt(N * pd) * Dl - qnorm(1 - a2 / 2)) / sqrt(1 - Dl^2))                  # SCOPE's formula inverted at the whole-number count
    e1 <- mcn_exact(N, pd, Dl, a2); e0 <- mcn_exact(N, pd, 0, a2)
    lab <- sprintf('discordant share %.2f, conditional difference %.2f, two-sided alpha %.2f, N = %s evaluable patients', pd, Dl, a2, big(N))
    add(fam, id, paste0(lab, '; asymptotic McNemar test'), 'power', planned, mcn_sim(N, pd, Dl, SEED + 600 + k, a2), NSIM, target = power, exact = e1[['asymptotic']])
    add(fam, id, paste0(lab, '; asymptotic McNemar test'), 'type1', a2, mcn_sim(N, pd, 0, SEED + 630 + k, a2), NSIM, alpha = a2, exact = e0[['asymptotic']], note = 'two-sided total')
    add(fam, paste0(id, '-exact-test'), paste0(lab, '; exact conditional test (SCOPE plans the asymptotic test)'), 'power', planned, NA, 0, target = power, exact = e1[['exact']])
    add(fam, paste0(id, '-exact-test'), paste0(lab, '; exact conditional test'), 'type1', a2, NA, 0, alpha = a2, exact = e0[['exact']], note = 'two-sided total') }
  # Hybrid workflow with the management-decision endpoint: the reader claim is one pooled McNemar claim on the patients routed to readers, at the
  # workflow's Bonferroni level (two-sided alpha / K_active), on the evaluable patients SCOPE plans for it
  for (id in c('q6d-hybrid-mcnemar-fda', 'q6e-hybrid-mcnemar-cap')) { k <- k + 1; v <- SV[[id]]; if (is.null(v) || !identical(v$status, 'ok')) { cat(id, 'not sized by SCOPE\n'); next }
    h <- v$obj$hybridPrognostic; m <- h$mcnemar; N <- num(m$N_eval); pd <- num(m$p_discordant); Dl <- num(m$delta_discordant); a2 <- num(m$level); power <- num(v$inputs$power)
    stopifnot(abs(a2 - num(m$alpha_two_sided_total) / num(h$K_active)) < 1e-12)
    Nf <- (qnorm(1 - a2 / 2) + qnorm(power) * sqrt(1 - Dl^2))^2 / (pd * Dl^2); stopifnot(abs(ceiling(Nf - 1e-9) - N) <= 1)
    planned <- pnorm((sqrt(N * pd) * Dl - qnorm(1 - a2 / 2)) / sqrt(1 - Dl^2))
    e1 <- mcn_exact(N, pd, Dl, a2); e0 <- mcn_exact(N, pd, 0, a2)
    lab <- sprintf('Hybrid workflow (%s, %d risk strata, every stratum routed with Q = %.1f): reader claim at the Bonferroni level %.3f (two-sided, %d claims), discordant share %.2f, conditional difference %.2f, N = %s evaluable patients routed to readers (%s recruited)',
      if (identical(v$radios$style, 'fda')) 'FDA-style' else 'CAP-style', num(h$numStrata), num(m$Qbar), a2, num(h$K_active), pd, Dl, big(N), big(num(m$N_reader)))
    add(fam, id, paste0(lab, '; asymptotic McNemar test'), 'power', planned, mcn_sim(N, pd, Dl, SEED + 600 + k, a2), NSIM, target = power, exact = e1[['asymptotic']], note = sprintf('Total %s, set by the %s', big(num(v$nTotal)), if (identical(m$binds, 'reader')) 'reader claim' else 'autonomous arm'))
    add(fam, id, paste0(lab, '; asymptotic McNemar test'), 'type1', a2, mcn_sim(N, pd, 0, SEED + 630 + k, a2), NSIM, alpha = a2, exact = e0[['asymptotic']], note = 'two-sided total')
    add(fam, paste0(id, '-exact-test'), paste0(lab, '; exact conditional test (SCOPE plans the asymptotic test)'), 'power', planned, NA, 0, target = power, exact = e1[['exact']])
    add(fam, paste0(id, '-exact-test'), paste0(lab, '; exact conditional test'), 'type1', a2, NA, 0, alpha = a2, exact = e0[['exact']], note = 'two-sided total') }
}

## ---- 7. Risk reclassification: IDI and NRI, one stratum --------------------------------------------------------------------------------
if (7 %in% FAM) {
  k <- 0
  for (id in c('q7a-idi-one-stratum', 'q7b-idi-one-stratum-d0.03-power80')) { k <- k + 1; v <- SV[[id]]; u <- v$obj$assistiveUno; if (is.null(u)) next
    N <- num(u$N_patients_evaluable); pi_ <- num(u$event_rate); cc <- num(u$censoring_rate); d <- num(v$inputs$delta_idi); sE <- num(v$inputs$sd_dp_events); sN <- num(v$inputs$sd_dp_nonevents)
    a2 <- 2 * num(v$scalars$alpha); power <- 1 - num(v$scalars$beta); q <- pi_ * (1 - cc); m <- (1 - pi_) * (1 - cc); V <- sE^2 / q + sN^2 / m
    planned <- pnorm(d * sqrt(N / V) - qnorm(1 - a2 / 2)); Nf <- (qnorm(1 - a2 / 2) + qnorm(power))^2 * V / d^2
    sim <- function(dl, seed) { set.seed(seed); rej <- logical(NSIM)
      for (i in 1:NSIM) { cnt <- rmultinom(1, N, c(q, m, 1 - q - m)); xe <- rnorm(cnt[1], dl / 2, sE); xn <- rnorm(cnt[2], -dl / 2, sN); rej[i] <- abs((mean(xe) - mean(xn)) / sqrt(var(xe) / cnt[1] + var(xn) / cnt[2])) > qnorm(1 - a2 / 2) }
      mean(rej) }
    lab <- sprintf('IDI %.2f, SD of the risk change %.2f (events) and %.2f (non-events), event share %.3f, censored %.2f, N = %s evaluable patients', d, sE, sN, pi_, cc, big(N))
    add('Risk reclassification (IDI)', id, lab, 'power', planned, sim(d, SEED + 700 + k), NSIM, target = power, note = sprintf('SCOPE formula count %.1f', Nf))
    add('Risk reclassification (IDI)', id, lab, 'type1', a2, sim(0, SEED + 720 + k), NSIM, alpha = a2, note = 'two-sided total') }
  k <- 0
  for (id in c('q7c-nri-one-stratum', 'q7d-nri-one-stratum-d0.15-power80')) { k <- k + 1; v <- SV[[id]]; u <- v$obj$assistiveUno; if (is.null(u)) next
    N <- num(u$N_patients_evaluable); pi_ <- num(u$event_rate); cc <- num(u$censoring_rate); d <- num(v$inputs$delta_nri); rE <- num(v$inputs$p_reclass_up_events); rN <- num(v$inputs$p_reclass_down_nonevents)
    a2 <- 2 * num(v$scalars$alpha); power <- 1 - num(v$scalars$beta); q <- pi_ * (1 - cc); m <- (1 - pi_) * (1 - cc); V0 <- rE / q + rN / m; V1 <- V0 - d^2 / (1 - cc)
    planned <- pnorm((d * sqrt(N) - qnorm(1 - a2 / 2) * sqrt(V0)) / sqrt(V1))
    sim <- function(a, b, seed) { set.seed(seed); cnt <- rmultinom(NSIM, N, c(q, m, 1 - q - m)); nE <- cnt[1, ]; nN <- cnt[2, ]
      eu <- rbinom(NSIM, nE, (rE + a) / 2); ed <- rbinom(NSIM, nE - eu, ((rE - a) / 2) / (1 - (rE + a) / 2)); nd <- rbinom(NSIM, nN, (rN + b) / 2); nu <- rbinom(NSIM, nN - nd, ((rN - b) / 2) / (1 - (rN + b) / 2))
      nri <- (eu - ed) / nE + (nd - nu) / nN; se0 <- sqrt((eu + ed) / nE^2 + (nd + nu) / nN^2); mean(abs(nri / se0) > qnorm(1 - a2 / 2)) }
    lab <- sprintf('NRI %.2f, reclassified share %.2f (events) and %.2f (non-events), event share %.3f, censored %.2f, N = %s evaluable patients', d, rE, rN, pi_, cc, big(N))
    sp <- list(c(min(d, rE), d - min(d, rE)), c(d - min(d, rN), min(d, rN)), c(d / 2, d / 2)); nm <- c('effect in events', 'effect in non-events', 'effect split evenly'); pw <- numeric(3)
    for (j in 1:3) pw[j] <- sim(sp[[j]][1], sp[[j]][2], SEED + 740 + 10 * k + j)
    j0 <- which.min(pw)
    add('Risk reclassification (NRI)', id, paste0(lab, '; lowest power over three splits of the effect (', nm[j0], ')'), 'power', planned, pw[j0], NSIM, target = power, note = paste(sprintf('%s: %.4f', nm, pw), collapse = '; '))
    add('Risk reclassification (NRI)', id, lab, 'type1', a2, sim(0, 0, SEED + 780 + k), NSIM, alpha = a2, note = 'two-sided total') }
}

## ---- 8. Three classes, one-vs-rest sensitivity and specificity, Bonferroni ------------------------------------------------------------------
if (8 %in% FAM) {
  fam <- 'Three classes, one-vs-rest Se/Sp (Bonferroni)'; v <- SV[['q8a-three-class-fda']]; F <- v$obj$seSpDesign$final; nP <- num(F$nPos); cP <- num(F$cPos); nN <- num(F$nNeg); cN <- num(F$cNeg); aE <- num(v$obj$seSpDesign$alphaEff); alpha <- num(v$scalars$alpha)
  stopifnot(v$obj$seSpDesign$test == 'score', ceiling(nP * 0.90 + qnorm(1 - aE) * sqrt(nP * 0.09) - 1e-9) == cP, ceiling(nN * 0.90 + qnorm(1 - aE) * sqrt(nN * 0.09) - 1e-9) == cN)   # the stated score rule gives SCOPE's thresholds
  tab <- function(M, seed) { set.seed(seed)   # M[true, predicted]; class quotas nP each; returns NSIM x 3 logical: class claim accepted
    cnt <- lapply(1:3, function(k) rmultinom(NSIM, nP, M[k, ]))          # 3 x NSIM per true class
    acc <- sapply(1:3, function(k) { tp <- cnt[[k]][k, ]; fp <- Reduce(`+`, lapply(setdiff(1:3, k), function(j) cnt[[j]][k, ])); (tp >= cP) & ((nN - fp) >= cN) }); acc }
  sym <- function(se) { M <- matrix((1 - se) / 2, 3, 3); diag(M) <- se; M }
  T1 <- sym(0.95); T2 <- T1; T2[2, ] <- c(0.05, 0.95, 0); T2[3, ] <- c(0.05, 0, 0.95)
  N1 <- T1; N1[1, ] <- c(0.90, 0.05, 0.05); N2 <- sym(0.90)
  lab <- sprintf('3 classes, %d cases per class; each class: sensitivity on its %d cases (threshold %d) and specificity on the other %d (threshold %d), score rule at one-sided %.4f', nP, nP, cP, nN, cN, aE)
  a1 <- tab(T1, SEED + 801); a2 <- tab(T2, SEED + 802); n1 <- tab(N1, SEED + 803); n2 <- tab(N2, SEED + 804)
  exSe <- pbinom(cP - 1, nP, 0.95, lower.tail = FALSE); exSp975 <- pbinom(nN - cN, nN, 0.025); exSp95 <- pbinom(nN - cN, nN, 0.05)
  add(fam, 'q8a-three-class-T1', paste0(lab, '; every sensitivity 0.95, errors split evenly (specificity 0.975); lowest class-claim power'), 'power', num(F$powerPos), min(colMeans(a1)), NSIM, target = 0.90, exact = exSe * exSp975,
      note = sprintf('per class %s; all three claims together %.4f', paste(sprintf('%.4f', colMeans(a1)), collapse = ', '), mean(rowSums(a1) == 3)))
  add(fam, 'q8a-three-class-T2', paste0(lab, '; class A at the planned specificity 0.95 exactly; power of the class A claim'), 'power', num(F$powerPos), mean(a2[, 1]), NSIM, target = 0.90, exact = exSe * exSp95,
      note = sprintf('per class %s; SCOPE states per-endpoint powers %.3f (sensitivity) and %.3f (specificity), not their product', paste(sprintf('%.4f', colMeans(a2)), collapse = ', '), num(F$powerPos), num(F$powerNeg)))
  add(fam, 'q8a-three-class-N1', paste0(lab, '; class A sensitivity at the null 0.90, the rest as planned: chance the class A claim is accepted'), 'type1', aE, mean(n1[, 1]), NSIM, alpha = aE, exact = pbinom(cP - 1, nP, 0.90, lower.tail = FALSE) * pbinom(nN - cN, nN, 0.025))
  add(fam, 'q8a-three-class-N2', paste0(lab, '; every sensitivity at the null 0.90: chance that any class claim is accepted (family-wise error)'), 'type1', alpha, mean(rowSums(n2) > 0), NSIM, alpha = alpha,
      note = sprintf('per class %s; Bonferroni bound 3 x %.4f', paste(sprintf('%.4f', colMeans(n2)), collapse = ', '), pbinom(cP - 1, nP, 0.90, lower.tail = FALSE)))
}

## ---- 10. Reader study of a continuous output, claim on the difference in mean signed error, and its periodic drift check ----------------------
if (10 %in% FAM) {
  fam <- 'Reader study, difference in mean signed error (OR marginal-mean model)'
  v0 <- SV[['q10a-rb-random-6']]; m0 <- v0$obj$assistiveMRMC; cmp <- m0$readerBias$components
  cP <- num(cmp$pilotCases); s2e <- num(cmp$sigma2_eps); r1 <- num(cmp$rho_1); r2 <- num(cmp$rho_2); r3 <- num(cmp$rho_3); sTR <- num(cmp$sigma2_TR); sR <- num(cmp$sigma2_R); if (!is.finite(sR)) sR <- 0.50
  vTot <- cP * s2e                       # variance of one reading's signed error
  vC  <- cP * r3 * s2e                   # shared by every reading of a case (reference error, case difficulty)
  vRC <- cP * r1 * s2e - vC              # reader-by-case
  vTC <- cP * r2 * s2e - vC              # condition-by-case (with AI: the error of the AI output on the case)
  vE  <- vTot - vC - vRC - vTC           # reading-specific error
  stopifnot(vE > 0, vRC >= 0, vTC >= 0)
  rb_study <- function(N, J, delta, alpha2, Rj = NULL, TR = NULL) {   # one study; returns the decisions of the random-reader and of the fixed-reader analysis
    if (is.null(Rj)) { Rj <- rnorm(J, 0, sqrt(sR)); TR <- matrix(rnorm(2 * J, 0, sqrt(sTR)), 2, J) }
    Ck <- rnorm(N, 0, sqrt(vC)); TC <- matrix(rnorm(2 * N, 0, sqrt(vTC)), 2, N); RC <- matrix(rnorm(J * N, 0, sqrt(vRC)), J, N)
    X <- matrix(0, N, 2 * J)             # columns: (condition, reader); condition 1 = unaided, 2 = aided
    for (i in 1:2) for (j in 1:J) X[, (i - 1) * J + j] <- (if (i == 1) delta else 0) + Rj[j] + TR[i, j] + Ck + TC[i, ] + RC[j, ] + rnorm(N, 0, sqrt(vE))
    m <- matrix(colMeans(X), 2, J, byrow = TRUE)           # the readers' mean signed errors
    S <- cov(X) / N                                        # estimated covariance matrix of those means
    idx <- expand.grid(a = 1:(2 * J), b = 1:(2 * J)); idx <- idx[idx$a < idx$b, ]
    ia <- (idx$a - 1) %/% J + 1; ja <- (idx$a - 1) %% J + 1; ib <- (idx$b - 1) %/% J + 1; jb <- (idx$b - 1) %% J + 1
    cv <- S[cbind(idx$a, idx$b)]; Cov1 <- mean(cv[ia != ib & ja == jb]); Cov2 <- mean(cv[ia == ib & ja != jb]); Cov3 <- mean(cv[ia != ib & ja != jb]); Var <- mean(diag(S))
    mi <- rowMeans(m); mj <- colMeans(m); mm <- mean(m)
    MST <- J * sum((mi - mm)^2)                            # 1 degree of freedom
    MSTR <- sum((m - outer(mi, rep(1, J)) - outer(rep(1, 2), mj) + mm)^2) / (J - 1)
    den <- MSTR + J * max(Cov2 - Cov3, 0); ddf <- den^2 / (MSTR^2 / (J - 1))
    dbar <- mi[1] - mi[2]; vfix <- (2 / J) * (Var - Cov1 + (J - 1) * (Cov2 - Cov3))
    c(random = pf(MST / den, 1, ddf, lower.tail = FALSE) < alpha2, fixed = (dbar^2 / vfix) > qchisq(1 - alpha2, 1)) }
  rate <- function(N, J, delta, alpha2, kind, seed, Rj = NULL, TR = NULL) { set.seed(seed); x <- 0L; for (i in seq_len(NSIM)) x <- x + rb_study(N, J, delta, alpha2, Rj, TR)[[kind]]; x / NSIM }
  cell <- function(id, k, kind, lab_extra) { v <- SV[[id]]; if (is.null(v) || !identical(v$status, 'ok')) { cat(id, 'not sized by SCOPE:', v$status, '\n'); return(invisible()) }
    m <- v$obj$assistiveMRMC; N <- num(m$N_cases_evaluable); J <- num(m$J); a2 <- num(m$alphaTwoSided); dl <- abs(num(m$delta)); tgt <- num(m$targetPower); ex <- m$exactCheck; hc <- m$hillisCheck
    Rj <- NULL; TR <- NULL
    if (kind == 'fixed') { set.seed(SEED + 1090); Rj <- rnorm(J, 0, sqrt(sR)); TR <- matrix(rnorm(2 * J, 0, sqrt(sTR)), 2, J); sh <- mean(TR[1, ] - TR[2, ]); TR[1, ] <- TR[1, ] - sh / 2; TR[2, ] <- TR[2, ] + sh / 2 }   # these readers only: their mean difference is the target difference
    stated <- if (!is.null(ex)) num(ex$powerExactAtN) else if (!is.null(hc)) num(hc$powerIntegratedAtN) else num(m$achievedPower)
    size <- if (!is.null(ex)) num(ex$sizeAtN) else if (!is.null(hc)) num(hc$sizeAtN) else NA
    lab <- sprintf('%d %s readers, fully crossed, difference %.0f units, two-sided alpha %.2f, n = %d evaluable cases%s', J, kind, dl, a2, N, lab_extra)
    note_p <- if (!is.null(hc)) sprintf('SCOPE states: the exact power of the planned test printed at the count of the approximation (the approximation itself gives %.4f); no target applies', num(hc$powerHillisAtN)) else if (!is.null(ex)) sprintf('the Hillis approximation gives %.4f at this count and reaches the target at %d cases', num(ex$powerHillisAtN), num(ex$N_hillis)) else 'noncentral chi-square power with one degree of freedom (fixed readers)'
    add(fam, id, lab, 'power', stated, rate(N, J, dl, a2, kind, SEED + 1000 + 2 * k, Rj, TR), NSIM, target = if (!is.null(hc)) NA else tgt, note = note_p)
    add(fam, id, lab, 'type1', a2, rate(N, J, 0, a2, kind, SEED + 1001 + 2 * k, Rj, TR), NSIM, alpha = a2, note = paste0('two-sided total; no true difference', if (is.finite(size)) sprintf('; SCOPE prints a model-based false-positive rate of %.4f at this count', size) else '')) }
  cell('q10a-rb-random-6', 1, 'random', ' (count set by the exact power of the planned test)')
  cell('q10b-rb-random-6-hillis', 2, 'random', ' (count of the Hillis approximation)')
  cell('q10c-rb-random-5', 3, 'random', ' (count set by the exact power of the planned test)')
  cell('q10e-rb-fixed-6', 4, 'fixed', '')
  cell('q10f-rb-random-6-cap', 5, 'random', ' (CAP-style, power 0.80; count set by the exact power of the planned test)')
  # the periodic drift check: the laboratory's own readers read every check case with AI; a two-sided one-sample t test of the mean of the reader-averaged signed errors
  drift <- function(id, k) { v <- SV[[id]]; if (is.null(v) || !identical(v$status, 'ok')) { cat(id, 'not sized by SCOPE:', v$status, '\n'); return(invisible()) }
    m <- v$obj$assistiveMRMC; n <- num(m$N_cases_evaluable); J <- num(m$J); a2 <- num(m$alphaTwoSided); dl <- num(m$delta); tgt <- num(m$targetPower)
    set.seed(SEED + 1091); Rj <- rnorm(J, 0, sqrt(sR + sTR)); base <- mean(Rj)                      # the readers' own long-run errors with AI: part of the validated baseline
    vShared <- cP * r2 * s2e; vOwn <- vTot - vShared                                                # what every aided reading of a case shares; the reader-specific part
    stopifnot(abs(sqrt(vShared + vOwn / J) - num(m$sigmaCase)) < 1e-9)                              # the per-case SD SCOPE prints
    sim <- function(shift, seed) { set.seed(seed); rej <- logical(NSIM)
      for (b in seq(1, NSIM, by = 2000)) { idx <- b:min(NSIM, b + 1999); B <- length(idx); avg <- matrix(rnorm(B * n, 0, sqrt(vShared)), B)
        for (j in 1:J) avg <- avg + (Rj[j] + matrix(rnorm(B * n, 0, sqrt(vOwn)), B)) / J
        avg <- avg + shift; mm <- rowMeans(avg); s <- sqrt(rowSums((avg - mm)^2) / (n - 1)); rej[idx] <- abs((mm - base) / (s / sqrt(n))) > qt(1 - a2 / 2, n - 1) }
      mean(rej) }
    exact_pw <- function(shift) { ncp <- shift * sqrt(n) / num(m$sigmaCase); tq <- qt(1 - a2 / 2, n - 1); pt(tq, n - 1, ncp, lower.tail = FALSE) + pt(-tq, n - 1, ncp) }
    lab <- sprintf('periodic drift check: %d fixed laboratory readers, drift %.0f unit, SD of the reader-averaged signed error %.3f, two-sided one-sample t test at alpha %.2f, n = %d evaluable cases', J, dl, num(m$sigmaCase), a2, n)
    add(fam, id, lab, 'power', num(m$achievedPower), sim(dl, SEED + 1100 + 2 * k), NSIM, target = tgt, exact = exact_pw(dl), note = sprintf('exact: noncentral t in R; one case fewer gives %.4f', { n0 <- n - 1; ncp <- dl * sqrt(n0) / num(m$sigmaCase); tq <- qt(1 - a2 / 2, n0 - 1); pt(tq, n0 - 1, ncp, lower.tail = FALSE) + pt(-tq, n0 - 1, ncp) }))
    add(fam, id, lab, 'type1', a2, sim(0, SEED + 1101 + 2 * k), NSIM, alpha = a2, exact = a2, note = 'two-sided total; no drift; the t test is exact for normal errors') }
  drift('q10g-rb-periodic-drift', 1); drift('q10h-rb-periodic-drift-cap', 2)
}

if (!length(rows)) quit(save = 'no')
out <- do.call(rbind, rows)
tag <- paste(FAM, collapse = '-')
part <- file.path(HERE, 'results', paste0('summary-part-', tag, '.csv'))
write.csv(out, part, row.names = FALSE); cat('wrote', part, nrow(out), 'rows\n')
writeLines(c(capture.output(sessionInfo()), '', paste('jsonlite', as.character(packageVersion('jsonlite'))), paste('run', format(Sys.time(), '%Y-%m-%d %H:%M:%S %Z')), paste('families', paste(FAM, collapse = ' ')), paste('simulated studies per cell', NSIM), paste('base seed', SEED)),
           file.path(HERE, 'results', paste0('R-session-part-', tag, '.txt')))
