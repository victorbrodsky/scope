# Validation study (e): imperfect-reference designs under conditional independence.
# Independent R simulation of the analysis SCOPE's methods paragraph specifies, at the evaluable counts SCOPE plans.
# Protocol: ../protocol.md (ADEMP). Run from the repository root:
#   Rscript validation/studies/e-imperfect-reference/scripts/sim_imperfect_reference.R
# Reads results/scope-values.json (written by scripts/scope_values.js); writes results/sim-main.csv, sim-sensitivity.csv,
# sim-simultaneous.csv, model-check.csv, exact-enumeration.csv, dgm-check.csv and ../R-session.txt.
# Base R + jsonlite only (no matrix library calls); single core.

suppressWarnings(suppressMessages(library(jsonlite)))
DIR  <- "validation/studies/e-imperfect-reference"
RES  <- file.path(DIR, "results")
svf  <- fromJSON(file.path(RES, "scope-values.json"), simplifyVector = FALSE)
sv   <- svf$designs
NSIM <- 100000L
SEED <- 20261122L
stopifnot(all(vapply(sv, function(g) identical(g$version, "93.370"), logical(1))))
t_start <- Sys.time(); say <- function(...) cat(format(Sys.time(), "%H:%M:%S"), ..., "\n")

## ------------------------------------------------------------------ analysis (independent implementation) -----------
wilson <- function(x, n, z) {            # Wilson score limits of x / n at normal quantile z (vectorized)
  p <- x / n; z2 <- z * z; den <- 1 + z2 / n; ctr <- (p + z2 / (2 * n)) / den
  hw <- z * sqrt(pmax(0, p * (1 - p) / n + z2 / (4 * n * n))) / den
  list(p = p, lo = ctr - hw, hi = ctr + hw)
}
clopper <- function(x, n, z) {           # Clopper-Pearson limits with tail area 1 - pnorm(z) on each side
  tail <- pnorm(-z); p <- x / n
  lo <- ifelse(x <= 0, 0, qbeta(tail, pmax(x, 1e-300), n - x + 1))
  hi <- ifelse(x >= n, 1, qbeta(1 - tail, x + 1, pmax(n - x, 1e-300)))
  list(p = p, lo = lo, hi = hi)
}
limits <- function(x, n, z, rule) if (identical(rule, "exact")) clopper(x, n, z) else wilson(x, n, z)
# MOVER limits of c0 + sum_i c_i p_i for independent proportions (Zou & Donner 2008); `extra` adds a width-only term
mover <- function(c0, cs, comps, extra_lo = 0, extra_hi = 0) {
  est <- c0; dl <- extra_lo; du <- extra_hi
  for (i in seq_along(cs)) {
    k <- comps[[i]]; ci <- cs[[i]]
    est <- est + ci * k$p
    # the limit nearer the lower (upper) bound of the combination: a scalar coefficient must not go through ifelse(),
    # which would return a single value instead of one per simulated study
    if (length(ci) == 1L) { near_lo <- if (ci >= 0) k$lo else k$hi; near_hi <- if (ci >= 0) k$hi else k$lo }
    else { near_lo <- ifelse(ci >= 0, k$lo, k$hi); near_hi <- ifelse(ci >= 0, k$hi, k$lo) }
    dl <- dl + (ci * (k$p - near_lo))^2; du <- du + (ci * (near_hi - k$p))^2
  }
  list(est = est, lo = est - sqrt(dl), hi = est + sqrt(du))
}
# Two classes, enriched (reference-stratified) sampling, prevalence pi known: corrected Se and Sp with MOVER limits
corrected_enriched <- function(xp, np, xn, nn, pi, a, b, z, rule = "wilson") {
  r <- pi * a + (1 - pi) * (1 - b); wp <- pi * a / r; wm <- pi * (1 - a) / (1 - r); d <- wp - wm
  U <- limits(xp, np, z, rule); V <- limits(xn, nn, z, rule)
  list(se = mover(0, list((1 - wm) / d, -(1 - wp) / d), list(U, V)),
       sp = mover(1, list(wm / d, -wp / d), list(U, V)))
}
# Natural sampling, prevalence estimated (Rogan & Gladen 1978): k reference-positive of C cases. The reference-positive
# proportion enters the limits through its derivative term, as the methods paragraph prints it:
#   dSe/dr = -b(1 - b)(u - v)/(r + b - 1)^2,  dSp/dr = a(1 - a)(u - v)/(a - r)^2, times the distance of r to its Wilson limit
corrected_natural <- function(xp, k, xn, C, a, b, z, rule = "wilson") {
  np <- k; nn <- C - k; rh <- k / C
  ok <- (k >= 1) & (k <= C - 1) & (rh + b - 1 > 0) & (a - rh > 0)
  np2 <- pmax(np, 1); nn2 <- pmax(nn, 1)
  U <- limits(pmin(xp, np2), np2, z, rule); V <- limits(pmin(xn, nn2), nn2, z, rule); Rr <- limits(k, C, z, rule)
  one <- function(c0, cu, cv, cr) {
    r_lo <- ifelse(cr >= 0, Rr$lo, Rr$hi); r_hi <- ifelse(cr >= 0, Rr$hi, Rr$lo)
    o <- mover(c0, list(cu, cv), list(U, V), extra_lo = (cr * (rh - r_lo))^2, extra_hi = (cr * (r_hi - rh))^2)
    o$est[!ok] <- NA; o$lo[!ok] <- NA; o$hi[!ok] <- NA; o
  }
  D1 <- rh + b - 1; D2 <- a - rh
  list(se = one(0, b * rh / D1, -(1 - b) * (1 - rh) / D1, -b * (1 - b) * (U$p - V$p) / D1^2),
       sp = one(1, (1 - a) * rh / D2, -a * (1 - rh) / D2, a * (1 - a) * (U$p - V$p) / D2^2),
       ok = ok)
}
# Naive analysis: the reference read as the truth
naive <- function(xp, np, xn, nn, z, rule = "wilson") {
  U <- limits(xp, np, z, rule); V <- limits(nn - xn, nn, z, rule)
  list(se = list(est = U$p, lo = U$lo, hi = U$hi), sp = list(est = V$p, lo = V$lo, hi = V$hi))
}
# Three or more classes recruited in fixed numbers per reference class (the methods paragraph): for class k,
#   r_j = pi_j (1 - eps) + (1 - pi_j) eps / (K - 1)            population share of reference class j
#   omega_j = r_j / (1 - r_k), j != k                           population weights of the other reference classes
#   w+ = pi_k a / r_k,  w- = pi_k (1 - a) / (1 - r_k),  a = 1 - eps
#   u = proportion of the cases of reference class k that the AI assigns to k;  v = sum_j omega_j v_j, v_j the same
#   proportion in the cases of reference class j
#   Se = [(1 - w-) u - (1 - w+) v] / (w+ - w-),  Sp = 1 + (w- u - w+ v) / (w+ - w-)
# Limits: u with the rule's limits at n_k; the weighted proportion v with the rule's limits at its effective sample size
#   n_eff = v (1 - v) / T,  T = sum_j omega_j^2 v_j (1 - v_j) / n_j  (its estimated variance),
# at most n_w = 1 / sum_j omega_j^2 / n_j (n_w also when T = 0, or when v is 0 or 1); the Wilson limits of the proportion v at n_eff,
# or the Clopper-Pearson limits with x = v n_eff (the exact rule); the two components combined by MOVER.
weighted_coefs <- function(pis, eps, k) {
  K <- length(pis); r <- pis * (1 - eps) + (1 - pis) * eps / (K - 1); a <- 1 - eps
  wp <- pis[k] * a / r[k]; wm <- pis[k] * (1 - a) / (1 - r[k]); d <- wp - wm
  om <- r / (1 - r[k]); om[k] <- 0
  se <- -(1 - wp) / d * om; se[k] <- (1 - wm) / d
  sp <- -wp / d * om;       sp[k] <- wm / d
  list(r = r, wp = wp, wm = wm, omega = om, se = se, sp = sp)
}
# the weighted proportion v, its estimated variance T, the truncation n_w and the effective sample size n_eff (vectors over studies)
weighted_v <- function(X, n, omega, k) {
  o <- setdiff(seq_along(n), k); V <- 0; Tv <- 0
  for (j in o) { p <- X[, j] / n[j]; V <- V + omega[j] * p; Tv <- Tv + omega[j]^2 * p * (1 - p) / n[j] }
  nw <- 1 / sum(omega[o]^2 / n[o])
  ne <- ifelse(Tv > 0 & V > 0 & V < 1, pmin(nw, V * (1 - V) / pmax(Tv, 1e-300)), nw)
  list(V = V, T = Tv, nw = nw, neff = ne)
}
corrected_weighted <- function(X, n, pis, eps, k, z, rule = "wilson") {   # X[, j] = AI calls "class k" among the n[j] cases of reference class j
  cf <- weighted_coefs(pis, eps, k); d <- cf$wp - cf$wm
  wv <- weighted_v(X, n, cf$omega, k)
  U <- limits(X[, k], n[k], z, rule)                       # the class's own proportion u at n_k
  L <- limits(wv$V * wv$neff, wv$neff, z, rule)            # the weighted proportion v at n_eff
  list(se = mover(0, list((1 - cf$wm) / d, -(1 - cf$wp) / d), list(U, L)),
       sp = mover(1, list(cf$wm / d, -cf$wp / d), list(U, L)), neff = wv$neff, nw = wv$nw)
}
# the planning half-width at the anticipated stratum proportions q (every stratum count in n; the plan SCOPE solves)
plan_halfwidth <- function(q, n, pis, eps, k, z, rule = "wilson") {
  cf <- weighted_coefs(pis, eps, k); d <- cf$wp - cf$wm; o <- setdiff(seq_along(n), k)
  V <- sum(cf$omega[o] * q[o]); Tv <- sum(cf$omega[o]^2 * q[o] * (1 - q[o]) / n[o]); nw <- 1 / sum(cf$omega[o]^2 / n[o])
  ne <- if (Tv > 0 && V > 0 && V < 1) min(nw, V * (1 - V) / Tv) else nw
  U <- limits(q[k] * n[k], n[k], z, rule); L <- limits(V * ne, ne, z, rule)
  se <- mover(0, list((1 - cf$wm) / d, -(1 - cf$wp) / d), list(U, L)); sp <- mover(1, list(cf$wm / d, -cf$wp / d), list(U, L))
  list(se = (se$hi - se$lo) / 2, sp = (sp$hi - sp$lo) / 2, neff = ne, nw = nw, V = V)
}
# The same data analyzed without the weights: the reference-negative cases pooled as recruited (a departure from the stated analysis)
corrected_pooled <- function(X, n, pis, eps, k, z, rule = "wilson") {
  cf <- weighted_coefs(pis, eps, k); o <- setdiff(seq_along(pis), k); d <- cf$wp - cf$wm
  U <- limits(X[, k], n[k], z, rule); V <- limits(rowSums(X[, o, drop = FALSE]), sum(n[o]), z, rule)
  list(se = mover(0, list((1 - cf$wm) / d, -(1 - cf$wp) / d), list(U, V)), sp = mover(1, list(cf$wm / d, -cf$wp / d), list(U, V)))
}

