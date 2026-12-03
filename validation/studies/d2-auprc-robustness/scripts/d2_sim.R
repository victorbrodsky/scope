# Validation study (d2): the AUPRC plans of SCOPE when the scores do not follow the planning model. Protocol: ../protocol.md.
# Reads SCOPE's plans (results/scope-values.json, written by scripts/d2_values.js), simulates each design's study at the counts SCOPE plans
# under every score shape of the protocol, and analyzes each simulated study with the planned FDA-style test (type I error, power) or the
# planned CAP-style interval (coverage, share of studies with half-width at most W). Nothing here calls or copies SCOPE's code: the
# estimate, its jackknife variance, the statistic, the interval, the score shapes and their locations are written from the definitions in
# the protocol and checked first (results/code-checks.csv).
# Run from the repository root:  Rscript validation/studies/d2-auprc-robustness/scripts/d2_sim.R
#   D2_OUT     the results folder (default <study>/results; results-dev for a development run)
#   D2_REPS    a factor applied to every number of simulated studies (default 1; a development run may use 0.1)
#   D2_CORES   processes (default 2)
suppressPackageStartupMessages({ library(jsonlite); library(parallel) })
STUDY <- "validation/studies/d2-auprc-robustness"
OUT <- Sys.getenv("D2_OUT", file.path(STUDY, "results")); dir.create(OUT, showWarnings = FALSE, recursive = TRUE)
FACT <- as.numeric(Sys.getenv("D2_REPS", "1")); CORES <- as.integer(Sys.getenv("D2_CORES", "2"))
NS <- list(null = 20000L, alt = 10000L, ci = 10000L); NS <- lapply(NS, function(x) max(200L, as.integer(round(x * FACT))))
logit <- function(p) log(p / (1 - p)); expit <- function(x) 1 / (1 + exp(-x))

# ---- the estimate (interpolated precision-recall curve, continuous scores) and its jackknife variance ----------------------------------
# Each positive, in decreasing score order with T positives and F negatives above it, adds 1 - F log((T + 1 + F)/(T + F)) (1 when F = 0);
# A is their mean. Leaving one positive out: the positives above it keep their terms, those below have one positive fewer above them.
# Leaving one negative out: the positives below it have one negative fewer above them. V: fixed class counts, the sum over the two classes
# of (n - 1)/n times the sum of squared deviations of the leave-one-out estimates of the class; natural sampling, the same over all cases.
term <- function(T, F) ifelse(F > 0, 1 - F * log((T + 1 + F) / (T + F)), 1)
auprc_jack <- function(pos, neg, natural) {
  m <- length(pos); n <- length(neg); ps <- sort(pos, decreasing = TRUE)
  Fk <- n - findInterval(ps, sort(neg)); k <- 0:(m - 1)
  full <- term(k, Fk); A <- sum(full) / m
  P <- c(0, cumsum(full))                                     # P[j + 1]: the terms of the j highest positives
  Sd <- c(rev(cumsum(rev(term(k - 1, Fk)))), 0)               # Sd[j + 1]: the terms of positives j, j + 1, ... with one positive fewer above
  lp <- (P[1:m] + Sd[2:(m + 1)]) / (m - 1)                    # one positive out
  Sm <- c(rev(cumsum(rev(term(k, pmax(Fk - 1, 0))))), 0)      # the terms with one negative fewer above
  pa <- m - findInterval(neg, sort(pos))                      # positives above each negative
  ln <- if (n > 1) (P[pa + 1] + Sm[pa + 1]) / m else numeric(0)   # one negative out (a lone negative has no leave-one-out value)
  v <- function(x) if (length(x) > 1) (length(x) - 1) / length(x) * sum((x - mean(x))^2) else 0
  V <- if (natural) v(c(lp, ln)) else v(lp) + v(ln)
  c(A, max(V, 0))
}
stat_T <- function(A, V, a0) if (V > 0 && A < 1) (logit(A) - logit(a0)) * A * (1 - A) / sqrt(V) else if (A > a0) Inf else -Inf

