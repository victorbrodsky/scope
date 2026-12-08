# Validation study (k): a claim on units inside a part. See ../protocol.md (ADEMP), fixed before this ran.
# Usage (from the repository root, after `node .../scripts/scope_values.js` and `R CMD SHLIB bbtail.c` in this folder):
#   Rscript validation/studies/k-clustered-units/scripts/k_sim.R check       # code checks (own seeds)
#   Rscript validation/studies/k-clustered-units/scripts/k_sim.R main        # part 3: five mechanisms, every analysis (2 processes)
#   Rscript validation/studies/k-clustered-units/scripts/k_sim.R joint       # part 2: two classes planned together, classes mixed within parts
#   Rscript validation/studies/k-clustered-units/scripts/k_sim.R more-parts  # exploratory: more parts than planned
# Writes results/k-checks.txt, k-exact-known-rho.csv, k-main.csv, k-mechanisms.csv, k-joint.csv, k-more-parts.csv and R-session-*.txt.
suppressPackageStartupMessages(library(parallel))
dir <- 'validation/studies/k-clustered-units'
dyn.load(file.path(dir, 'scripts', paste0('bbtail', .Platform$dynlib.ext)))
BASE_SEED <- 20261122L; NSIM <- as.integer(Sys.getenv('K_NSIM', '20000')); ALPHA <- 0.025; MU <- 25; CVM <- 0.5   # K_NSIM: a development test of the code only (the protocol: 20,000)
NB_SIZE <- MU^2 / ((CVM * MU)^2 - MU)                       # negative-binomial size for mean 25 and CV 0.5: 4.7619

# ---------- generators ----------
rbb <- function(m, p, rho) {                                # beta-binomial correct calls; m and p may be vectors (same length)
  n <- length(m); if (length(p) == 1) p <- rep(p, n)
  if (rho <= 0) return(rbinom(n, m, p)); if (rho >= 1) return(m * rbinom(n, 1, p))
  s <- 1 / rho - 1; rbinom(n, m, rbeta(n, p * s, (1 - p) * s)) }
rtnb <- function(n) { x <- rnbinom(n, size = NB_SIZE, mu = MU); z <- which(x == 0L)
  while (length(z)) { x[z] <- rnbinom(length(z), size = NB_SIZE, mu = MU); z <- z[x[z] == 0L] }; x }
tnb_pmf <- local({ k <- 1:3000; w <- dnbinom(k, size = NB_SIZE, mu = MU); list(k = k, w = w / sum(w)) })
tnb_mean <- sum(tnb_pmf$k * tnb_pmf$w); tnb_cv <- sqrt(sum(tnb_pmf$k^2 * tnb_pmf$w) - tnb_mean^2) / tnb_mean
# informative yields: logit p(m) = a - g (m - 25)/12.5, with a solved so that the unit-weighted sensitivity equals p
inf_a <- function(p, g) uniroot(function(a) sum(tnb_pmf$w * tnb_pmf$k * plogis(a - g * (tnb_pmf$k - MU) / (CVM * MU))) / tnb_mean - p, c(-20, 20), tol = 1e-13)$root
# logit-normal part accuracy with mean p and variance rho p (1 - p)
ln_grid <- local({ z <- seq(-12, 12, length.out = 48001); w <- dnorm(z); list(z = z, w = w / sum(w)) })
ln_mom <- function(mu, sg) { q <- plogis(mu + sg * ln_grid$z); m1 <- sum(ln_grid$w * q); c(m1, sum(ln_grid$w * q^2) - m1^2) }
ln_par <- function(p, rho) { target <- rho * p * (1 - p)
  mu_for <- function(sg) uniroot(function(mu) ln_mom(mu, sg)[1] - p, c(-5, 10 + 5 * sg), tol = 1e-13)$root
  sg <- uniroot(function(sg) ln_mom(mu_for(sg), sg)[2] - target, c(1e-3, 40), tol = 1e-12)$root; c(mu = mu_for(sg), sigma = sg) }
gen <- function(mech, R, C, p, rho) {
  n <- R * C
  if (mech == '1') { M <- rep(as.integer(MU), n); Y <- rbb(M, p, rho) }
  else if (mech == '2') { M <- rtnb(n); Y <- rbb(M, p, rho) }
  else if (mech %in% c('3a', '3b')) { g <- if (mech == '3a') 0.5 else -0.5; a <- inf_a(p, g); M <- rtnb(n); Y <- rbb(M, plogis(a - g * (M - MU) / (CVM * MU)), rho) }
  else if (mech == '4') { M <- rbinom(n, as.integer(MU), rbeta(n, 2, 2)); Y <- rbb(M, p, rho) }
  else if (mech == '5') { pr <- ln_par(p, rho); M <- rep(as.integer(MU), n); Y <- rbinom(n, M, plogis(pr[['mu']] + pr[['sigma']] * rnorm(n))) }
  else stop('mechanism')
  list(M = matrix(as.integer(M), R, C), Y = matrix(as.integer(Y), R, C)) }