## ------------------------------------------------------------------ data-generating mechanism -----------------------
# Two classes. P(R, T) from first principles. fdep = share of the maximum positive covariance between the AI's and the
# reference's error indicators given D (0 = conditional independence). Returns the 2 x 2 table (rows R = 1, 0; columns T = 1, 0).
joint_rt <- function(pi, Se, Sp, a, b, fdep = 0) {
  eT1 <- 1 - Se; eR1 <- 1 - a; both1 <- eT1 * eR1 + fdep * (min(eT1, eR1) - eT1 * eR1)     # D = 1: both wrong
  eT0 <- 1 - Sp; eR0 <- 1 - b; both0 <- eT0 * eR0 + fdep * (min(eT0, eR0) - eT0 * eR0)     # D = 0: both wrong
  # D = 1: T+R+ = 1 - eT1 - eR1 + both1; T-R+ = eT1 - both1; T+R- = eR1 - both1; T-R- = both1
  # D = 0: T+R+ = both0;                 T-R+ = eR0 - both0; T+R- = eT0 - both0; T-R- = 1 - eT0 - eR0 + both0
  m <- matrix(0, 2, 2, dimnames = list(c("R1", "R0"), c("T1", "T0")))
  m["R1", "T1"] <- pi * (1 - eT1 - eR1 + both1) + (1 - pi) * both0
  m["R1", "T0"] <- pi * (eT1 - both1)           + (1 - pi) * (eR0 - both0)
  m["R0", "T1"] <- pi * (eR1 - both1)           + (1 - pi) * (eT0 - both0)
  m["R0", "T0"] <- pi * both1                   + (1 - pi) * (1 - eT0 - eR0 + both0)
  stopifnot(abs(sum(m) - 1) < 1e-12, all(m >= -1e-15)); m
}
cond_probs <- function(m) list(pu = m["R1", "T1"] / sum(m["R1", ]), pv = m["R0", "T1"] / sum(m["R0", ]), r = sum(m["R1", ]))
# K classes. AI[d, t] = P(AI names t | true class d), RF[d, j] = P(reference names j | true class d), independent given d.
# J[j, t] = P(R = j, T = t) by summing over the true class; the study draws n cases of every reference class j.
kclass <- function(pis, AI, RF) {
  K <- length(pis); J <- array(0, c(K, K))
  for (d in 1:K) J <- J + pis[d] * outer(RF[d, ], AI[d, ])
  stopifnot(abs(sum(J) - 1) < 1e-12, all(abs(rowSums(AI) - 1) < 1e-12), all(abs(rowSums(RF) - 1) < 1e-12), all(AI >= -1e-15), all(RF >= -1e-15))
  list(pR = rowSums(J), pT_given_R = J / rowSums(J))
}
even <- function(K, pc) { m <- matrix((1 - pc) / (K - 1), K, K); diag(m) <- pc; m }       # right with probability pc, errors spread evenly
# one-against-the-rest sensitivity and specificity of every class in the population (the estimands)
truth_ovr <- function(pis, AI) { K <- length(pis); list(se = diag(AI), sp = vapply(1:K, function(k) 1 - sum(pis[-k] * AI[-k, k]) / sum(pis[-k]), 0)) }
# AI matrix with the column of class k set to a sensitivity s_k and a false-positive rate f_k in every other true class;
# each row keeps its diagonal where it can and spreads the remainder evenly over the remaining classes
ai_with_class <- function(K, pc, k, s_k, f_k) {
  AI <- even(K, pc)
  AI[k, ] <- (1 - s_k) / (K - 1); AI[k, k] <- s_k
  for (d in setdiff(1:K, k)) { rest <- setdiff(1:K, c(d, k)); AI[d, k] <- f_k; AI[d, d] <- pc; if (length(rest)) AI[d, rest] <- (1 - pc - f_k) / length(rest) else AI[d, d] <- 1 - f_k }
  AI
}