# ---- score shapes: generators and the population AUPRC at the prevalence pi -----------------------------------------------------------
shape <- function(fam, s = 1, q = 0) switch(fam,
  bn = list(name = paste0("bn", s), gp = function(m, th) rnorm(m, th, s), gn = function(n, th) rnorm(n),
            S1 = function(t, th) pnorm(t, th, s, lower.tail = FALSE), S0 = function(t, th) pnorm(t, lower.tail = FALSE), f1 = function(t, th) dnorm(t, th, s), lim = function(th) c(min(-10, th - 10 * s), max(10, th + 10 * s)), br = c(-8, 30)),
  bl = list(name = paste0("bl", s), gp = function(m, th) rlogis(m, th, s), gn = function(n, th) rlogis(n),
            S1 = function(t, th) plogis(t, th, s, lower.tail = FALSE), S0 = function(t, th) plogis(t, lower.tail = FALSE), f1 = function(t, th) dlogis(t, th, s), lim = function(th) c(min(-45, th - 45 * s), max(45, th + 45 * s)), br = c(-15, 60)),
  lehm = list(name = "lehm", gp = function(m, th) th * rexp(m), gn = function(n, th) rexp(n),
            S1 = function(t, th) exp(-t / th), S0 = function(t, th) exp(-t), f1 = function(t, th) exp(-t / th) / th, lim = function(th) c(0, 60 * th), br = c(1.0001, 5000)),
  mixp = list(name = paste0("mixp", q), gp = function(m, th) ifelse(runif(m) < q, rnorm(m), rnorm(m, th)), gn = function(n, th) rnorm(n),
            S1 = function(t, th) q * pnorm(t, lower.tail = FALSE) + (1 - q) * pnorm(t, th, lower.tail = FALSE), S0 = function(t, th) pnorm(t, lower.tail = FALSE), f1 = function(t, th) q * dnorm(t) + (1 - q) * dnorm(t, th), lim = function(th) c(min(-10, th - 10), max(10, th + 10)), br = c(-8, 30)),
  mixn = list(name = paste0("mixn", q), gp = function(m, th) rnorm(m, th), gn = function(n, th) ifelse(runif(n) < q, rnorm(n, th), rnorm(n)),
            S1 = function(t, th) pnorm(t, th, lower.tail = FALSE), S0 = function(t, th) (1 - q) * pnorm(t, lower.tail = FALSE) + q * pnorm(t, th, lower.tail = FALSE), f1 = function(t, th) dnorm(t, th), lim = function(th) c(min(-10, th - 10), max(10, th + 10)), br = c(-8, 30)))
pop_ap <- function(sh, th, pi) { r <- sh$lim(th); t <- seq(r[1], r[2], length.out = 40001); h <- t[2] - t[1]
  x <- sh$S1(t, th); y <- sh$S0(t, th); d <- pi * x + (1 - pi) * y; g <- ifelse(d > 0, pi * x / d, 1) * sh$f1(t, th)
  w <- c(1, rep(c(4, 2), length.out = length(t) - 2), 1); w[length(t) - 1] <- 4; sum(g * w) * h / 3 }
solve_th <- function(sh, a, pi) { f <- function(th) pop_ap(sh, th, pi) - a; b <- sh$br
  if (f(b[1]) > 0 || f(b[2]) < 0) return(NA_real_); uniroot(f, b, tol = 1e-10)$root }
SHAPES <- c(lapply(c(0.5, 0.6, 0.71, 0.85, 1, 1.41, 2), function(s) list(fam = "bn", s = s, crit = TRUE)), lapply(c(0.5, 0.6, 0.71, 0.85, 1, 1.41, 2), function(s) list(fam = "bl", s = s, crit = TRUE)),
  list(list(fam = "lehm", crit = TRUE), list(fam = "mixp", q = 0.15, crit = TRUE), list(fam = "mixn", q = 0.05, crit = TRUE),
       list(fam = "bn", s = 0.4, crit = FALSE), list(fam = "bl", s = 0.4, crit = FALSE), list(fam = "bn", s = 3, crit = FALSE)))
mk <- function(x) shape(x$fam, if (is.null(x$s)) 1 else x$s, if (is.null(x$q)) 0 else x$q)

# ---- SCOPE's plans --------------------------------------------------------------------------------------------------------------------
SV <- fromJSON(file.path(OUT, "scope-values.json"), simplifyVector = FALSE)
stopifnot(all(vapply(SV$designs, function(d) isTRUE(d$parity) && d$scope$version == "93.360", logical(1))))
num <- function(x) if (is.null(x)) NA_real_ else as.numeric(x)
plans <- lapply(SV$designs, function(d) { r <- d$scope$rec; nat <- d$sampling == "natural"; share <- if (nat) 0.2 else 0.5
  stopifnot(identical(r$status, "ok"))
  list(id = d$id, style = d$style, nat = nat, share = share, a1 = num(d$a1), a0 = num(d$a0), W = num(d$scope$W), alpha = num(d$scope$alpha),
       n = num(r$n), cases = if (nat) num(r$cases) else NA, nNeg = if (nat) NA else num(if (is.null(r$negatives)) r$n else r$negatives),
       crit = num(r$crit), qU = num(r$qHi), qL = num(r$qLo)) })