# units of class 1 among the m units of each of n parts: beta-binomial with mean share s and membership correlation mix
# (mix 0: binomial, the classes mixed at random; mix 1: every part holds one class)
rcls <- function(n, m, s, mix) { if (mix >= 1) return(as.integer(m) * rbinom(n, 1, s)); if (mix <= 0) return(rbinom(n, as.integer(m), s)); th <- 1 / mix - 1; rbinom(n, as.integer(m), rbeta(n, s * th, (1 - s) * th)) }

# ---------- analyses (vectorized over the R simulated studies) ----------
bbtail <- function(M, q, rho, E) .C('bbtail', as.integer(nrow(M)), as.integer(ncol(M)), as.integer(M), as.double(q), as.double(rho), as.integer(E), out = double(nrow(M)))$out
# P value of the exact beta-binomial test, P(E <= observed errors). A study whose observed proportion of correct calls is at or below the null
# value cannot reject: its P value is far above alpha (the `check` mode shows at least 0.25 over a wide grid), so its convolution is skipped
# and the P value is reported as 1. This saves computing time and changes no decision.
tail_p <- function(M, q, rho, E, N) { out <- rep(1, nrow(M)); i <- which(E < N * q & N > 0); if (length(i)) out[i] <- bbtail(M[i, , drop = FALSE], q, rho[i], E[i]); out }
stats <- function(M, Y, p0) {
  N <- rowSums(M); S <- rowSums(Y); Ce <- rowSums(M > 0L); ph <- S / N
  ssr <- rowSums((Y - ph * M)^2); v <- Ce / (Ce - 1) * ssr / N^2; se <- sqrt(v)
  z <- ifelse(se > 0, (ph - p0) / se, ifelse(ph > p0, Inf, -Inf))
  zl <- ifelse(se > 0, (qlogis(ph) - qlogis(p0)) * ph * (1 - ph) / se, ifelse(ph > p0, Inf, -Inf))
  # ANOVA estimator of the intraclass correlation (Ridout 1999), truncated to [0, 0.999]
  Mi <- M; Mi[Mi == 0L] <- NA; sy2 <- rowSums(Y^2 / Mi, na.rm = TRUE)
  msb <- (sy2 - S^2 / N) / (Ce - 1); msw <- (S - sy2) / (N - Ce); m0 <- (N - rowSums(M^2) / N) / (Ce - 1)
  rh <- (msb - msw) / (msb + (m0 - 1) * msw); rh[!is.finite(rh)] <- 0; rh <- pmin(pmax(rh, 0), 0.999)
  list(N = N, S = S, Ce = Ce, ph = ph, se = se, z = z, zl = zl, rho = rh) }
# rho_true: the within-part correlation entered in SCOPE (the planned analyses Bknown and Dknown take it as known)
analyse <- function(M, Y, p0, rho_true, known = TRUE) {
  s <- stats(M, Y, p0); ok <- s$Ce >= 2; allc <- s$S == s$N; tc <- suppressWarnings(qt(1 - ALPHA, pmax(s$Ce - 1, 1)))
  hu <- (s$S - s$N * p0) / sqrt(p0 * (1 - p0) * rowSums(M * (1 + (M - 1) * s$rho)))
  zk <- (s$S - s$N * p0) / sqrt(p0 * (1 - p0) * rowSums(M * (1 + (M - 1) * rho_true)))
  out <- list(
    Az = allc | (ok & s$z > qnorm(1 - ALPHA)),
    At = allc | (ok & s$z > tc),
    Alogit = allc | (ok & s$zl > tc),
    B = allc | (ok & tail_p(M, 1 - p0, s$rho, s$N - s$S, s$N) <= ALPHA + 1e-12),
    D = allc | (ok & hu > qnorm(1 - ALPHA)),
    C = pbinom(s$S - 1, s$N, p0, lower.tail = FALSE) <= ALPHA + 1e-12)
  if (known) { out$Bknown <- (s$N > 0) & (tail_p(M, 1 - p0, rep(rho_true, nrow(M)), s$N - s$S, s$N) <= ALPHA + 1e-12); out$Dknown <- (s$N > 0) & (zk > qnorm(1 - ALPHA)) }
  attr(out, 'desc') <- c(meanN = mean(s$N), sdN = sd(s$N), meanC = mean(s$Ce), meanRho = mean(s$rho), medRho = median(s$rho), rho0 = mean(s$rho == 0), meanP = mean(s$ph), varP = var(s$ph))
  out }
