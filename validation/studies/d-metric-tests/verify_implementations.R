# Validation study (d): code verification. The estimators and tests of lib_metrics.R are checked against established R
# packages on random data, and against values read from the frozen build, before any design is simulated.
# Run: Rscript verify_implementations.R  (from this folder, after scope_values.js and scope_ap_interval.js)
suppressPackageStartupMessages({ library(gsDesign); library(pROC); library(PRROC); library(statpsych); library(jsonlite) })
source("lib_metrics.R"); set.seed(20261122); out <- list()
chk <- function(name, maxdiff, tol) { ok <- is.finite(maxdiff) && maxdiff <= tol; out[[length(out) + 1]] <<- data.frame(check = name, max_abs_difference = signif(maxdiff, 3), tolerance = tol, pass = ok); cat(sprintf("%-78s max diff %.3g  %s\n", name, maxdiff, if (ok) "ok" else "FAIL")) }

# 1. Farrington-Manning score statistic against gsDesign::testBinomial (adj = 0, scale = "Difference")
d <- 0
for (i in 1:400) { n1 <- sample(20:400, 1); n2 <- sample(20:400, 1); x1 <- rbinom(1, n1, runif(1, .6, .99)); x2 <- rbinom(1, n2, runif(1, .01, .3)); d0 <- runif(1, .3, .85)
  z <- fm_score_z(x1, n1, x2, n2, d0); zg <- testBinomial(x1 = x1, x2 = x2, n1 = n1, n2 = n2, delta0 = d0, adj = 0, scale = "Difference"); if (is.finite(z) && is.finite(zg)) d <- max(d, abs(z - zg)) }
chk("Farrington-Manning score Z vs gsDesign::testBinomial (400 random tables)", d, 1e-6)

# 2. Price-Bonett interval against statpsych::ci.lc.prop.bs
d <- 0
for (i in 1:200) { nP <- sample(20:300, 1); nN <- sample(20:300, 1); x <- rbinom(1, nP, .93); y <- rbinom(1, nN, .9)
  mine <- ba_pb_interval(x, y, nP, nN, 0.95, 0.9); ref <- ci.lc.prop.bs(0.05, c(x, y), c(nP, nN), c(.5, .5)); d <- max(d, abs(mine$lo - ref[1, "LL"]), abs(mine$hi - ref[1, "UL"])) }
chk("Price-Bonett interval vs statpsych::ci.lc.prop.bs (200 random tables)", d, 1e-9)

# 3. empirical AUROC and DeLong variance against pROC
d1 <- 0; d2 <- 0
for (i in 1:200) { m <- sample(15:120, 1); n <- sample(15:120, 1); pos <- rnorm(m, runif(1, .5, 3)); neg <- rnorm(n)
  a <- auc_delong(pos, neg); r <- roc(response = c(rep(1, m), rep(0, n)), predictor = c(pos, neg), levels = c(0, 1), direction = "<", quiet = TRUE)
  d1 <- max(d1, abs(a["auc"] - as.numeric(auc(r)))); d2 <- max(d2, abs(a["var"] - as.numeric(var(r, method = "delong")))) }
chk("empirical AUROC vs pROC::auc (200 random samples)", d1, 1e-12); chk("DeLong variance vs pROC::var(method = 'delong')", d2, 1e-12)

# 4. interpolated AUPRC against PRROC::pr.curve(...)$auc.integral
d <- 0
for (i in 1:300) { m <- sample(10:150, 1); n <- sample(10:400, 1); pos <- rnorm(m, runif(1, .3, 3), runif(1, .5, 2)); neg <- rnorm(n)
  d <- max(d, abs(auprc_interp(pos, neg) - pr.curve(scores.class0 = pos, scores.class1 = neg)$auc.integral)) }
chk("interpolated AUPRC vs PRROC::pr.curve auc.integral (300 random samples)", d, 1e-10)

# 4b. sixth build (#665, #674; dated deviation of protocol.md): the jackknife variance of lib_metrics.R against a brute-force leave-one-out, and
# the estimate, its variance, the statistic and the interval against the R script SCOPE publishes with the plan (auprc_test.R, read from the build).
# Its random numbers come from a seed of its own, and the stream of the checks below is restored, so that their random points are those of
# the registered run.
rs4b <- .Random.seed; set.seed(20261202)
d1 <- 0
for (i in 1:200) { m <- sample(3:60, 1); n <- sample(2:80, 1); pos <- rnorm(m, runif(1, .3, 3)); neg <- rnorm(n); nat <- i %% 2 == 0; j <- auprc_jack(pos, neg, nat)
  lp <- vapply(seq_len(m), function(k) auprc_interp(pos[-k], neg), 1); ln <- if (n > 1) vapply(seq_len(n), function(k) auprc_interp(pos, neg[-k]), 1) else numeric(0)
  v <- function(x) if (length(x) > 1) (length(x) - 1) / length(x) * sum((x - mean(x))^2) else 0; Vb <- if (nat) v(c(lp, ln)) else v(lp) + v(ln)
  d1 <- max(d1, abs(j[1] - auprc_interp(pos, neg)), abs(j[2] - Vb) / max(1, Vb)) }