# ---- code checks (before the run) -------------------------------------------------------------------------------------------------
set.seed(20261202); chk <- list()
for (i in 1:60) { m <- sample(3:40, 1); n <- sample(2:60, 1); pos <- rnorm(m, 1); neg <- rnorm(n); nat <- i %% 2 == 0
  j <- auprc_jack(pos, neg, nat); A0 <- function(p, q) mean(term(0:(length(p) - 1), length(q) - findInterval(sort(p, decreasing = TRUE), sort(q))))
  lp <- vapply(seq_len(m), function(k) A0(pos[-k], neg), 1); ln <- vapply(seq_len(n), function(k) A0(pos, neg[-k]), 1)
  v <- function(x) (length(x) - 1) / length(x) * sum((x - mean(x))^2); Vb <- if (nat) v(c(lp, ln)) else v(lp) + v(ln)
  pr <- if (requireNamespace("PRROC", quietly = TRUE)) PRROC::pr.curve(scores.class0 = pos, scores.class1 = neg)$auc.integral else NA_real_
  chk[[i]] <- data.frame(check = "estimate and jackknife variance", case = i, natural = nat, m = m, n = n, A = j[1], A_prroc = pr, V = j[2], V_bruteforce = Vb,
    ok = abs(j[2] - Vb) <= 1e-10 * max(1, Vb) && (is.na(pr) || abs(j[1] - pr) < 1e-9)) }
for (x in SHAPES) { sh <- mk(x); for (p in plans) for (a in unique(c(p$a1, if (p$style == "fda") p$a0))) { th <- solve_th(sh, a, p$share)
  chk[[length(chk) + 1]] <- data.frame(check = paste("location of", sh$name), case = p$id, natural = p$nat, m = NA, n = NA, A = a, A_prroc = if (is.na(th)) NA else pop_ap(sh, th, p$share), V = th, V_bruteforce = NA,
    ok = is.na(th) || abs(pop_ap(sh, th, p$share) - a) < 1e-7) } }
CK <- do.call(rbind, chk); write.csv(CK, file.path(OUT, "code-checks.csv"), row.names = FALSE); stopifnot(all(CK$ok))

# ---- cells ---------------------------------------------------------------------------------------------------------------------------
cells <- list()
for (p in plans) for (x in SHAPES) {
  if (p$style == "fda") { cells[[length(cells) + 1]] <- list(p = p, x = x, hyp = "null (AUPRC at the floor)", a = p$a0, reps = NS$null)
                          cells[[length(cells) + 1]] <- list(p = p, x = x, hyp = "alternative (anticipated AUPRC)", a = p$a1, reps = NS$alt) }
  else cells[[length(cells) + 1]] <- list(p = p, x = x, hyp = "anticipated AUPRC", a = p$a1, reps = NS$ci) }
