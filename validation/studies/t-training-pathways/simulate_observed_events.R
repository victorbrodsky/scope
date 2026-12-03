# Aim 5 (protocol.md, amendment of 2026-11-26): the events that a prognostic training set of the planned size observes, against the
# events floor EPV_min x K that SCOPE plans it for (the floor counts events observed by the horizon T after censoring, divided by the
# design effect).
# Designs: every prognostic training design of this run, read from the page: the 16 card designs (results/prognostic-training-cards.json)
# and the prognostic rows of the grid (results/grid-scope.csv, blocks C, E, F and G). For each: the per-stratum patients of the plan, the
# event fraction pi_g, the censoring c_g the plan used, the weights w_g, DEFF, EPV_min, K and the Total.
# Mechanism 1 (the page's planning model): enriched sampling keeps the plan's per-stratum patients; natural sampling splits the Total
#   across the strata by a multinomial draw with the weights w_g. A patient has the event by T with probability pi_g and, independently,
#   is followed to the event with probability 1 - c_g: q_g = pi_g (1 - c_g).
# Mechanism 2 (time to event, robustness): exponential event times with P(event by T) = pi_g; independent exponential censoring with the
#   rate at which the fraction censored before T without the event equals c_g (the definition of the Censoring field); follow-up ends at
#   T. q_g = lambda / (lambda + mu) (1 - exp(-(lambda + mu) T)) (T = 1 without loss of generality). The closed form is checked by a
#   patient-level simulation of event and censoring times at the page defaults (2,000 training sets).
# set_by: the term that sets the training set as the page records it (events floor 'epv', 'riley', 'lc'), or 'per-stratum events target'
# when that target raised the floor.
# Estimands: E[O] / DEFF; P(O / DEFF >= EPV_min K); the 2.5th percentile of O / (DEFF K); under mechanism 1, for the page defaults
#   (enriched) and natural sampling at 20 events per parameter, the training-set size at which that probability first reaches 0.90.
# B = 20,000 training sets per design and mechanism; seed 20261126 + the index of the design in the design list (the same seed for both
# mechanisms, so they share random numbers); R's default generator. Exact values: the convolution of the per-stratum binomial
# distributions (enriched) or one binomial distribution with probability sum_g w_g q_g (natural); numerical tolerance, no Monte Carlo
# error (each per-stratum distribution is kept where its probability exceeds 1e-16).
# Usage (from the repository root): Rscript validation/studies/t-training-pathways/simulate_observed_events.R
# Output: results/observed-events-sim.csv (one row per design and mechanism), results/observed-events-sim.json (the check of mechanism 2,
# the sizes at probability 0.90, the run record).
suppressWarnings(suppressMessages({ library(jsonlite) }))
args <- commandArgs(trailingOnly = FALSE); here <- dirname(sub('--file=', '', args[grep('--file=', args)])); if (length(here) == 0 || here == '') here <- '.'
B <- 20000L; SEED0 <- 20261126L
num_list <- function(s) as.numeric(strsplit(as.character(s), ';', fixed = TRUE)[[1]])

# ---- the designs ---------------------------------------------------------------------------------------------------------------
des <- list()
cards <- fromJSON(file.path(here, 'results', 'prognostic-training-cards.json'), simplifyVector = FALSE)
for (x in cards) {
  b <- x$before; pl <- b$plan; st <- b$strata; inp <- b$inputs
  des[[length(des) + 1]] <- list(source = 'cards', id = sprintf('cards-%s-%s', x$phase, x$design), phase = x$phase, design = x$design, note = x$note,
    sampling = inp$sampling, w = unlist(st$w), pi = unlist(st$pi), c = unlist(pl$censUsed), patients = unlist(pl$patients), total = sum(unlist(pl$patients)),
    DEFF = inp$DEFF, EPV = inp$EPV_min, K = inp$K_predictors, setBy = b$n_train_binding, obsRaw = pl$obsRaw, cBar = pl$cBar)
}
g <- read.csv(file.path(here, 'results', 'grid-scope.csv'), stringsAsFactors = FALSE)
g <- g[g$outcome == 'prognostic-time-to-event', ]
for (i in seq_len(nrow(g))) {
  r <- g[i, ]
  des[[length(des) + 1]] <- list(source = 'grid', id = sprintf('grid-%d', r$id), phase = r$phase, design = substr(r$block, 1, 1), note = paste0(r$block, ': ', r$note),
    sampling = r$sampling, w = num_list(r$strataW), pi = num_list(r$strataPi), c = num_list(r$planC), patients = num_list(r$planPatients), total = r$nTotalCard,
    DEFF = r$DEFF, EPV = r$EPV_min, K = r$K_predictors, setBy = if (isTRUE(as.logical(r$perStratumLift))) 'per-stratum events target' else r$setBy, obsRaw = r$planObsRaw, cBar = r$cBar)
}
cat(sprintf('designs: %d (cards %d, grid %d)\n', length(des), sum(sapply(des, function(d) d$source == 'cards')), sum(sapply(des, function(d) d$source == 'grid'))))