chk("AUPRC jackknife variance vs brute-force leave-one-out (200 random studies, fixed and random class counts)", d1, 1e-12)
html <- paste(readLines(Sys.getenv("SCOPE_BUILD_SRC", "../../../../pathology-ai-sample-size-calculator.html"), warn = FALSE), collapse = "\n")
rs <- regmatches(html, regexpr('(?s)<script type="text/plain" id="auprcTestR"[^>]*>.*?</script>', html, perl = TRUE)); stopifnot(length(rs) == 1)
sc <- new.env(); eval(parse(text = sub('(?s)^<script[^>]*>(.*)</script>$', '\\1', rs, perl = TRUE)), envir = sc)
d2 <- 0; d3 <- 0
for (i in 1:120) { m <- sample(3:60, 1); n <- sample(2:80, 1); pos <- rnorm(m, runif(1, .3, 3)); neg <- rnorm(n); nat <- i %% 2 == 0; lab <- c(rep(1, m), rep(0, n)); s <- c(pos, neg)
  j <- auprc_jack(pos, neg, nat); t <- sc$auprc_test(s, lab, auprc0 = 0.6, crit = 2, sampling = if (nat) "natural" else "enriched")
  d2 <- max(d2, abs(j[1] - t$auprc), abs(j[2] - t$jackknife_variance), if (is.finite(t$statistic)) abs(ap_T(j[1], j[2], 0.6) - t$statistic) else 0)
  iv <- sc$auprc_interval(s, lab, q_u = 3, q_l = 2, sampling = if (nat) "natural" else "enriched"); mine <- ap_jack_interval(j[1], j[2], 3, 2)
  if (is.finite(iv$lower)) d3 <- max(d3, abs(mine$lo - iv$lower), abs(mine$hi - iv$upper)) }
chk("AUPRC estimate, jackknife variance and statistic vs SCOPE's R script auprc_test (120 random studies)", d2, 1e-12)
chk("AUPRC interval vs SCOPE's R script auprc_interval (120 random studies)", d3, 1e-12)
assign(".Random.seed", rs4b, envir = .GlobalEnv)

# 5. the delta-method variance (numerical derivatives) against the analytic multinomial form g'(diag(q) - q q')g for MCC and F1
anal <- function(metric, a, b, p, design) { q <- c(p * a, (1 - p) * (1 - b), p * (1 - a), (1 - p) * b)   # TP, FP, FN, TN
  if (metric == "mcc") { m <- c(q[1] + q[2], q[1] + q[3], q[4] + q[2], q[4] + q[3]); D <- sqrt(prod(m)); M <- (q[1] * q[4] - q[2] * q[3]) / D
    mem <- rbind(c(1, 1, 0, 0), c(1, 0, 1, 0), c(0, 1, 0, 1), c(0, 0, 1, 1)); g <- c(q[4], -q[3], -q[2], q[1]) / D - M * 0.5 * as.numeric(mem %*% (1 / m))
  } else { Dn <- 2 * q[1] + q[2] + q[3]; g <- c(2 * (q[2] + q[3]), -2 * q[1], -2 * q[1], 0) / Dn^2 }
  if (design == "natural") sum(g^2 * q) - sum(g * q)^2 else p * a * (1 - a) * (g[1] - g[3])^2 + (1 - p) * b * (1 - b) * (g[2] - g[4])^2 }
d <- 0
for (i in 1:500) { a <- runif(1, .6, .99); b <- runif(1, .6, .99); p <- runif(1, .1, .9); for (mt in c("mcc", "f1")) for (ds in c("enriched", "natural")) { v <- delta_var(mt, a, b, p, ds); va <- anal(mt, a, b, p, ds); d <- max(d, abs(v - va) / va) } }
chk("delta-method variance, numerical vs analytic gradient (relative, 500 tables x 2 metrics x 2 designs)", d, 1e-6)