ANALYSES <- c('Bknown', 'Dknown', 'At', 'Az', 'Alogit', 'B', 'D', 'C')

# ---------- independent exact values (lbeta / lchoose pmf and direct convolution, as in scripts/v9332_units_sim.R) ----------
bbpmf <- function(m, p, rho) { if (rho >= 1) { v <- numeric(m + 1); v[1] <- 1 - p; v[m + 1] <- p; return(v) }
  if (rho <= 0) return(dbinom(0:m, m, p)); a <- p * (1 / rho - 1); b <- (1 - p) * (1 / rho - 1); x <- 0:m; exp(lchoose(m, x) + lbeta(x + a, m - x + b) - lbeta(a, b)) }
sumdist <- function(ms, p, rho) { d <- 1; for (m in ms) d <- pmax(convolve(d, rev(bbpmf(m, p, rho)), type = 'open'), 0); d }
exact_oc <- function(m, C, p0, p1, rho) { d0 <- sumdist(rep(m, C), p0, rho); d1 <- sumdist(rep(m, C), p1, rho); t0 <- rev(cumsum(rev(d0))); k <- which(t0 <= ALPHA + 1e-12)[1]
  c(critical = k - 1, size = sum(d0[k:length(d0)]), power = sum(d1[k:length(d1)])) }
# the clustered score test with a known correlation and equal yields: its exact size and power from the same convolution
score_oc <- function(m, C, p0, p1, rho) { N <- m * C; d0 <- sumdist(rep(m, C), p0, rho); d1 <- sumdist(rep(m, C), p1, rho)
  z <- ((0:N) - N * p0) / sqrt(p0 * (1 - p0) * N * (1 + (m - 1) * rho)); k <- which(z > qnorm(1 - ALPHA))[1]
  c(critical = k - 1, size = sum(d0[k:length(d0)]), power = sum(d1[k:length(d1)])) }

# ---------- SCOPE's plans ----------
SV <- jsonlite::fromJSON(file.path(dir, 'results', 'scope-values.json'), simplifyVector = TRUE)
sv <- SV$rows; svm <- SV$mixed; stopifnot(SV$scopeVersion == '93.370', all(sv$rho_mix == 1))
plan_row <- function(claim, rule, cv, rho, mix = 1) { t <- if (mix >= 1) sv else svm
  r <- t[t$claim == claim & t$rule == rule & t$cv_u == cv & abs(t$rho_u - rho) < 1e-9 & abs(t$rho_mix - mix) < 1e-9, ]; stopifnot(nrow(r) == 1); r }
# parts simulated: mechanisms 1, 2, 3 and 5 hold one class per part (Class clustering within parts = 1): the whole parts that hold one class's
# units; mechanism 4 mixes the classes within parts (Class clustering 0.20 entered): the total on SCOPE's Parts card
first <- function(x) if (is.matrix(x)) x[1, 1] else if (is.list(x)) x[[1]][1] else x[1]      # first element of a per-class array read from JSON
plan_parts <- function(claim, rule, cv, rho, mech = '1') if (mech == '4') plan_row(claim, rule, cv, rho, 0.20)$partsTotalPage else plan_row(claim, rule, cv, rho, 1)$partsOneClass

cells <- list(); id <- 0L
for (claim in c('primary', 'secondary')) for (mech in if (claim == 'primary') c('1', '2', '3a', '3b', '4', '5') else c('1', '2'))
  for (rho in c(0.02, 0.10, 0.40)) for (rule in c('score', 'exact')) for (hyp in c('null', 'alt')) {
    id <- id + 1L; cv <- if (mech %in% c('2', '3a', '3b')) 0.5 else 0
    p0 <- if (claim == 'primary') 0.90 else 0.75; p1 <- if (claim == 'primary') 0.95 else 0.85
    cells[[id]] <- list(cell = id, claim = claim, mech = mech, rho = rho, rule = rule, hyp = hyp, cv = cv, p0 = p0, p1 = p1, parts = plan_parts(claim, rule, cv, rho, mech), mix_entered = if (mech == '4') 0.20 else 1) }