# ---- the probability that an event is observed, per mechanism ------------------------------------------------------------------
q_plan <- function(pi, c) pi * (1 - c)
q_tte <- function(pi, c) {                       # mechanism 2: lambda from pi, mu such that P(censored before T without the event) = c
  sapply(seq_along(pi), function(j) {
    lam <- -log(1 - pi[j]); if (c[j] <= 0) return(1 - exp(-lam))
    f <- function(mu) mu / (lam + mu) * (1 - exp(-(lam + mu))) - c[j]
    mu <- uniroot(f, c(1e-12, 1e3), tol = 1e-14)$root
    lam / (lam + mu) * (1 - exp(-(lam + mu)))
  })
}
mu_tte <- function(pi, c) sapply(seq_along(pi), function(j) { lam <- -log(1 - pi[j]); if (c[j] <= 0) return(0); uniroot(function(mu) mu / (lam + mu) * (1 - exp(-(lam + mu))) - c[j], c(1e-12, 1e3), tol = 1e-14)$root })

# exact distribution of O: a list (offset, pmf) with O = offset + 0, 1, ...
trim_binom <- function(n, q) { if (n <= 0 || q <= 0) return(list(off = 0, p = 1)); k <- 0:n; p <- dbinom(k, n, q); keep <- which(p > 1e-16); list(off = min(k[keep]), p = p[min(keep):max(keep)]) }
conv2 <- function(a, b) { out <- numeric(length(a$p) + length(b$p) - 1); for (j in seq_along(b$p)) { ix <- j:(j + length(a$p) - 1); out[ix] <- out[ix] + a$p * b$p[j] }; list(off = a$off + b$off, p = out) }
exact_O <- function(d, q) {
  if (identical(d$sampling, 'natural')) return(trim_binom(round(d$total), sum(d$w / sum(d$w) * q)))
  Reduce(conv2, lapply(seq_along(q), function(j) trim_binom(d$patients[j], q[j])))
}
ex_stats <- function(D, thr, K, DEFF) {         # expectation, P(O >= thr), 2.5th percentile of O / (DEFF K) (inverse CDF)
  k <- D$off + seq_along(D$p) - 1; p <- D$p / sum(D$p); cdf <- cumsum(p)
  list(mean = sum(k * p), P = sum(p[k >= thr]), p025 = k[which(cdf >= 0.025 - 1e-12)[1]] / (DEFF * K), sumP = sum(D$p))
}
sim_O <- function(d, q, seed) {
  set.seed(seed)
  if (identical(d$sampling, 'natural')) {
    m <- rmultinom(B, round(d$total), d$w / sum(d$w))                 # G x B stratum counts
    colSums(matrix(rbinom(length(m), as.vector(m), rep(q, B)), nrow = length(q)))
  } else {
    o <- numeric(B); for (j in seq_along(q)) o <- o + rbinom(B, d$patients[j], q[j]); o
  }
}