for (k in seq_along(cells)) cells[[k]]$k <- k
run_cell <- function(cl) {
  set.seed(20261202 + 1000 * cl$k); p <- cl$p; sh <- mk(cl$x); th <- solve_th(sh, cl$a, p$share); t0 <- proc.time()[3]
  base <- data.frame(k = cl$k, design_id = p$id, style = p$style, sampling = if (p$nat) "natural" else "enriched", shape = sh$name, criterion_shape = cl$x$crit, hypothesis = cl$hyp,
    auprc = cl$a, location = th, n_pos = if (p$nat) NA else p$n, n_neg = if (p$nat) NA else p$nNeg, cases = if (p$nat) p$cases else p$n + p$nNeg, stringsAsFactors = FALSE)
  if (is.na(th)) return(cbind(base, analysis = "not attainable", rate = NA, mcse = NA, n_sim = 0, limit = NA, within = NA, extra = "the shape cannot reach this AUPRC", seconds = 0))
  R <- cl$reps; out <- matrix(NA_real_, R, 3)
  for (i in seq_len(R)) { if (p$nat) { k <- rbinom(1, p$cases, p$share); nn <- p$cases - k } else { k <- p$n; nn <- p$nNeg }
    if (k < 2 || nn < 1) next
    j <- auprc_jack(sh$gp(k, th), sh$gn(nn, th), p$nat); out[i, ] <- c(j, 1) }
  ok <- !is.na(out[, 3]); A <- out[, 1]; V <- out[, 2]
  pr <- function(x) { r <- mean(x); c(r, sqrt(r * (1 - r) / length(x))) }
  if (p$style == "fda") { Tt <- vapply(seq_len(R), function(i) if (ok[i]) stat_T(A[i], V[i], p$a0) else -Inf, 1)
    a <- p$alpha; za <- qnorm(1 - a); r1 <- pr(Tt > p$crit); r2 <- pr(Tt > za); null <- grepl("^null", cl$hyp)
    lim <- if (null) a + 3 * r1[2] + 0.12 * a else NA
    res <- rbind(cbind(base, analysis = "planned test (SCOPE's critical value)", rate = r1[1], mcse = r1[2], n_sim = R, limit = lim, within = if (null) r1[1] <= lim else NA, extra = sprintf("critical value %.6f; studies without a test %.5f", p$crit, mean(!ok))),
                 cbind(base, analysis = "the same statistic against z (comparison)", rate = r2[1], mcse = r2[2], n_sim = R, limit = NA, within = NA, extra = sprintf("z %.4f", za)))
  } else { z <- qnorm(0.975); L <- logit(cl$a)
    good <- ok & V > 0 & A < 1 & A > 0; S <- ifelse(good, sqrt(pmax(V, 0)) / (A * (1 - A)), NA); lA <- ifelse(good, logit(pmin(pmax(A, 1e-12), 1 - 1e-12)), NA)
    cov <- good & lA - p$qU * S <= L & L <= lA + p$qL * S; hw <- ifelse(good, (expit(lA + p$qL * S) - expit(lA - p$qU * S)) / 2, NA)
    covz <- good & abs(lA - L) <= z * S
    r1 <- pr(cov); r3 <- pr(!is.na(hw) & hw <= p$W + 1e-12); r2 <- pr(covz); lim <- 0.95 - 3 * r1[2] - 0.12 * 0.05
    res <- rbind(cbind(base, analysis = "planned interval (SCOPE's multipliers)", rate = r1[1], mcse = r1[2], n_sim = R, limit = lim, within = r1[1] >= lim, extra = sprintf("q_U %.6f, q_L %.6f; no interval %.5f", p$qU, p$qL, mean(!good))),
                 cbind(base, analysis = "share of studies with half-width at most W", rate = r3[1], mcse = r3[2], n_sim = R, limit = NA, within = NA, extra = sprintf("median half-width %.4f", median(hw, na.rm = TRUE))),
                 cbind(base, analysis = "the same interval with z (comparison)", rate = r2[1], mcse = r2[2], n_sim = R, limit = NA, within = NA, extra = "")) }
  res$seconds <- round(proc.time()[3] - t0, 1); res }
R <- mclapply(cells, function(cl) { r <- tryCatch(run_cell(cl), error = function(e) structure(data.frame(), err = paste(cl$p$id, cl$hyp, conditionMessage(e))))
  cat(sprintf("[%s] cell %d %s %s %s done\n", format(Sys.time(), "%H:%M:%S"), cl$k, cl$p$id, mk(cl$x)$name, cl$hyp)); r }, mc.cores = CORES, mc.preschedule = FALSE, mc.set.seed = FALSE)
errs <- unlist(lapply(R, function(x) attr(x, "err"))); if (length(errs)) { print(errs); stop("a cell failed") }
cells_out <- do.call(rbind, R); cells_out <- cells_out[order(cells_out$k), ]
write.csv(cells_out, file.path(OUT, "cells.csv"), row.names = FALSE)
writeLines(c(capture.output(sessionInfo()), "", sprintf("numbers of simulated studies: null %d, alternative %d, interval %d (factor %g)", NS$null, NS$alt, NS$ci, FACT),
  paste("finished:", format(Sys.time(), "%Y-%m-%d %H:%M:%S %Z"))), file.path(OUT, "R-session.txt"))
crit <- cells_out[cells_out$criterion_shape & !is.na(cells_out$within), ]
cat(sprintf("cells %d; criterion rows %d, within the criterion %d\n", length(cells), nrow(crit), sum(crit$within)))