mcse <- function(p, n) sqrt(pmax(p * (1 - p), 0) / n)
rows <- list(); add <- function(...) rows[[length(rows) + 1L]] <<- data.frame(..., stringsAsFactors = FALSE)
simul <- list()
# seeds: the cells of the two-class designs, of the three-class interval designs and of the sensitivity cells S1 to S6 take
# SEED + 1, SEED + 2, ... in the order they are run; the cells with three to five classes added to them take SEED + 101, ...
cell_seed <- 0L; next_seed <- function() { cell_seed <<- cell_seed + 1L; set.seed(SEED + cell_seed); SEED + cell_seed }
cell_seed2 <- 100L; next_seed2 <- function() { cell_seed2 <<- cell_seed2 + 1L; set.seed(SEED + cell_seed2); SEED + cell_seed2 }
# the cells added on 2026-11-25 (tests with the exact rule, the Limited-sample rows) take SEED + 201, SEED + 202, ... in the order they are run
cell_seed3 <- 200L; next_seed3 <- function() { cell_seed3 <<- cell_seed3 + 1L; set.seed(SEED + cell_seed3); SEED + cell_seed3 }
RULES <- c("wilson", "exact")     # three or more classes: every interval cell is analyzed with the Wilson and with the Clopper-Pearson limits

# Summarize one endpoint of a CAP cell
cap_measures <- function(o, truth, W) {
  cov <- !is.na(o$lo) & (o$lo <= truth) & (truth <= o$hi)
  hw <- (o$hi - o$lo) / 2
  list(coverage = mean(cov), miss_low = mean(!is.na(o$hi) & o$hi < truth), miss_high = mean(!is.na(o$lo) & o$lo > truth),
       no_estimate = mean(is.na(o$lo)), hw_ok = !is.na(hw) & (hw <= W + 1e-12), mean_hw = mean(hw, na.rm = TRUE),
       mean_est = mean(o$est, na.rm = TRUE), sd_est = sd(o$est, na.rm = TRUE), share_est_above_1 = mean(o$est > 1, na.rm = TRUE), cov = cov)
}
# miss_below: the interval lies wholly below the true value (its upper limit is too low); miss_above: wholly above it
record_cap <- function(set, cell, scen, cls, res, truthSe, truthSp, W, level, seed, n_txt, K = 2L, min_pos = NA_real_, rule = "wilson") {
  a <- cap_measures(res$se, truthSe, W); b <- cap_measures(res$sp, truthSp, W)
  both <- mean(a$hw_ok & b$hw_ok)
  for (e in list(list("Se", a, truthSe), list("Sp", b, truthSp))) {
    m <- e[[2]]
    add(set = set, cell = cell, scenario = scen, rule = rule, class = cls, endpoint = e[[1]], truth = e[[3]], level = level, counts = n_txt, n_sim = NSIM, seed = seed,
        coverage = m$coverage, coverage_mcse = mcse(m$coverage, NSIM), miss_below = m$miss_low, miss_above = m$miss_high, no_estimate = m$no_estimate,
        width_met = mean(m$hw_ok), width_met_mcse = mcse(mean(m$hw_ok), NSIM), width_met_both = both, width_met_both_mcse = mcse(both, NSIM),
        mean_half_width = m$mean_hw, mean_estimate = m$mean_est, sd_estimate = m$sd_est, share_estimate_above_1 = m$share_est_above_1,
        reject = NA_real_, reject_mcse = NA_real_, p0 = NA_real_, n_classes = K, min_expected_ai_positive = min_pos)
  }
  invisible(list(se = a$cov, sp = b$cov))
}
record_fda <- function(set, cell, scen, cls, endpoint, o, truth, p0, seed, n_txt, K = 2L, rule = "wilson") {
  rej <- !is.na(o$lo) & (o$lo > p0); p <- mean(rej)
  add(set = set, cell = cell, scenario = scen, rule = rule, class = cls, endpoint = endpoint, truth = truth, level = NA_real_, counts = n_txt, n_sim = NSIM, seed = seed,
      coverage = NA_real_, coverage_mcse = NA_real_, miss_below = NA_real_, miss_above = NA_real_, no_estimate = mean(is.na(o$lo)),
      width_met = NA_real_, width_met_mcse = NA_real_, width_met_both = NA_real_, width_met_both_mcse = NA_real_,
      mean_half_width = NA_real_, mean_estimate = mean(o$est, na.rm = TRUE), sd_estimate = sd(o$est, na.rm = TRUE), share_estimate_above_1 = mean(o$est > 1, na.rm = TRUE),
      reject = p, reject_mcse = mcse(p, NSIM), p0 = p0, n_classes = K, min_expected_ai_positive = NA_real_)
}

# draw the agreement counts of NSIM studies
draw_enriched <- function(np, nn, m) { cp <- cond_probs(m); list(xp = rbinom(NSIM, np, cp$pu), xn = rbinom(NSIM, nn, cp$pv)) }
draw_natural  <- function(C, m) { t <- rmultinom(NSIM, C, c(m["R1", "T1"], m["R1", "T0"], m["R0", "T1"], m["R0", "T0"])); list(xp = t[1, ], k = t[1, ] + t[2, ], xn = t[3, ]) }

get <- function(id) sv[[id]]
nint <- function(x) as.integer(ceiling(x - 1e-9))
zc <- function(g) g$hw$z
# the prevalence and the reference's two accuracies the correction of a two-class design uses (class 1 as the positive class,
# or class `cls`); read from the reference model SCOPE publishes with the plan and checked against the inputs
row_of <- function(g, cls = 1L) {
  r <- g$referenceModel$rows[[cls]]; I <- g$inputs
  stopifnot(abs(r$a - (1 - I$epsSe)) < 1e-12, abs(r$b - (1 - I$epsSp)) < 1e-12)
  list(pi = r$pi, a = r$a, b = r$b)
}
# population prevalences of a design with three or more classes: the Population prevalence column, or equal shares when it is blank
pop_prevs <- function(g) { p <- g$design$popPrevs; K <- g$inputs$N; if (is.null(p)) rep(1 / K, K) else { p <- unlist(p); p / sum(p) } }