run_cell <- function(cl, nsim = NSIM, known = TRUE) {
  set.seed(BASE_SEED + cl$cell); t0 <- proc.time()[[3]]
  ptrue <- if (cl$hyp == 'null') cl$p0 else cl$p1; acc <- NULL; desc <- 0; chunk <- 5000L; done <- 0L
  while (done < nsim) { r <- min(chunk, nsim - done); g <- gen(cl$mech, r, cl$parts, ptrue, cl$rho)
    a <- analyse(g$M, g$Y, cl$p0, cl$rho, known); k <- vapply(a, sum, 0)
    acc <- if (is.null(acc)) k else acc + k; desc <- desc + attr(a, 'desc') * r; done <- done + r }
  desc <- desc / nsim
  data.frame(cell = cl$cell, claim = cl$claim, mechanism = cl$mech, rho_u = cl$rho, plan = cl$rule, hypothesis = cl$hyp, p0 = cl$p0, p_true = ptrue, parts = cl$parts, cv_entered = cl$cv, rho_mix_entered = cl$mix_entered,
    analysis = names(acc), rejections = as.integer(acc), n_sim = nsim, rate = as.numeric(acc) / nsim, mcse = sqrt(as.numeric(acc) / nsim * (1 - as.numeric(acc) / nsim) / nsim),
    mean_units = desc[['meanN']], sd_units = desc[['sdN']], mean_parts_with_units = desc[['meanC']], mean_rho_hat = desc[['meanRho']], median_rho_hat = desc[['medRho']], share_rho_hat_zero = desc[['rho0']], mean_p_hat = desc[['meanP']],
    seed = BASE_SEED + cl$cell, seconds = round(proc.time()[[3]] - t0, 1), row.names = NULL) }
order_out <- function(out) out[order(out$cell, match(out$analysis, ANALYSES)), ]
session <- function(file, t0, extra = NULL) writeLines(c(capture.output(sessionInfo()), '', paste('geepack', packageVersion('geepack')), paste('sandwich', packageVersion('sandwich')), paste('jsonlite', packageVersion('jsonlite')),
  paste('Simulated studies per cell and hypothesis:', NSIM), paste('Base seed:', BASE_SEED), extra, paste('Elapsed (minutes):', round(as.numeric(difftime(Sys.time(), t0, units = 'mins')), 1))), file.path(dir, file))

# ---------- part 2: two classes planned together, classes mixed within parts ----------
# Every part holds 25 units; the units of class 1 are beta-binomial (share 0.5, class clustering mix_true); sensitivity is measured on the
# units of class 1 and specificity on the units of class 2; the correct calls of each endpoint in a part are beta-binomial (rho_u), drawn
# independently for the two endpoints. Both endpoints are at p0 under the null and at p1 under the alternative.
jcells <- list(); id <- 2000L
for (rule in c('score', 'exact')) for (mix in c(0.25, 0)) for (rho in c(0, 0.02, 0.10, 0.40)) for (hyp in c('null', 'alt')) { id <- id + 1L; r <- plan_row('primary', rule, 0, rho, mix)
  jcells[[length(jcells) + 1L]] <- list(cell = id, scenario = 'as planned', rule = rule, mix_planned = mix, mix_true = mix, rho = rho, hyp = hyp, parts = r$partsTotalPage, units = r$totalCard, n0 = r$n0, D_se = first(r$dSe), D_sp = first(r$dSp), D = r$D) }
# a class clustering entered too low (expected to fall short; reported, not part of the criterion)
for (rule in c('score', 'exact')) for (mm in list(c(0, 0.25), c(0.25, 0.50))) for (rho in c(0.10, 0.40)) for (hyp in c('null', 'alt')) { id <- id + 1L; r <- plan_row('primary', rule, 0, rho, mm[1])
  jcells[[length(jcells) + 1L]] <- list(cell = id, scenario = 'class clustering entered too low', rule = rule, mix_planned = mm[1], mix_true = mm[2], rho = rho, hyp = hyp, parts = r$partsTotalPage, units = r$totalCard, n0 = r$n0, D_se = first(r$dSe), D_sp = first(r$dSp), D = r$D) }