# ---- run ------------------------------------------------------------------------------------------------------------------------
rows <- list(); t0 <- Sys.time()
for (i in seq_along(des)) {
  d <- des[[i]]; floor_ <- d$EPV * d$K; thr <- ceiling(floor_ * d$DEFF - 1e-9)     # O / DEFF >= floor  <=>  O >= floor x DEFF (whole events)
  stopifnot(abs(sum(d$patients) - d$total) < 0.5 || identical(d$sampling, 'natural'))
  for (mech in 1:2) {
    q <- if (mech == 1) q_plan(d$pi, d$c) else q_tte(d$pi, d$c)
    D <- exact_O(d, q); E <- ex_stats(D, thr, d$K, d$DEFF)
    o <- sim_O(d, q, SEED0 + i)
    eff <- o / d$DEFF; P <- mean(o >= thr)
    rows[[length(rows) + 1]] <- data.frame(index = i, source = d$source, id = d$id, phase = d$phase, design = d$design, note = d$note, sampling = d$sampling,
      mechanism = mech, strata = length(d$pi), patients = paste(d$patients, collapse = ';'), total = d$total, pi = paste(d$pi, collapse = ';'), censoring = paste(d$c, collapse = ';'),
      q = paste(signif(q, 10), collapse = ';'), DEFF = d$DEFF, events_per_parameter = d$EPV, parameters = d$K, floor_effective_events = floor_, threshold_observed_events = thr, set_by = d$setBy,
      page_expected_observed = d$obsRaw,
      exact_expected_observed = E$mean, exact_expected_effective = E$mean / d$DEFF, exact_P_reach_floor = E$P, exact_p025_epv = E$p025, exact_mass = E$sumP,
      sim_mean_effective = mean(eff), mcse_mean_effective = sd(eff) / sqrt(B), sim_P_reach_floor = P, mcse_P = sqrt(P * (1 - P) / B),
      sim_p025_epv = unname(quantile(o, 0.025, type = 1)) / (d$DEFF * d$K), sim_sd_observed = sd(o), B = B, seed = SEED0 + i,
      expected_meets_floor = (E$mean / d$DEFF >= floor_ - 1e-9), sim_mean_within_3mcse = abs(mean(eff) - E$mean / d$DEFF) <= 3 * sd(eff) / sqrt(B), stringsAsFactors = FALSE)
  }
  if (i %% 20 == 0) cat(sprintf('%d of %d designs (%.0f s)\n', i, length(des), as.numeric(difftime(Sys.time(), t0, units = 'secs'))))
}
res <- do.call(rbind, rows)
write.csv(res, file.path(here, 'results', 'observed-events-sim.csv'), row.names = FALSE)

# ---- the patient-level check of mechanism 2 at the page defaults (2,000 training sets) -------------------------------------------
dd <- des[[which(sapply(des, function(d) d$source == 'cards' && d$design == 'defaults'))[1]]]
lam <- -log(1 - dd$pi); mu <- mu_tte(dd$pi, dd$c); qq <- q_tte(dd$pi, dd$c)
set.seed(SEED0); B2 <- 2000L; obs <- numeric(B2); cens <- matrix(0, B2, length(lam))
for (b in seq_len(B2)) for (j in seq_along(lam)) {
  n <- dd$patients[j]; te <- rexp(n, lam[j]); tc <- if (mu[j] > 0) rexp(n, mu[j]) else rep(Inf, n)
  obs[b] <- obs[b] + sum(te < pmin(tc, 1)); cens[b, j] <- mean(tc < pmin(te, 1))
}
chk <- list(design = dd$id, training_sets = B2, seed = SEED0, patients = dd$patients, pi = dd$pi, c = dd$c, lambda = lam, mu = mu,
  closed_form_expected_observed = sum(dd$patients * qq), simulated_mean_observed = mean(obs), mcse = sd(obs) / sqrt(B2),
  within_3mcse = abs(mean(obs) - sum(dd$patients * qq)) <= 3 * sd(obs) / sqrt(B2),
  simulated_fraction_censored_before_T_without_event = colMeans(cens), mcse_fraction = apply(cens, 2, sd) / sqrt(B2))