## ------------------------------------------------------------------ MAIN CELLS: CAP, two classes --------------------
say("main cells: two classes")
for (id in c("E1", "E2", "E3", "E4", "E5", "E8")) {
  g <- get(id); I <- g$inputs; row <- row_of(g); W <- I$W; z <- zc(g)
  np <- g$widthAssurance$nPos; nn <- g$widthAssurance$nNeg
  stopifnot(np == nint(g$nPerClass))
  seed <- next_seed(); m <- joint_rt(row$pi, I$Se, I$Sp, row$a, row$b)
  d <- draw_enriched(np, nn, m)
  res <- corrected_enriched(d$xp, np, d$xn, nn, row$pi, row$a, row$b, z)
  record_cap("main", id, "stated model", 1L, res, I$Se, I$Sp, W, 2 * pnorm(z) - 1, seed, sprintf("%d + %d", np, nn))
}
## natural sampling (E6): class 1 as the positive class; C evaluable cases
{ g <- get("E6"); I <- g$inputs; row <- row_of(g, 1L); W <- I$W; z <- zc(g); C <- g$widthAssurance$cohort
  seed <- next_seed(); m <- joint_rt(row$pi, I$Se, I$Sp, row$a, row$b); d <- draw_natural(C, m)
  res <- corrected_natural(d$xp, d$k, d$xn, C, row$a, row$b, z)
  record_cap("main", "E6", "stated model", 1L, res, I$Se, I$Sp, W, 2 * pnorm(z) - 1, seed, sprintf("cohort %d", C))
  # the other class (class 2 as the positive class, prevalence 0.8): the mirror row
  row2 <- row_of(g, 2L); seed <- next_seed(); m2 <- joint_rt(row2$pi, I$Se, I$Sp, row2$a, row2$b); d2 <- draw_natural(C, m2)
  res2 <- corrected_natural(d2$xp, d2$k, d2$xn, C, row2$a, row2$b, z)
  record_cap("main", "E6", "stated model", 2L, res2, I$Se, I$Sp, W, 2 * pnorm(z) - 1, seed, sprintf("cohort %d", C))
}
## ------------------------------------------------------------------ MAIN CELLS: CAP, three or more classes ----------
# One simulated study: n cases of every reference class, each case's AI result drawn from P(T | R = j) of the joint model.
# All K classes are analyzed on the same study, so the simultaneous coverage of the K intervals is measured as well. Every study is
# analyzed with each rule in `rules` (the Wilson limits SCOPE plans with; the Clopper-Pearson limits of the exact rule on the same data).
model_check <- list()
run_kclass <- function(id, analysis = "weighted", set = "main", scen = "stated model", AI = NULL, RF = NULL, n = NULL, seedfun = next_seed2, cell = id, rules = "wilson") {
  g <- get(id); I <- g$inputs; K <- I$N; W <- I$W; z <- zc(g); eps <- I$epsSe; pis <- pop_prevs(g)
  if (is.null(n)) n <- g$widthAssurance$nPos
  stated <- is.null(AI) && is.null(RF)
  if (is.null(AI)) AI <- even(K, I$Se)
  if (is.null(RF)) RF <- even(K, 1 - eps)
  if (stated) stopifnot(abs(I$Se + (K - 1) * (1 - I$Sp) - 1) < 1e-6, abs(I$epsSe - I$epsSp) < 1e-12)   # the anticipated Se and Sp are those of the simulated classifier
  tr <- truth_ovr(pis, AI); tc <- kclass(pis, AI, RF)
  seed <- seedfun()
  cnt <- lapply(1:K, function(j) rmultinom(NSIM, n, tc$pT_given_R[j, ]))    # cnt[[j]][k, ] = AI calls class k among the n cases with R = j
  for (rule in rules) {
    cs <- matrix(FALSE, NSIM, K); cp <- matrix(FALSE, NSIM, K)
    for (k in 1:K) {
      X <- vapply(1:K, function(j) as.numeric(cnt[[j]][k, ]), numeric(NSIM))
      res <- if (analysis == "weighted") corrected_weighted(X, rep(n, K), pis, eps, k, z, rule) else corrected_pooled(X, rep(n, K), pis, eps, k, z, rule)
      cv <- record_cap(set, cell, scen, k, res, tr$se[k], tr$sp[k], W, 2 * pnorm(z) - 1, seed, sprintf("%d + %d", n, (K - 1L) * n), K = K, min_pos = min(n * tc$pT_given_R[-k, k]), rule = rule)
      cs[, k] <- cv$se; cp[, k] <- cv$sp
      if (stated && analysis == "weighted" && set == "main" && rule == "wilson") {       # the constants of this implementation against those SCOPE publishes with the plan
        cf <- weighted_coefs(pis, eps, k); rm <- g$referenceModel$rows[[k]]
        # the planning half-width of this implementation at the per-class counts SCOPE solved for each endpoint (every stratum at that count)
        nse <- g$hw$se$perRow[[k]]; nsp <- g$hw$sp$perRow[[k]]
        hs <- plan_halfwidth(tc$pT_given_R[, k], rep(nse, K), pis, eps, k, z)$se; hp <- plan_halfwidth(tc$pT_given_R[, k], rep(nsp, K), pis, eps, k, z)$sp
        pn <- plan_halfwidth(tc$pT_given_R[, k], rep(n, K), pis, eps, k, z)
        model_check[[length(model_check) + 1L]] <<- data.frame(cell = cell, class = k,
          max_abs_diff_weights = max(abs(cf$omega - unlist(rm$weights))), max_abs_diff_stratum_proportions = max(abs(tc$pT_given_R[, k] - unlist(rm$strataProp))),
          abs_diff_w_plus = abs(cf$wp - rm$wPos), abs_diff_w_minus = abs(cf$wm - rm$wNeg), abs_diff_reference_share = abs(cf$r[k] - rm$r),
          expectation_Se_minus_truth = sum(cf$se * tc$pT_given_R[, k]) - tr$se[k], expectation_Sp_minus_truth = 1 + sum(cf$sp * tc$pT_given_R[, k]) - tr$sp[k],
          scope_n_Se = nse, planning_half_width_Se_at_scope_n_minus_W = hs - W, scope_n_Sp = nsp, planning_half_width_Sp_at_scope_n_minus_W = hp - W,
          planned_n = n, n_w_at_planned_n = pn$nw, n_eff_at_planned_n = pn$neff, stringsAsFactors = FALSE)
      }
    }
    fam <- 1 - K * (1 - (2 * pnorm(z) - 1))
    a1 <- mean(rowSums(cs) == K); a2 <- mean(rowSums(cp) == K); a3 <- mean(rowSums(cs & cp) == K)
    simul[[length(simul) + 1L]] <<- data.frame(set = set, cell = cell, scenario = scen, rule = rule, n_classes = K, counts = sprintf("%d per reference class", n), family_level = fam, n_sim = NSIM, seed = seed,
      all_Se_cover = a1, all_Se_cover_mcse = mcse(a1, NSIM), all_Sp_cover = a2, all_Sp_cover_mcse = mcse(a2, NSIM), all_Se_and_Sp_cover = a3, all_Se_and_Sp_cover_mcse = mcse(a3, NSIM), stringsAsFactors = FALSE)
  }
}
say("main cells: three classes (interval designs)")
run_kclass("E7", seedfun = next_seed, rules = RULES); run_kclass("E9", seedfun = next_seed, rules = RULES)

## ------------------------------------------------------------------ MAIN CELLS: FDA, two classes --------------------
fda_cell <- function(id, set = "main", scen = "stated model", a_true = NULL, fdep = 0, pi_true = NULL, analysis = "corrected", SeAlt = NULL, SpAlt = NULL, nulls = TRUE, np = NULL, nn = NULL) {
  g <- get(id); I <- g$inputs; nat <- identical(I$sampling, "natural")
  row <- if (I$epsSe > 0 || I$epsSp > 0) row_of(g) else list(pi = 0.5, a = 1, b = 1)
  rule <- if (identical(I$rule, "exact")) "exact" else "wilson"; z <- qnorm(1 - I$alpha); delta <- I$delta
  fin <- g$seSpDesign$final$rows[[1]]
  if (is.null(np)) { np <- fin$nPos; nn <- fin$nNeg }; C <- if (nat) fin$C else NA
  aT <- if (is.null(a_true)) row$a else a_true; bT <- if (is.null(a_true)) row$b else a_true; piT <- if (is.null(pi_true)) row$pi else pi_true
  scenarios <- list(list("alternative", I$Se, I$Sp))
  if (nulls) scenarios <- c(scenarios, list(list("null for Se", I$Se - delta, I$Sp), list("null for Sp", I$Se, I$Sp - delta)))
  if (!is.null(SeAlt)) scenarios <- list(list(sprintf("true Se %.2f, Sp %.2f", SeAlt, SpAlt), SeAlt, SpAlt))
  for (s in scenarios) {
    seed <- next_seed(); m <- joint_rt(piT, s[[2]], s[[3]], aT, bT, fdep)
    if (nat) { d <- draw_natural(C, m); res <- corrected_natural(d$xp, d$k, d$xn, C, row$a, row$b, z, rule); n_txt <- sprintf("cohort %d", C) }
    else { d <- draw_enriched(np, nn, m)
      res <- if (analysis == "naive") naive(d$xp, np, d$xn, nn, z, rule) else corrected_enriched(d$xp, np, d$xn, nn, row$pi, row$a, row$b, z, rule)
      n_txt <- sprintf("%d + %d", np, nn) }
    lab <- paste0(scen, "; ", s[[1]])
    record_fda(set, id, lab, 1L, "Se", res$se, s[[2]], I$Se - delta, seed, n_txt, rule = rule)
    record_fda(set, id, lab, 1L, "Sp", res$sp, s[[3]], I$Sp - delta, seed, n_txt, rule = rule)
  }
}
say("main cells: tests, two classes")
for (id in c("F1", "F2", "F3")) fda_cell(id)