# 6. binormal AUPRC model: the separation and the influence-function variances SCOPE reports for its default FDA design (read from the
#    build: results/scope-values.json, design AUPRC-F1; the separation is printed in the Active formula)
SV <- fromJSON("results/scope-values.json", simplifyVector = FALSE); byid <- function(id) Filter(function(d) d$id == id, SV$designs)[[1]]$scope
f1 <- byid("AUPRC-F1"); V1s <- as.numeric(f1$metricFormulaMeta$V_AUPRC); V0s <- as.numeric(f1$metricFormulaMeta$V0_AUPRC)
b1 <- binormal_auprc_logit_var(0.97, 0.5, 1); b0 <- binormal_auprc_logit_var(0.87, 0.5, 1)
mus <- as.numeric(sub(".*?(?:μ|mu) = ([0-9.]+).*", "\\1", f1$formula, perl = TRUE)); cat(sprintf("separation printed by SCOPE: %s; V1 %.7f, V0 %.7f\n", format(mus), V1s, V0s))
chk("binormal separation mu for AUPRC 0.97 at prevalence 0.5 vs the value SCOPE prints", abs(b1["mu"] - mus), 5e-5)
chk("influence-function variance V1 at AUPRC 0.97 vs SCOPE's value (relative)", abs(b1["V"] - V1s) / V1s, 1e-4)
chk("influence-function variance V0 at AUPRC 0.87 vs SCOPE's value (relative)", abs(b0["V"] - V0s) / V0s, 1e-4)
#    and the same variance against a brute-force simulation at 2,000 positives (n_pos Var(logit AUPRC-hat)), 8,000 studies
sim <- replicate(8000, logit(auprc_interp(rnorm(2000, b1["mu"]), rnorm(2000))))
chk("V1 at AUPRC 0.97: n_pos x Var(logit estimate) at 2,000 positives, 8,000 studies, vs influence-function value (relative)", abs(2000 * var(sim) - b1["V"]) / b1["V"], 0.06)

# 7. the score models of the AUPRC cells have the planned population AUPRC: mean interpolated estimate at 5,000 + 5,000 cases (or
#    2,000 + 8,000 at a prevalence of 0.2), 200 studies, against the planned value
d <- 0
for (cs in list(list("binormal", 0.97, 0.5), list("binormal-sd2", 0.97, 0.5), list("logistic", 0.97, 0.5), list("logistic", 0.87, 0.5), list("binormal-sd2", 0.87, 0.5), list("logistic", 0.90, 0.5), list("binormal", 0.97, 0.2))) {
  dist <- cs[[1]]; a <- cs[[2]]; pi <- cs[[3]]; m <- round(10000 * pi); n <- 10000 - m
  if (dist == "logistic") { mu <- logistic_mu_for_auprc(a, pi); gp <- function(k) rlogis(k, mu); gn <- function(k) rlogis(k) } else { sd1 <- if (dist == "binormal-sd2") 2 else 1; mu <- binormal_mu_for_auprc(a, pi, sd1); gp <- function(k) rnorm(k, mu, sd1); gn <- function(k) rnorm(k) }
  e <- mean(replicate(200, auprc_interp(gp(m), gn(n)))); cat(sprintf("   %-13s AUPRC %.2f at prevalence %.1f: separation %.4f, mean estimate %.5f\n", dist, a, pi, mu, e)); d <- max(d, abs(e - a)) }
chk("population AUPRC of the binormal, unequal-variance and logistic score models vs the planned value (7 models)", d, 0.002)

# 8. the bootstrap of the interpolated AUPRC in closed form (auprc_boot_counts) against the estimator applied to the resampled vectors
d <- 0
for (i in 1:300) { m <- sample(5:60, 1); n <- sample(5:150, 1); pos <- rnorm(m, runif(1, .5, 3)); neg <- rnorm(n); D <- rmultinom(3, m, rep(1 / m, m)); C <- rmultinom(3, n, rep(1 / n, n))
  f <- auprc_boot_counts(pos, neg, D, C); ps <- sort(pos, decreasing = TRUE); nd <- sort(neg, decreasing = TRUE)
  for (j in 1:3) d <- max(d, abs(auprc_interp(rep(ps, D[, j]), rep(nd, C[, j])) - f[j])) }
chk("bootstrap AUPRC in closed form vs auprc_interp on the resampled scores (900 resamples)", d, 1e-12)