run_joint <- function(cl, nsim = NSIM) {
  set.seed(BASE_SEED + cl$cell); t0 <- proc.time()[[3]]; p0 <- 0.90; p1 <- 0.95; ptrue <- if (cl$hyp == 'null') p0 else p1
  acc <- list(Se = NULL, Sp = NULL); both <- c(Bknown = 0, Dknown = 0); either <- c(Bknown = 0, Dknown = 0); d <- list(Se = 0, Sp = 0); ph <- list(Se = NULL, Sp = NULL); nn <- list(Se = NULL, Sp = NULL); chunk <- 5000L; done <- 0L
  while (done < nsim) { r <- min(chunk, nsim - done); n <- r * cl$parts
    M1 <- rcls(n, MU, 0.5, cl$mix_true); M2 <- as.integer(MU) - M1
    Y1 <- rbb(M1, ptrue, cl$rho); Y2 <- rbb(M2, ptrue, cl$rho)
    a <- list(Se = analyse(matrix(as.integer(M1), r), matrix(as.integer(Y1), r), p0, cl$rho), Sp = analyse(matrix(as.integer(M2), r), matrix(as.integer(Y2), r), p0, cl$rho))
    for (e in c('Se', 'Sp')) { k <- vapply(a[[e]], sum, 0); acc[[e]] <- if (is.null(acc[[e]])) k else acc[[e]] + k; d[[e]] <- d[[e]] + attr(a[[e]], 'desc') * r }
    for (an in c('Bknown', 'Dknown')) { both[an] <- both[an] + sum(a$Se[[an]] & a$Sp[[an]]); either[an] <- either[an] + sum(a$Se[[an]] | a$Sp[[an]]) }
    ph$Se <- c(ph$Se, rowSums(matrix(Y1, r)) / rowSums(matrix(M1, r))); ph$Sp <- c(ph$Sp, rowSums(matrix(Y2, r)) / rowSums(matrix(M2, r)))
    nn$Se <- c(nn$Se, rowSums(matrix(M1, r))); nn$Sp <- c(nn$Sp, rowSums(matrix(M2, r))); done <- done + r }
  mk <- function(endpoint, analysis, rej, N, P) data.frame(cell = cl$cell, scenario = cl$scenario, plan = cl$rule, rho_u = cl$rho, rho_mix_planned = cl$mix_planned, rho_mix_true = cl$mix_true, hypothesis = cl$hyp, p0 = p0, p_true = ptrue,
    parts = cl$parts, units_planned = cl$units, n0 = cl$n0, endpoint = endpoint, D_model = if (endpoint == 'Sp') cl$D_sp else cl$D_se, analysis = analysis, rejections = as.integer(rej), n_sim = nsim, rate = as.numeric(rej) / nsim,
    mcse = sqrt(as.numeric(rej) / nsim * (1 - as.numeric(rej) / nsim) / nsim), mean_units = if (is.null(N)) NA else mean(N), sd_units = if (is.null(N)) NA else sd(N), min_units = if (is.null(N)) NA else min(N),
    share_below_n0D = if (is.null(N)) NA else mean(N < cl$n0 * (if (endpoint == 'Sp') cl$D_sp else cl$D_se) - 1e-9),
    # empirical design effect: variance of the unit-weighted estimate x mean eligible units / [p (1 - p)]; its standard error from the normal approximation of a variance
    D_empirical = if (is.null(P)) NA else var(P[N > 0]) * mean(N[N > 0]) / (ptrue * (1 - ptrue)), D_empirical_se = if (is.null(P)) NA else var(P[N > 0]) * mean(N[N > 0]) / (ptrue * (1 - ptrue)) * sqrt(2 / (sum(N > 0) - 1)),
    seed = BASE_SEED + cl$cell, row.names = NULL)
  out <- NULL
  for (e in c('Se', 'Sp')) for (an in names(acc[[e]])) out <- rbind(out, mk(e, an, acc[[e]][[an]], nn[[e]], ph[[e]]))
  for (an in c('Bknown', 'Dknown')) { out <- rbind(out, mk('both endpoints', an, both[[an]], NULL, NULL)); out <- rbind(out, mk('either endpoint', an, either[[an]], NULL, NULL)) }
  out$seconds <- round(proc.time()[[3]] - t0, 1); out }