## ------------------------------------------------------------------ ANCHORS (reference error 0) ---------------------
{ g <- get("G1"); I <- g$inputs; z <- qnorm(0.975); np <- g$widthAssurance$nPos; nn <- g$widthAssurance$nNeg; seed <- next_seed()
  m <- joint_rt(0.5, I$Se, I$Sp, 1, 1); d <- draw_enriched(np, nn, m); res <- corrected_enriched(d$xp, np, d$xn, nn, 0.5, 1, 1, z)
  record_cap("main", "G1", "gold reference (anchor)", 1L, res, I$Se, I$Sp, I$W, 0.95, seed, sprintf("%d + %d", np, nn)) }
{ g <- get("G2"); I <- g$inputs; z <- qnorm(1 - I$alpha); fin <- g$seSpDesign$final; np <- fin$nPos; nn <- fin$nNeg
  for (s in list(list("alternative", I$Se, I$Sp), list("null for Se", I$Se - I$delta, I$Sp), list("null for Sp", I$Se, I$Sp - I$delta))) {
    seed <- next_seed(); m <- joint_rt(0.5, s[[2]], s[[3]], 1, 1); d <- draw_enriched(np, nn, m); res <- corrected_enriched(d$xp, np, d$xn, nn, 0.5, 1, 1, z)
    record_fda("main", "G2", paste0("gold reference (anchor); ", s[[1]]), 1L, "Se", res$se, s[[2]], I$Se - I$delta, seed, sprintf("%d + %d", np, nn))
    record_fda("main", "G2", paste0("gold reference (anchor); ", s[[1]]), 1L, "Sp", res$sp, s[[3]], I$Sp - I$delta, seed, sprintf("%d + %d", np, nn)) } }

## ------------------------------------------------------------------ SENSITIVITY CELLS (two classes) -----------------
say("sensitivity cells")
cap_sens <- function(scen, a_true = NULL, fdep = 0, pi_true = NULL, analysis = "corrected", np = NULL, nn = NULL) {
  g <- get("E1"); I <- g$inputs; row <- row_of(g); z <- zc(g)
  if (is.null(np)) { np <- g$widthAssurance$nPos; nn <- g$widthAssurance$nNeg }
  aT <- if (is.null(a_true)) row$a else a_true; piT <- if (is.null(pi_true)) row$pi else pi_true
  seed <- next_seed(); m <- joint_rt(piT, I$Se, I$Sp, aT, aT, fdep); d <- draw_enriched(np, nn, m)
  res <- if (analysis == "naive") naive(d$xp, np, d$xn, nn, z) else corrected_enriched(d$xp, np, d$xn, nn, row$pi, row$a, row$b, z)
  record_cap("sensitivity", "E1", scen, 1L, res, I$Se, I$Sp, I$W, 0.95, seed, sprintf("%d + %d", np, nn))
}
cap_sens("S1: reference truly errs at 0.08, analysis uses 0.05", a_true = 0.92)
cap_sens("S1: reference truly errs at 0.02, analysis uses 0.05", a_true = 0.98)
cap_sens("S2: errors correlated given the truth, 50% of the maximum covariance", fdep = 0.50)
cap_sens("S2: errors correlated given the truth, 25% of the maximum covariance", fdep = 0.25)
cap_sens("S3: naive analysis (reference read as the truth) at the corrected count", analysis = "naive")
cap_sens("S3: naive analysis at the gold-reference count", analysis = "naive", np = get("G1")$widthAssurance$nPos, nn = get("G1")$widthAssurance$nNeg)
cap_sens("S4: population prevalence truly 0.10, correction uses 0.50", pi_true = 0.10)
cap_sens("S4: population prevalence truly 0.30, correction uses 0.50", pi_true = 0.30)
fda_cell("F1", "sensitivity", "S1: reference truly errs at 0.08, analysis uses 0.05", a_true = 0.92)
fda_cell("F1", "sensitivity", "S1: reference truly errs at 0.02, analysis uses 0.05", a_true = 0.98)
fda_cell("F1", "sensitivity", "S2: errors correlated given the truth, 50% of the maximum covariance", fdep = 0.50)
fda_cell("F1", "sensitivity", "S2: errors correlated given the truth, 25% of the maximum covariance", fdep = 0.25)
fda_cell("F1", "sensitivity", "S3: naive test (reference read as the truth) at the corrected count", analysis = "naive")
fda_cell("F1", "sensitivity", "S3: naive test at the gold-reference count", analysis = "naive", np = get("G2")$seSpDesign$final$nPos, nn = get("G2")$seSpDesign$final$nNeg)
fda_cell("F1", "sensitivity", "S4: population prevalence truly 0.10, correction uses 0.50", pi_true = 0.10)
fda_cell("F1", "sensitivity", "S4: population prevalence truly 0.30, correction uses 0.50", pi_true = 0.30)
fda_cell("F1", "sensitivity", "S5: nuisance", SeAlt = 0.90, SpAlt = 0.85, nulls = FALSE)   # Se at its null value, Sp below the anticipated value
fda_cell("F1", "sensitivity", "S5: nuisance", SeAlt = 0.90, SpAlt = 0.99, nulls = FALSE)   # Se at its null value, Sp above
fda_cell("F1", "sensitivity", "S5: nuisance", SeAlt = 0.85, SpAlt = 0.90, nulls = FALSE)   # Sp at its null value, Se below
fda_cell("F1", "sensitivity", "S5: nuisance", SeAlt = 0.99, SpAlt = 0.90, nulls = FALSE)   # Sp at its null value, Se above
## three classes (design E9), departures from the stated analysis or model
run_kclass("E9", analysis = "pooled", set = "sensitivity", scen = "S6: reference-negative cases pooled as recruited, without the population weights", seedfun = next_seed)

## ------------------------------------------------------------------ MAIN CELLS: CAP, four and five classes ----------
say("main cells: four and five classes (interval designs)")
run_kclass("E10", rules = RULES); run_kclass("E11", rules = RULES)