# 9. the tabulated variance components (ap_var_table, a spline over the AUPRC value) against the direct computation
d <- 0
for (pi in c(0.5, 0.2)) { tab <- ap_var_table(pi); for (a in c(runif(40, pi + 0.05, 0.9985), 0.999, 0.9993, 0.9997, 0.99985)) { ratio <- runif(1, 0.5, 6); v <- binormal_auprc_logit_var(a, pi, ratio)
  d <- max(d, abs((tab$v1(a) + tab$v0(a) / ratio) / (a * (1 - a))^2 - v["V"]) / v["V"]) } }
chk("AUPRC variance from the interpolation table vs the direct computation (relative; 88 points up to 0.99985, prevalence 0.5 and 0.2)", d, 1e-4)

# 10. the interval a CAP-style AUPRC study reports: the R implementation against the interval SCOPE's glossary calculator returns
AP <- fromJSON("results/scope-ap-interval.json", simplifyVector = FALSE); stopifnot(isTRUE(AP$parity)); pts <- AP$builds[[1]]$points; d <- 0; dv <- 0; tabs <- list()
for (pt in pts) { pi <- if (as.numeric(pt$prevalence) > 0) as.numeric(pt$prevalence) else pt$nPos / (pt$nPos + pt$nNeg); key <- format(pi); if (is.null(tabs[[key]])) tabs[[key]] <- ap_var_table(pi)
  r <- ap_logit_interval(pt$a, pt$nPos, pt$nNeg, tabs[[key]], pt$level); d <- max(d, abs(r$lo - pt$lo), abs(r$hi - pt$hi), abs(r$hw - pt$hw)); dv <- max(dv, abs(r$V - pt$V) / pt$V)
  cat(sprintf("   estimate %.3f, %d + %d, prevalence %.2f: SCOPE %.5f to %.5f (half-width %.5f); R %.5f to %.5f (half-width %.5f)\n", pt$a, pt$nPos, pt$nNeg, pi, pt$lo, pt$hi, pt$hw, r$lo, r$hi, r$hw)) }
chk(sprintf("AUPRC logit interval, R vs SCOPE's glossary calculator: limits and half-width (%d inputs)", length(pts)), d, 2e-4)
chk("AUPRC logit interval, R vs SCOPE's glossary calculator: variance per positive case (relative)", dv, 2e-3)
chk("no interval at an estimate of 1 or at or below the prevalence: SCOPE's calculator returns none for the three test inputs", as.numeric(!all(unlist(AP$builds[[1]]$undefinedAt))), 0)

# 11. AUROC: the planning equation with the Hanley-McNeil variances of the named score test gives the count SCOPE plans
#     n = (z_a sqrt(V0) + z_b sqrt(V1))^2 / (A1 - A0)^2 with V(A) = n x hm_var_ls(A, s n, (1 - s) n) per total case
d <- 0
for (id in c("AUROC-F1", "AUROC-F2", "AUROC-F3", "AUROC-F4")) { s <- byid(id); tv <- s$metricRowModel$twoVar[[1]]; sh <- as.numeric(tv$s); A1 <- as.numeric(tv$A1); A0 <- as.numeric(tv$A0)
  V <- function(A) hm_var_ls(A, sh, 1 - sh); n <- (qnorm(1 - as.numeric(s$alpha)) * sqrt(V(A0)) + qnorm(as.numeric(s$power)) * sqrt(V(A1)))^2 / (A1 - A0)^2
  cat(sprintf("   %s: planning equation %.4f; SCOPE's evaluable total %.4f\n", id, n, as.numeric(s$metricNTotalUninflated))); d <- max(d, abs(n - as.numeric(s$metricNTotalUninflated)) / n) }
chk("AUROC planning equation with the variance of the named score test vs SCOPE's evaluable total (relative, 4 designs)", d, 1e-6)

# 12. the rejection region of the Farrington-Manning test built from the candidate tables only (ba_rej_matrix) against every table tested
d <- 0
for (i in 1:30) { nP <- sample(5:80, 1); nN <- sample(5:120, 1); J0 <- runif(1, .3, .85); g <- expand.grid(x = 0:nP, y = 0:nN)
  d <- max(d, sum(ba_rej_matrix(nP, nN, J0, 0.025) != matrix(ba_fm_reject(g$x, g$y, nP, nN, J0, 0.025), nP + 1, nN + 1))) }
chk("Farrington-Manning rejection region: candidate tables only vs every table (30 random designs; tables that differ)", d, 0)

res <- do.call(rbind, out); dir.create("results", showWarnings = FALSE); write.csv(res, "results/code-verification.csv", row.names = FALSE)
cat(sprintf("\n%d of %d checks pass\n", sum(res$pass), nrow(res))); if (!all(res$pass)) quit(status = 1)