mode <- commandArgs(trailingOnly = TRUE)[1]
if (identical(mode, 'check')) {
  sink(file.path(dir, 'results', 'k-checks.txt'), split = TRUE)
  cat('Validation study (k): code checks (own seeds; not part of the simulations)\n\n')
  cat(sprintf('Truncated negative binomial yields: mean %.4f, CV %.4f (size %.4f)\n', tnb_mean, tnb_cv, NB_SIZE))
  # (1) robust variance against sandwich and geepack, 200 studies of mechanism 2 at rho 0.10 with 35 parts
  suppressPackageStartupMessages({ library(sandwich); library(geepack) }); set.seed(91001); g <- gen('2', 200L, 35L, 0.92, 0.10); s <- stats(g$M, g$Y, 0.90); dmax <- c(hc0adj = 0, hc0 = 0, gee_id = 0, gee_logit_est = 0, gee_logit_se = 0)
  for (i in 1:200) { m <- g$M[i, ]; y <- g$Y[i, ]; dat <- data.frame(y = unlist(mapply(function(mm, yy) c(rep(1, yy), rep(0, mm - yy)), m, y, SIMPLIFY = FALSE)), part = rep(seq_along(m), m))
    f <- lm(y ~ 1, dat); C <- length(m); mine <- s$se[i]
    dmax['hc0adj'] <- max(dmax['hc0adj'], abs(sqrt(vcovCL(f, cluster = ~part, type = 'HC0', cadjust = TRUE)[1, 1]) - mine))
    dmax['hc0'] <- max(dmax['hc0'], abs(sqrt(vcovCL(f, cluster = ~part, type = 'HC0', cadjust = FALSE)[1, 1]) - mine * sqrt((C - 1) / C)))
    if (i <= 50) { ge <- summary(geeglm(y ~ 1, id = part, data = dat, family = gaussian, corstr = 'independence'))$coefficients; dmax['gee_id'] <- max(dmax['gee_id'], abs(ge[1, 'Std.err'] - mine * sqrt((C - 1) / C)))
      gl <- summary(geeglm(y ~ 1, id = part, data = dat, family = binomial, corstr = 'independence'))$coefficients
      dmax['gee_logit_est'] <- max(dmax['gee_logit_est'], abs(gl[1, 'Estimate'] - qlogis(s$ph[i]))); dmax['gee_logit_se'] <- max(dmax['gee_logit_se'], abs(gl[1, 'Std.err'] - mine * sqrt((C - 1) / C) / (s$ph[i] * (1 - s$ph[i])))) } }
  cat('\n(1) Largest absolute difference of the cluster-robust standard error, direct implementation against packages:\n'); print(signif(dmax, 3))
  cat('    hc0adj: sandwich::vcovCL HC0 with C/(C-1), 200 studies; hc0: without it; gee_id / gee_logit_*: geepack::geeglm independence, 50 studies\n')
  stopifnot(dmax[c('hc0adj', 'hc0')] < 1e-10, dmax['gee_id'] < 1e-6, dmax['gee_logit_est'] < 1e-5, dmax['gee_logit_se'] < 1e-5)
  # (2) the C convolution against independent R code: equal yields and unequal yields, several correlations and observed counts
  set.seed(91002); worst <- 0
  for (k in 1:60) { C <- sample(5:40, 1); ms <- if (k %% 2) rep(25L, C) else as.integer(rtnb(C)); rho <- c(0, 0.02, 0.1, 0.4, 0.8)[1 + k %% 5]; p0 <- c(0.9, 0.75)[1 + k %% 2]
    d <- sumdist(ms, p0, rho); N <- sum(ms); for (S in unique(pmin(N, pmax(0, round(N * p0 + c(-2, 0, 1, 2, 3) * sqrt(N * p0 * (1 - p0) * (1 + 24 * rho))))))) {
      ref <- sum(d[(S + 1):(N + 1)]); mine <- bbtail(matrix(ms, 1), 1 - p0, rho, N - S); worst <- max(worst, abs(ref - mine)) } }
  cat(sprintf('\n(2) C convolution against independent R convolution (60 configurations, 5 observed counts each): largest absolute difference of the P value %.3g\n', worst)); stopifnot(worst < 1e-9)
  # (3) generators: marginal sensitivity, intraclass correlation and yields
  set.seed(91003); cat('\n(3) Generator moments from 200,000 simulated parts each (target mean; ANOVA intraclass correlation of the pooled sample):\n')
  for (mech in c('1', '2', '3a', '3b', '4', '5')) for (rho in c(0.02, 0.10, 0.40)) { g <- gen(mech, 1L, 200000L, 0.90, rho); s <- stats(g$M, g$Y, 0.90)
    cat(sprintf('    mechanism %-2s rho %.2f: unit-weighted sensitivity %.4f (target 0.9000), ANOVA rho %.4f, eligible units per part mean %.2f CV %.3f, parts without eligible units %.4f\n', mech, rho, s$ph, s$rho, mean(g$M), sd(g$M) / mean(g$M), mean(g$M == 0))) }
  cat('\n    informative-yield intercepts a (g = +0.5, -0.5) at p = 0.90, 0.95: ', sprintf('%.4f', c(inf_a(0.90, 0.5), inf_a(0.90, -0.5), inf_a(0.95, 0.5), inf_a(0.95, -0.5))), '\n')
  cat('    logit-normal (mu, sigma) at p = 0.90 / 0.95:\n'); for (rho in c(0.02, 0.10, 0.40)) cat(sprintf('      rho %.2f: (%.4f, %.4f) / (%.4f, %.4f)\n', rho, ln_par(0.90, rho)[1], ln_par(0.90, rho)[2], ln_par(0.95, rho)[1], ln_par(0.95, rho)[2]))
  # (4) class yields: the share of class 1, the class clustering (ANOVA intraclass correlation of class membership) and E[M^2]/E[M], which sets the design effect
  set.seed(91004); cat('\n(4) Class-yield generator, 200,000 simulated parts of 25 units each (class share 0.5):\n')
  for (mix in c(0, 0.20, 0.25, 0.50, 1)) { M1 <- if (abs(mix - 0.20) < 1e-12) rbinom(200000L, 25L, rbeta(200000L, 2, 2)) else rcls(200000L, 25, 0.5, mix); s <- stats(matrix(25L, 1, 200000L), matrix(as.integer(M1), 1), 0.5)
    r2 <- mean(M1^2) / mean(M1); a <- 0.5 + 0.5 * mix
    cat(sprintf('    class clustering %.2f%s: share %.4f, ANOVA correlation of class membership %.4f, E[M^2]/E[M] %.3f (model (1 - a) + 25 a = %.3f, a = s + (1 - s) rho_mix), parts without units of class 1 %.4f\n', mix, if (abs(mix - 0.20) < 1e-12) ' (mechanism 4: Beta(2, 2) share)' else '', s$ph, s$rho, r2, (1 - a) + 25 * a, mean(M1 == 0)))
    stopifnot(abs(s$ph - 0.5) < 0.005, abs(s$rho - mix) < 0.01, abs(r2 - ((1 - a) + 25 * a)) < 0.1) }
  # (5) exact size and power of the two planned tests (within-part correlation known) at SCOPE's parts, one class per part (mechanism 1), independent R code
  cat('\n(5) Exact operating characteristics of the planned tests with a known correlation at SCOPE\'s parts (25 eligible units per part; independent R code):\n'); ex <- NULL
  for (claim in c('primary', 'secondary')) for (rule in c('score', 'exact')) for (rho in c(0.02, 0.10, 0.40)) { p0 <- if (claim == 'primary') 0.90 else 0.75; p1 <- if (claim == 'primary') 0.95 else 0.85
    C <- plan_parts(claim, rule, 0, rho); o <- exact_oc(25, C, p0, p1, rho); z <- score_oc(25, C, p0, p1, rho)
    ex <- rbind(ex, data.frame(claim = claim, plan = rule, rho_u = rho, parts = C, critical = o[['critical']], exact_size = o[['size']], exact_power = o[['power']], score_critical = z[['critical']], score_size = z[['size']], score_power = z[['power']])) }
  print(ex, digits = 5, row.names = FALSE); write.csv(ex, file.path(dir, 'results', 'k-exact-known-rho.csv'), row.names = FALSE)
  cat('    critical, exact_size, exact_power: the exact beta-binomial test; score_*: the clustered score test with the known correlation (same convolution)\n')
  # (6) the shortcut of tail_p: the P value of a study whose observed proportion equals the largest value not above the null proportion
  set.seed(91006); pmin6 <- 1; n6 <- 0L
  for (C in c(2L, 5L, 8L, 14L, 30L, 98L, 244L)) for (yl in c('equal', 'variable', 'mixed')) for (rho in c(0, 0.02, 0.10, 0.40, 0.999)) for (p0 in c(0.90, 0.75)) {
    ms <- if (yl == 'equal') rep(25L, C) else if (yl == 'variable') as.integer(rtnb(C)) else pmax(1L, rbinom(C, 25L, rbeta(C, 2, 2))); N <- sum(ms); S <- floor(N * p0 + 1e-9)
    pv <- bbtail(matrix(ms, 1), 1 - p0, rho, N - S); pmin6 <- min(pmin6, pv); n6 <- n6 + 1L }
  cat(sprintf('\n(6) Shortcut of the exact test: smallest P value of a study whose observed proportion is at or just below the null proportion, over %d configurations (2 to 244 parts; equal, variable and mixed yields; correlation 0 to 0.999): %.3f\n', n6, pmin6)); stopifnot(pmin6 > 0.25)
  cat('\nAll checks passed.\n'); sink()
} else if (identical(mode, 'main')) {
  t0 <- Sys.time(); ord <- order(-vapply(cells, function(c) c$parts, 0))     # largest cells first, for an even load
  res <- mclapply(cells[ord], run_cell, mc.cores = 2, mc.preschedule = FALSE)
  bad <- vapply(res, function(r) !is.data.frame(r), TRUE); if (any(bad)) { print(res[bad]); stop('a cell failed') }
  out <- order_out(do.call(rbind, res))
  write.csv(out, file.path(dir, 'results', 'k-main.csv'), row.names = FALSE)
  mech <- data.frame(mechanism = c('1', '2', '3a', '3b', '4', '5'), description = c('planning model: 25 eligible units of one class per part, beta-binomial correct calls',
    sprintf('variable yields: zero-truncated negative binomial, mean %.3f, CV %.4f, independent of accuracy', tnb_mean, tnb_cv),
    'informative yields: as 2, error odds x exp(0.5) = 1.65 per SD of part size (larger parts less accurate)', 'informative yields: as 2, error odds x exp(-0.5) = 0.61 per SD of part size (larger parts more accurate)',
    'mixed truth classes: 25 units per part, positive share Beta(2, 2) (class clustering 0.20), eligible units binomial', 'logit-normal part accuracy with the same mean and intraclass correlation, 25 eligible units per part'))
  write.csv(mech, file.path(dir, 'results', 'k-mechanisms.csv'), row.names = FALSE)
  session('R-session.txt', t0, 'Run: k_sim.R main')
  cat('cells', length(cells), 'rows', nrow(out), 'elapsed min', round(as.numeric(difftime(Sys.time(), t0, units = 'mins')), 1), '\n')
} else if (identical(mode, 'joint')) {
  t0 <- Sys.time(); res <- mclapply(jcells[order(-vapply(jcells, function(c) c$parts, 0))], run_joint, mc.cores = 2, mc.preschedule = FALSE)
  bad <- vapply(res, function(r) !is.data.frame(r), TRUE); if (any(bad)) { print(res[bad]); stop('a cell failed') }
  out <- do.call(rbind, res); out <- out[order(out$cell, match(out$endpoint, c('Se', 'Sp', 'both endpoints', 'either endpoint')), match(out$analysis, ANALYSES)), ]
  write.csv(out, file.path(dir, 'results', 'k-joint.csv'), row.names = FALSE)
  session('R-session-joint.txt', t0, 'Run: k_sim.R joint (seeds 20261122 + 2000 + cell number)')
  cat('joint cells', length(jcells), 'rows', nrow(out), 'elapsed min', round(as.numeric(difftime(Sys.time(), t0, units = 'mins')), 1), '\n')
} else if (identical(mode, 'more-parts')) {
  # exploratory (protocol section 11): more parts than SCOPE's exact plan, mechanisms 1 and 2, primary claim
  t0 <- Sys.time(); ac <- list(); id <- 1000L
  for (mech in c('1', '2')) for (rho in c(0.02, 0.10, 0.40)) for (f in c(1.15, 1.30, 1.50, 1.75, 2.00)) for (hyp in c('null', 'alt')) { id <- id + 1L; cv <- if (mech == '2') 0.5 else 0; base <- plan_parts('primary', 'exact', cv, rho)
    ac[[length(ac) + 1]] <- list(cell = id, claim = 'primary', mech = mech, rho = rho, rule = sprintf('exact x %.2f', f), hyp = hyp, cv = cv, p0 = 0.90, p1 = 0.95, parts = as.integer(ceiling(base * f - 1e-9)), factor = f, base = base, mix_entered = 1) }
  res <- mclapply(ac[order(-vapply(ac, function(c) c$parts, 0))], function(cl) cbind(run_cell(cl, known = FALSE), factor = cl$factor, scope_parts = cl$base), mc.cores = 2, mc.preschedule = FALSE)   # the analyses that estimate the correlation only
  bad <- vapply(res, function(r) !is.data.frame(r), TRUE); if (any(bad)) { print(res[bad]); stop('a cell failed') }
  out <- order_out(do.call(rbind, res))
  write.csv(out, file.path(dir, 'results', 'k-more-parts.csv'), row.names = FALSE)
  session('R-session-more-parts.txt', t0, 'Run: k_sim.R more-parts (seeds 20261122 + 1000 + cell number)')
  cat('more-parts cells', length(ac), 'rows', nrow(out), '\n')
} else stop('usage: k_sim.R check | main | joint | more-parts')