## ------------------------------------------------------------------ MAIN CELLS: FDA, three to five classes ----------
# The one-sided test of class k rejects when the lower (1 - alpha/K) limit of the corrected estimate (MOVER of u at n_k and of the
# weighted proportion v at its effective sample size, with the rule of the design) exceeds the anticipated value minus delta.
# Alternative: the classifier of the plan (all classes on one simulated study). Nulls: for class k, its sensitivity at Se - delta
# (specificity as planned), or its false-positive rate in every other true class at 1 - (Sp - delta) (sensitivity as planned); one
# simulated set of studies per class and tested measure. `counts` (one per reference class) replaces the planned equal counts for the
# Limited-sample rows, whose design is that of design `id`.
run_kclass_fda <- function(id, counts = NULL, cell = id, seedfun = next_seed2) {
  g <- get(id); I <- g$inputs; K <- I$N; eps <- I$epsSe; pis <- pop_prevs(g); delta <- I$delta
  rule <- if (identical(I$rule, "exact")) "exact" else "wilson"
  alphaK <- I$alpha / K; stopifnot(abs(g$seSpDesign$alphaEff - alphaK) < 1e-12, identical(g$seSpDesign$test, "mover-wilson"), identical(g$seSpDesign$referenceModel$rule, rule))
  z <- qnorm(1 - alphaK); fr <- g$seSpDesign$final$rows; n1 <- fr[[1]]$nPos
  stopifnot(all(vapply(fr, function(r) r$nPos == n1 && r$nNeg == (K - 1L) * n1, logical(1))), abs(I$Se + (K - 1) * (1 - I$Sp) - 1) < 1e-6)
  n <- if (is.null(counts)) rep(n1, K) else as.integer(counts)
  n_txt <- if (is.null(counts)) sprintf("%d + %d", n1, (K - 1L) * n1) else paste(n, collapse = " / "); RF <- even(K, 1 - eps)
  one <- function(AI, lab, classes, endpoints) {
    tr <- truth_ovr(pis, AI); tc <- kclass(pis, AI, RF); seed <- seedfun()
    cnt <- lapply(1:K, function(j) rmultinom(NSIM, n[j], tc$pT_given_R[j, ]))
    for (k in classes) {
      X <- vapply(1:K, function(j) as.numeric(cnt[[j]][k, ]), numeric(NSIM)); res <- corrected_weighted(X, n, pis, eps, k, z, rule)
      if ("Se" %in% endpoints) record_fda("main", cell, lab, k, "Se", res$se, tr$se[k], I$Se - delta, seed, n_txt, K = K, rule = rule)
      if ("Sp" %in% endpoints) record_fda("main", cell, lab, k, "Sp", res$sp, tr$sp[k], I$Sp - delta, seed, n_txt, K = K, rule = rule)
    }
  }
  one(even(K, I$Se), "stated model; alternative", 1:K, c("Se", "Sp"))
  for (k in 1:K) {
    one(ai_with_class(K, I$Se, k, I$Se - delta, 1 - I$Sp), "stated model; null for Se", k, "Se")
    one(ai_with_class(K, I$Se, k, I$Se, 1 - (I$Sp - delta)), "stated model; null for Sp", k, "Sp")
  }
}
say("main cells: tests, three to five classes")
for (id in c("F4", "F5", "F6")) run_kclass_fda(id)

## ------------------------------------------------------------------ DESCRIPTIVE CELLS: three to five classes --------
say("descriptive cells: three to five classes")
# S7: the AI's errors are not spread evenly over the other classes (inside the reference model; the plan used one false-positive
#     rate per class). Rows = true class, columns = the class the AI names.
AI7 <- matrix(c(0.90, 0.08, 0.02,
                0.07, 0.90, 0.03,
                0.02, 0.08, 0.90), 3, 3, byrow = TRUE)
run_kclass("E9", set = "sensitivity", scen = "S7: the AI's errors fall unevenly on the other classes", AI = AI7)
# S8: the reference's wrong results fall on the neighboring class instead of evenly (outside the stated model); the analysis
#     keeps the even spread. Rows = true class, columns = the class the reference names; each row errs with probability 0.05.
RF8 <- matrix(c(0.95, 0.05, 0,
                0.025, 0.95, 0.025,
                0, 0.05, 0.95), 3, 3, byrow = TRUE)
run_kclass("E9", set = "sensitivity", scen = "S8: the reference's wrong results fall on the neighboring class", RF = RF8)
# L: the four-class and the five-class interval designs at larger counts per reference class (the same analysis and level),
#    to show how the coverage of the specificity interval moves with the number of AI-positive cases per reference stratum
for (nn_ in c(1000L, 2000L, 4000L)) run_kclass("E10", set = "sensitivity", scen = sprintf("L: %d cases per reference class", nn_), n = nn_, rules = RULES)
for (nn_ in c(1000L, 2000L, 4000L)) run_kclass("E11", set = "sensitivity", scen = sprintf("L: %d cases per reference class", nn_), n = nn_, rules = RULES)

## ------------------------------------------------------------------ MAIN CELLS added on 2026-11-25 ----------------------
# the three test designs with the exact (Clopper-Pearson) rule, and the Limited-sample rows of the three-class test design at unequal
# evaluable counts 444 / 250 / 900 (each row's two tests at those counts), with the Wilson rule (design F4) and the exact rule (F7)
say("main cells: tests with the exact rule; Limited-sample rows")
for (id in c("F7", "F8", "F9")) run_kclass_fda(id, seedfun = next_seed3)
for (id in c("LS1", "LS2")) { g <- get(id); run_kclass_fda(id, counts = unlist(g$limited$counts), seedfun = next_seed3) }

sim <- do.call(rbind, rows)
write.csv(sim[sim$set == "main", ], file.path(RES, "sim-main.csv"), row.names = FALSE)
write.csv(sim[sim$set == "sensitivity", ], file.path(RES, "sim-sensitivity.csv"), row.names = FALSE)
write.csv(do.call(rbind, simul), file.path(RES, "sim-simultaneous.csv"), row.names = FALSE)
write.csv(do.call(rbind, model_check), file.path(RES, "model-check.csv"), row.names = FALSE)
say("simulation files written")

## ------------------------------------------------------------------ DGM check: individual cases filling quotas ------
say("individual-level checks of the data-generating mechanism")
dgm <- list()
{ g <- get("E1"); I <- g$inputs; row <- row_of(g); z <- zc(g); np <- g$widthAssurance$nPos; nn <- g$widthAssurance$nNeg
  set.seed(SEED + 9001L); NS <- 20000L; M <- 420L
  D <- matrix(rbinom(NS * M, 1, row$pi), NS, M)
  Rr <- matrix(rbinom(NS * M, 1, ifelse(D == 1, row$a, 1 - row$b)), NS, M)
  Tt <- matrix(rbinom(NS * M, 1, ifelse(D == 1, I$Se, 1 - I$Sp)), NS, M)
  cR1 <- t(apply(Rr, 1, cumsum)); cR0 <- t(apply(1 - Rr, 1, cumsum))
  okrow <- (cR1[, M] >= np) & (cR0[, M] >= nn)
  xp <- rowSums((Rr == 1) & (cR1 <= np) & (Tt == 1)); xn <- rowSums((Rr == 0) & (cR0 <= nn) & (Tt == 1))
  xp <- xp[okrow]; xn <- xn[okrow]; ns <- sum(okrow)
  res <- corrected_enriched(xp, np, xn, nn, row$pi, row$a, row$b, z)
  cs <- mean(res$se$lo <= I$Se & I$Se <= res$se$hi); cp <- mean(res$sp$lo <= I$Sp & I$Sp <= res$sp$hi)
  hb <- mean((res$se$hi - res$se$lo) / 2 <= I$W + 1e-12 & (res$sp$hi - res$sp$lo) / 2 <= I$W + 1e-12)
  bs <- sim[sim$set == "main" & sim$cell == "E1", ]
  dgm[[1]] <- data.frame(cell = "E1", class = 1L, mechanism = c("individual cases filling the two quotas", "binomial shortcut (main simulation)"),
    n_sim = c(ns, NSIM), studies_with_unfilled_quota = c(NS - ns, 0), coverage_Se = c(cs, bs$coverage[1]), coverage_Sp = c(cp, bs$coverage[2]), width_met_both = c(hb, bs$width_met_both[1]),
    mean_estimate_Se = c(mean(res$se$est), bs$mean_estimate[1]), mean_estimate_Sp = c(mean(res$sp$est), bs$mean_estimate[2]),
    mcse_coverage = c(mcse(cs, ns), bs$coverage_mcse[1]), mcse_width = c(mcse(hb, ns), bs$width_met_both_mcse[1]), stringsAsFactors = FALSE)
  rm(D, Rr, Tt, cR1, cR0) }