# ---- the training-set size at which the floor is reached with probability 0.90 (mechanism 1, exact) -----------------------------
size90 <- function(d) {
  floor_ <- d$EPV * d$K; thr <- ceiling(floor_ * d$DEFF - 1e-9); q <- q_plan(d$pi, d$c)
  if (identical(d$sampling, 'natural')) {
    qb <- sum(d$w / sum(d$w) * q); N <- seq(round(d$total), round(3 * d$total)); P <- 1 - pbinom(thr - 1, N, qb)
    k <- which(P >= 0.90)[1]; return(list(total = N[k], P = P[k], ratio = N[k] / d$total, P_planned = P[1]))
  }
  # enriched: the plan's allocation a_g scaled up, each stratum rounded up (a_g = patients_g / Total of the plan, as planned)
  a <- d$patients / sum(d$patients); last <- -1
  for (n in seq(sum(d$patients), 3 * sum(d$patients))) {
    pats <- pmax(d$patients, ceiling(n * a - 1e-9)); if (sum(pats) == last) next; last <- sum(pats)
    dx <- d; dx$patients <- pats; dx$total <- sum(pats); P <- ex_stats(exact_O(dx, q), thr, d$K, d$DEFF)$P
    if (P >= 0.90) return(list(total = sum(pats), patients = pats, P = P, ratio = sum(pats) / d$total))
  }
  NULL
}
pick <- function(f) { k <- which(sapply(des, f)); if (length(k)) des[[k[1]]] else NULL }
d_en <- pick(function(d) d$source == 'cards' && d$design == 'defaults' && d$phase == 'training-wsi')
d_na <- pick(function(d) d$source == 'grid' && d$design == 'F' && d$phase == 'training-wsi' && identical(d$sampling, 'natural') && d$EPV == 20)
stopifnot(!is.null(d_en), !is.null(d_na))
s90 <- list(enriched_defaults = c(list(id = d_en$id, planned_total = d_en$total), size90(d_en)), natural_20_events_per_parameter = c(list(id = d_na$id, planned_total = d_na$total), size90(d_na)))

rec <- list(script = 'simulate_observed_events.R', generated = format(Sys.time(), '%Y-%m-%dT%H:%M:%SZ', tz = 'UTC'), R = R.version.string, RNG = RNGkind(),
  B = B, seed_rule = 'set.seed(20261126 + index of the design), the same seed for both mechanisms', designs = length(des),
  criterion = list(expected_meets_floor_mechanism1 = sum(res$expected_meets_floor[res$mechanism == 1]), sim_mean_within_3mcse_mechanism1 = sum(res$sim_mean_within_3mcse[res$mechanism == 1]),
                   sim_mean_within_3mcse_mechanism2 = sum(res$sim_mean_within_3mcse[res$mechanism == 2]), designs = length(des)),
  mechanism2_patient_level_check = chk, size_for_probability_0.90 = s90, seconds = as.numeric(difftime(Sys.time(), t0, units = 'secs')))
write_json(rec, file.path(here, 'results', 'observed-events-sim.json'), auto_unbox = TRUE, pretty = TRUE, digits = NA)
cat(sprintf('mechanism 1: expected effective events >= floor in %d of %d designs; simulated mean within 3 MCSE in %d of %d\n',
  rec$criterion$expected_meets_floor_mechanism1, length(des), rec$criterion$sim_mean_within_3mcse_mechanism1, length(des)))
m1 <- res[res$mechanism == 1, ]; m2 <- res[res$mechanism == 2, ]
cat(sprintf('mechanism 1: P(reach floor) where the floor sets the size: %s\n', paste(sprintf('%.3f', range(m1$exact_P_reach_floor[m1$set_by == 'epv'])), collapse = ' to ')))
cat(sprintf('mechanism 2: P(reach floor) where the floor sets the size: %s\n', paste(sprintf('%.3f', range(m2$exact_P_reach_floor[m2$set_by == 'epv'])), collapse = ' to ')))
cat(sprintf('patient-level check of mechanism 2: closed form %.3f, simulated %.3f (MCSE %.3f)\n', chk$closed_form_expected_observed, chk$simulated_mean_observed, chk$mcse))
cat(sprintf('size for P >= 0.90: enriched defaults %d (planned %d), natural EPV 20 %d (planned %d)\n', s90$enriched_defaults$total, s90$enriched_defaults$planned_total, s90$natural_20_events_per_parameter$total, s90$natural_20_events_per_parameter$planned_total))