# three classes (design E9): individual cases (true class, reference class, AI class) drawn from the population in order of
# arrival until every reference class holds n cases; M arrivals per study are enough except with negligible probability
{ g <- get("E9"); I <- g$inputs; K <- 3L; z <- zc(g); n <- g$widthAssurance$nPos; eps <- I$epsSe; pis <- pop_prevs(g)
  set.seed(SEED + 9002L); NS <- 20000L; CH <- 500L; M <- 7200L
  draw_class <- function(D, pc) {            # the named class given the true class: right with probability pc, else one of the others, evenly
    wrong <- runif(length(D)) >= pc; shift <- sample.int(K - 1L, length(D), replace = TRUE)
    ifelse(wrong, ((D - 1L + shift) %% K) + 1L, D)
  }
  X <- array(0, c(NS, K, K)); filled <- rep(TRUE, NS)             # X[s, j, k] = AI calls class k among the first n cases of reference class j
  for (c0 in seq(1L, NS, by = CH)) {
    idx <- c0:(c0 + CH - 1L)
    D <- sample.int(K, CH * M, replace = TRUE, prob = pis); Rr <- draw_class(D, 1 - eps); Tt <- draw_class(D, I$Se)
    Rm <- matrix(Rr, M, CH); Tm <- matrix(Tt, M, CH)              # one study per column, arrivals down the rows
    for (j in 1:K) {
      isj <- Rm == j; cj <- apply(isj, 2, cumsum); filled[idx] <- filled[idx] & (cj[M, ] >= n); keep <- isj & (cj <= n)
      for (k in 1:K) X[idx, j, k] <- colSums(keep & (Tm == k))
    }
  }
  ns <- sum(filled); tr <- truth_ovr(pis, even(K, I$Se))
  for (k in 1:K) {
    res <- corrected_weighted(X[filled, , k], rep(n, K), pis, eps, k, z)
    cs <- mean(res$se$lo <= tr$se[k] & tr$se[k] <= res$se$hi); cp <- mean(res$sp$lo <= tr$sp[k] & tr$sp[k] <= res$sp$hi)
    hb <- mean((res$se$hi - res$se$lo) / 2 <= I$W + 1e-12 & (res$sp$hi - res$sp$lo) / 2 <= I$W + 1e-12)
    bs <- sim[sim$set == "main" & sim$cell == "E9" & sim$class == k, ]
    dgm[[length(dgm) + 1L]] <- data.frame(cell = "E9", class = k, mechanism = c("individual cases filling the three quotas", "multinomial shortcut (main simulation)"),
      n_sim = c(ns, NSIM), studies_with_unfilled_quota = c(NS - ns, 0), coverage_Se = c(cs, bs$coverage[1]), coverage_Sp = c(cp, bs$coverage[2]), width_met_both = c(hb, bs$width_met_both[1]),
      mean_estimate_Se = c(mean(res$se$est), bs$mean_estimate[1]), mean_estimate_Sp = c(mean(res$sp$est), bs$mean_estimate[2]),
      mcse_coverage = c(mcse(cs, ns), bs$coverage_mcse[1]), mcse_width = c(mcse(hb, ns), bs$width_met_both_mcse[1]), stringsAsFactors = FALSE)
  }
  rm(X, Rm, Tm, D, Rr, Tt) }
write.csv(do.call(rbind, dgm), file.path(RES, "dgm-check.csv"), row.names = FALSE)

## ------------------------------------------------------------------ exact enumeration (enriched designs) ------------
say("exact enumeration")
exact_rows <- list()
ex_row <- function(...) { d <- list(cell = NA, rule = "wilson", class = NA, counts = NA, coverage_Se = NA, coverage_Sp = NA, miss_below_Se = NA, miss_above_Se = NA, miss_below_Sp = NA, miss_above_Sp = NA,
    width_met_Se = NA, width_met_Sp = NA, width_met_both = NA, scope_width_assurance = NA,
    size_Se = NA, power_Se = NA, size_Sp = NA, power_Sp = NA, scope_size_Se = NA, scope_power_Se = NA, scope_size_Sp = NA, scope_power_Sp = NA, probability_not_enumerated = 0)
  a <- list(...); d[names(a)] <- a; exact_rows[[length(exact_rows) + 1L]] <<- as.data.frame(d, stringsAsFactors = FALSE) }
# two classes: every pair of counts
exact_cap <- function(id) {
  g <- get(id); I <- g$inputs; row <- row_of(g); z <- zc(g); np <- g$widthAssurance$nPos; nn <- g$widthAssurance$nNeg; W <- I$W
  cp <- cond_probs(joint_rt(row$pi, I$Se, I$Sp, row$a, row$b)); gx <- expand.grid(xp = 0:np, xn = 0:nn)
  w <- dbinom(gx$xp, np, cp$pu) * dbinom(gx$xn, nn, cp$pv); res <- corrected_enriched(gx$xp, np, gx$xn, nn, row$pi, row$a, row$b, z)
  hs <- (res$se$hi - res$se$lo) / 2 <= W + 1e-12; hp <- (res$sp$hi - res$sp$lo) / 2 <= W + 1e-12
  ex_row(cell = id, class = 1L, counts = sprintf("%d + %d", np, nn),
    coverage_Se = sum(w[res$se$lo <= I$Se & I$Se <= res$se$hi]), coverage_Sp = sum(w[res$sp$lo <= I$Sp & I$Sp <= res$sp$hi]),
    width_met_Se = sum(w[hs]), width_met_Sp = sum(w[hp]), width_met_both = sum(w[hs & hp]), scope_width_assurance = g$widthAssurance$value)
}
exact_fda <- function(id, rule) {
  g <- get(id); I <- g$inputs; row <- row_of(g); z <- qnorm(1 - I$alpha)
  fin <- g$seSpDesign$final$rows[[1]]; np <- fin$nPos; nn <- fin$nNeg; gx <- expand.grid(xp = 0:np, xn = 0:nn)
  res <- corrected_enriched(gx$xp, np, gx$xn, nn, row$pi, row$a, row$b, z, rule)
  pr <- function(Se, Sp, o, p0) { cp <- cond_probs(joint_rt(row$pi, Se, Sp, row$a, row$b)); sum((dbinom(gx$xp, np, cp$pu) * dbinom(gx$xn, nn, cp$pv))[o$lo > p0]) }
  ex_row(cell = id, rule = rule, class = 1L, counts = sprintf("%d + %d", np, nn),
    size_Se = pr(I$Se - I$delta, I$Sp, res$se, I$Se - I$delta), power_Se = pr(I$Se, I$Sp, res$se, I$Se - I$delta),
    size_Sp = pr(I$Se, I$Sp - I$delta, res$sp, I$Sp - I$delta), power_Sp = pr(I$Se, I$Sp, res$sp, I$Sp - I$delta),
    scope_size_Se = fin$pos$size, scope_power_Se = fin$pos$power, scope_size_Sp = fin$neg$size, scope_power_Sp = fin$neg$power)
}
for (id in c("E1", "E2", "E3", "E4", "E5", "E8")) exact_cap(id)
for (id in c("F1", "F2")) exact_fda(id, rule = if (identical(get(id)$inputs$rule, "exact")) "exact" else "wilson")
# three classes: every triple of stratum counts inside the band that holds all but 1e-13 of each stratum's probability
# (the probability left out is recorded; it bounds the numerical error of every value in the row). For class k the two other strata
# give the weighted proportion v, its variance T and n_eff (one value per pair of their counts); the class's own count gives u.
band <- function(n, p, tail = 1e-13) qbinom(tail, n, p):qbinom(1 - tail, n, p)
enum3 <- function(n, q, k, omega, rule, z) {     # n[j] stratum counts, q[j] = P(AI names k | R = j); per own count: the limits over every pair
  o <- setdiff(1:3, k); b <- lapply(1:3, function(j) band(n[j], q[j])); pm <- lapply(1:3, function(j) dbinom(b[[j]], n[j], q[j]))
  g <- expand.grid(x1 = b[[o[1]]], x2 = b[[o[2]]]); pw <- as.vector(outer(pm[[o[1]]], pm[[o[2]]]))     # pairs, x1 varying fastest (as expand.grid)
  X <- matrix(0, nrow(g), 3); X[, o[1]] <- g$x1; X[, o[2]] <- g$x2
  wv <- weighted_v(X, n, omega, k); L <- limits(wv$V * wv$neff, wv$neff, z, rule)
  U <- limits(b[[k]], n[k], z, rule)
  list(own = b[[k]], pown = pm[[k]], U = U, V = wv$V, L = L, pw = pw, left_out = 1 - sum(pm[[k]]) * sum(pw))
}
# probability (over the enumeration E) that a condition on the limits of the estimate c0 + cu u + cv v holds; f(lo, hi, i) -> logical over pairs
enum_prob <- function(E, c0, cu, cv, f) {
  acc <- 0
  for (i in seq_along(E$own)) {
    if (E$pown[i] < 1e-16) next
    ui <- list(p = E$U$p[i], lo = E$U$lo[i], hi = E$U$hi[i])
    m <- mover(c0, list(cu, cv), list(ui, E$L))
    acc <- acc + E$pown[i] * sum(E$pw[f(m$lo, m$hi, i)])
  }
  acc
}
exact_cap3 <- function(id, rule) {
  g <- get(id); I <- g$inputs; K <- 3L; z <- zc(g); n <- rep(g$widthAssurance$nPos, K); eps <- I$epsSe; pis <- pop_prevs(g); W <- I$W
  AI <- even(K, I$Se); tr <- truth_ovr(pis, AI); tc <- kclass(pis, AI, even(K, 1 - eps))
  for (k in 1:K) {
    cf <- weighted_coefs(pis, eps, k); d <- cf$wp - cf$wm; E <- enum3(n, tc$pT_given_R[, k], k, cf$omega, rule, z)
    cS <- c((1 - cf$wm) / d, -(1 - cf$wp) / d); cP <- c(cf$wm / d, -cf$wp / d); ts <- tr$se[k]; tp <- tr$sp[k]
    # both half-widths: the two estimates share u and v, so the joint event is evaluated per own count over the pairs
    hwb <- 0; for (i in seq_along(E$own)) { if (E$pown[i] < 1e-16) next; ui <- list(p = E$U$p[i], lo = E$U$lo[i], hi = E$U$hi[i])
      a <- mover(0, as.list(cS), list(ui, E$L)); b <- mover(1, as.list(cP), list(ui, E$L))
      hwb <- hwb + E$pown[i] * sum(E$pw[(a$hi - a$lo) / 2 <= W + 1e-12 & (b$hi - b$lo) / 2 <= W + 1e-12]) }
    ex_row(cell = id, rule = rule, class = k, counts = sprintf("%d + %d", n[1], 2L * n[1]),
      coverage_Se = enum_prob(E, 0, cS[1], cS[2], function(lo, hi, i) lo <= ts & ts <= hi), coverage_Sp = enum_prob(E, 1, cP[1], cP[2], function(lo, hi, i) lo <= tp & tp <= hi),
      miss_below_Se = enum_prob(E, 0, cS[1], cS[2], function(lo, hi, i) hi < ts), miss_above_Se = enum_prob(E, 0, cS[1], cS[2], function(lo, hi, i) lo > ts),
      miss_below_Sp = enum_prob(E, 1, cP[1], cP[2], function(lo, hi, i) hi < tp), miss_above_Sp = enum_prob(E, 1, cP[1], cP[2], function(lo, hi, i) lo > tp),
      width_met_Se = enum_prob(E, 0, cS[1], cS[2], function(lo, hi, i) (hi - lo) / 2 <= W + 1e-12), width_met_Sp = enum_prob(E, 1, cP[1], cP[2], function(lo, hi, i) (hi - lo) / 2 <= W + 1e-12),
      width_met_both = hwb, scope_width_assurance = if (rule == "wilson") g$widthAssurance$perRow[[k]]$a else NA,
      probability_not_enumerated = E$left_out)
    rm(E); gc(FALSE)
  }
}
# tests: size and power of each class's two tests (design id; counts = the stratum counts, the planned ones unless given). SCOPE's stated
# values: the committed design, or, for the Limited-sample rows, the row evaluation at those counts
exact_fda3 <- function(id, counts = NULL) {
  g <- get(id); I <- g$inputs; K <- 3L; eps <- I$epsSe; pis <- pop_prevs(g); delta <- I$delta; z <- qnorm(1 - I$alpha / K)
  rule <- if (identical(I$rule, "exact")) "exact" else "wilson"
  fr <- g$seSpDesign$final$rows; n <- if (is.null(counts)) rep(fr[[1]]$nPos, K) else as.integer(counts); RF <- even(K, 1 - eps)
  for (k in 1:K) {
    cf <- weighted_coefs(pis, eps, k); d <- cf$wp - cf$wm; cS <- c((1 - cf$wm) / d, -(1 - cf$wp) / d); cP <- c(cf$wm / d, -cf$wp / d)
    pr <- function(AI, side, p0) { tc <- kclass(pis, AI, RF); E <- enum3(n, tc$pT_given_R[, k], k, cf$omega, rule, z)
      cc <- if (side == "se") c(0, cS) else c(1, cP); o <- c(enum_prob(E, cc[1], cc[2], cc[3], function(lo, hi, i) lo > p0), E$left_out); rm(E); gc(FALSE); o }
    a_se <- pr(even(K, I$Se), "se", I$Se - delta); a_sp <- pr(even(K, I$Se), "sp", I$Sp - delta)
    n_se <- pr(ai_with_class(K, I$Se, k, I$Se - delta, 1 - I$Sp), "se", I$Se - delta); n_sp <- pr(ai_with_class(K, I$Se, k, I$Se, 1 - (I$Sp - delta)), "sp", I$Sp - delta)
    st <- if (is.null(counts)) list(pos = fr[[k]]$pos, neg = fr[[k]]$neg) else { r <- g$limited$rows[[k]]; list(pos = r$pos, neg = r$neg) }
    ex_row(cell = id, rule = rule, class = k, counts = if (is.null(counts)) sprintf("%d + %d", n[1], 2L * n[1]) else paste(n, collapse = " / "),
      size_Se = n_se[1], power_Se = a_se[1], size_Sp = n_sp[1], power_Sp = a_sp[1],
      scope_size_Se = st$pos$size, scope_power_Se = st$pos$power, scope_size_Sp = st$neg$size, scope_power_Sp = st$neg$power,
      probability_not_enumerated = max(a_se[2], a_sp[2], n_se[2], n_sp[2]))
  }
}
for (id in c("E7", "E9")) for (rule in RULES) exact_cap3(id, rule)
exact_fda3("F4"); exact_fda3("F7")
for (id in c("LS1", "LS2")) exact_fda3(id, counts = unlist(get(id)$limited$counts))
write.csv(do.call(rbind, exact_rows), file.path(RES, "exact-enumeration.csv"), row.names = FALSE)

writeLines(c(capture.output(sessionInfo()), "", paste("NSIM =", NSIM, "; base seed =", SEED, "; cells seeded", SEED + 1L, "to", SEED + cell_seed, ",", SEED + 101L, "to", SEED + cell_seed2,
  "and", SEED + 201L, "to", SEED + cell_seed3, "; individual-level checks seeded", SEED + 9001L, "and", SEED + 9002L),
  paste("build measured:", svf$build, "sha256", svf$sha256), paste("elapsed:", format(round(difftime(Sys.time(), t_start, units = "mins"), 1)))), file.path(DIR, "R-session.txt"))
say("done:", nrow(sim), "rows;", cell_seed, "+", cell_seed2 - 100L, "+", cell_seed3 - 200L, "seeded cells")
