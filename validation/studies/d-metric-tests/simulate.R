# Validation study (d): the main simulation and the enumerations. Protocol: protocol.md (fixed before this script was first run in full).
# Reads SCOPE's plan for every design from results/scope-values.json, simulates the planned study at the planned
# counts, analyzes each simulated study with the analysis SCOPE's methods paragraph names, and writes
#   results/raw-cells.csv, results/summary.csv, results/exact-enumeration.csv, results/ba-enumeration.csv,
#   results/halfwidth-at-anticipated.csv, results/auprc-cap-range.csv, R-session.txt
# Run from this folder:  Rscript simulate.R            (2 processes)
# A smoke test of the code (not a result): SMOKE=1 SMOKE_OUT=/some/folder Rscript simulate.R  (a few hundred studies per cell, other seeds)
suppressPackageStartupMessages({ library(jsonlite); library(parallel) })
source("lib_metrics.R")
SMOKE <- nzchar(Sys.getenv("SMOKE")); CORES <- 2L
OUT <- if (SMOKE) Sys.getenv("SMOKE_OUT", file.path(tempdir(), "vd-smoke")) else "results"; dir.create(OUT, showWarnings = FALSE, recursive = TRUE)
SEED0 <- if (SMOKE) 777L else 20261122L
NS <- if (SMOKE) list(tab = 2000L, auroc = 300L, ap = 200L, apci = 60L, boot = 50L, range = 300L) else list(tab = 200000L, auroc = 50000L, ap = 20000L, apci = 10000L, boot = 500L, range = 20000L)
# D_DEV_FACTOR (dated deviation of protocol.md): a development run with fewer simulated studies per cell; not a result
DEVF <- as.numeric(Sys.getenv("D_DEV_FACTOR", "1")); if (DEVF != 1) NS <- lapply(NS, function(x) max(100L, as.integer(round(x * DEVF))))
if (!SMOKE) { stamp <- c(paste("protocol.md sha256:", system("shasum -a 256 protocol.md | cut -d' ' -f1", intern = TRUE)), paste(if (nzchar(Sys.getenv("ONLY_CELLS"))) paste0("simulation of cells ", Sys.getenv("ONLY_CELLS"), " started:") else "main simulation started:", format(Sys.time(), "%Y-%m-%d %H:%M:%S %Z")))
  writeLines(c(if (nzchar(Sys.getenv("ONLY_CELLS")) && file.exists(file.path(OUT, "protocol.sha256"))) readLines(file.path(OUT, "protocol.sha256")), stamp), file.path(OUT, "protocol.sha256")) }

SV <- fromJSON("results/scope-values.json", simplifyVector = FALSE)
stopifnot(all(vapply(SV$designs, function(d) isTRUE(d$parity) && d$scope$version == "93.370" && d$scope$status == "ok", logical(1))))
num <- function(x) if (is.null(x)) NA_real_ else as.numeric(x)
FAM <- c(ba = "balanced accuracy", mcc = "MCC", f1 = "F1", auroc = "AUROC", auprc = "AUPRC")

# ---------------------------------------------------------------------------------------------------------------
# cells: one row per (design, hypothesis or distribution); built from SCOPE's own records. `grp` fixes the order of
# the cells (and with it the seed of each cell): all cells of group 1 in design order, then the cells of group 2.
# ---------------------------------------------------------------------------------------------------------------
cells <- list(); addc <- function(..., grp = 1L) cells[[length(cells) + 1]] <<- list(..., grp = grp)
solve_b <- function(metric, a, p, M0) uniroot(function(b) metric_fun(metric)(a, b, p) - M0, c(1e-6, 1 - 1e-9), tol = 1e-12)$root
for (d in SV$designs) {
  s <- d$scope; nat <- d$sampling == "natural"; pe <- vapply(s$perRowEval, as.numeric, 1); alpha <- num(s$alpha); W <- num(s$W)
  share <- if (nat) 0.2 else 0.5
  base <- list(id = d$id, metric = d$metric, style = d$style, sampling = d$sampling, share = share, alpha = alpha, W = W, target = num(s$power), note0 = d$note)
  cnt_cont <- function() if (nat) list(n = ceiling(sum(pe) - 1e-9)) else list(nP = ceiling(pe[1] - 1e-9), nN = ceiling(pe[2] - 1e-9))   # counts from the Per-class card
  cnt_int <- function(n) if (nat) list(n = n) else { nP <- ceiling(n * share - 1e-9); list(nP = nP, nN = n - nP) }                       # SCOPE's enumeration counts
  if (d$metric %in% c("mcc", "f1")) {
    if (d$style == "fda") { tv <- s$metricRowModel$twoVar[[1]]; stopifnot(abs(num(tv$s) - share) < 1e-9, !is.null(tv$exact))
      a1 <- num(tv$a); b1 <- num(tv$b); a0 <- num(tv$a0); b0 <- num(tv$b0); M1 <- num(tv$M1); M0 <- num(tv$M0)
      stopifnot(abs(metric_fun(d$metric)(a1, b1, share) - M1) < 1e-9, abs(metric_fun(d$metric)(a0, b0, share) - M0) < 1e-6)   # the tables have the stated metric values
      cn <- cnt_int(num(tv$exact$n))
      addc(base = base, kind = "tab-test", hyp = "alternative", a = a1, b = b1, M0 = M0, cn = cn, scope = num(tv$exact$power), quantity = "power")
      addc(base = base, kind = "tab-test", hyp = "null (restricted-MLE table)", a = a0, b = b0, M0 = M0, cn = cn, scope = num(tv$exact$size), quantity = "type1")
      if (d$id %in% c("MCC-F1", "F1-F1")) { bb <- solve_b(d$metric, a1, share, M0)
        addc(base = base, kind = "tab-test", hyp = "null (boundary: specificity lowered)", a = a1, b = bb, M0 = M0, cn = cn, scope = alpha, quantity = "type1", robust = TRUE) }
    } else { tr <- s$metricRowModel$capTr[[1]]; Mt <- num(tr$M); im <- s$inputsMetric
      if (d$metric == "mcc") { a1 <- num(s$Se); b1 <- num(s$Sp) } else { F1 <- num(im$F1_1); P <- num(im$P_1); a1 <- F1 * P / (2 * P - F1); b1 <- 1 - (share * a1 * (1 - P) / P) / (1 - share) }
      stopifnot(abs(metric_fun(d$metric)(a1, b1, share) - Mt) < 1e-9)
      addc(base = base, kind = "tab-ci", hyp = "anticipated table", a = a1, b = b1, Mt = Mt, cn = cnt_int(num(tr$nCov)), scope = num(tr$cov), quantity = "coverage") }
  } else if (d$metric == "ba") {
    if (d$style == "fda") { tv <- s$baDesign$test; ex <- tv$exact; stopifnot(abs(num(tv$s) - share) < 1e-9, !is.null(ex))
      Se <- num(tv$Se); Sp <- num(tv$Sp); Se0 <- num(tv$Se0); Sp0 <- num(tv$Sp0); J0 <- num(tv$J0); Delta <- num(tv$gap)
      stopifnot(abs((Se0 + Sp0) / 2 - ((Se + Sp) / 2 - Delta)) < 1e-9, abs(J0 - (Se + Sp - 1 - 2 * Delta)) < 1e-12)
      cn <- if (nat) list(n = num(ex$n)) else list(nP = num(ex$n1), nN = num(ex$n2))     # the enumerated allocation SCOPE states
      stopifnot(isTRUE(all.equal(unlist(cn), unlist(cnt_cont()))))                       # and the Per-class card shows the same counts
      addc(base = base, kind = "ba-test", hyp = "alternative", a = Se, b = Sp, J0 = J0, cn = cn, scope = num(ex$power), quantity = "power")
      addc(base = base, kind = "ba-test", hyp = "null (restricted-MLE table)", a = Se0, b = Sp0, J0 = J0, cn = cn, scope = alpha, quantity = "type1")
      if (d$id == "BA-F1") addc(base = base, kind = "ba-test", hyp = "null (boundary: specificity lowered)", a = Se, b = Sp - 2 * Delta, J0 = J0, cn = cn, scope = alpha, quantity = "type1", robust = TRUE)
      f <- num(ex$sizeAt); stopifnot(is.finite(f), is.finite(num(ex$size)))
      addc(base = base, kind = "ba-test", hyp = "null (boundary point with the largest rejection probability)", a = f + J0, b = 1 - f, J0 = J0, cn = cn, scope = num(ex$size), quantity = "type1", grp = 2L)
    } else { pb <- s$metricRowModel$capPB[[1]]; Se <- num(pb$Se); Sp <- num(pb$Sp)
      addc(base = base, kind = "ba-ci", hyp = "anticipated table", a = Se, b = Sp, Mt = (Se + Sp) / 2, cn = cnt_cont(), scope = 0.95, quantity = "coverage") }
  } else if (d$metric == "auroc") {
    dists <- if (d$id %in% c("AUROC-F1", "AUROC-C1")) c("binormal", "binormal-sd2", "biexponential") else "binormal"
    if (d$style == "fda") { tv <- s$metricRowModel$twoVar[[1]]; A1 <- num(tv$A1); A0 <- num(tv$A0); cn <- cnt_cont()
      for (ds in dists) { addc(base = base, kind = "auroc-test", hyp = "alternative", dist = ds, A = A1, A0 = A0, cn = cn, scope = num(s$powerPlan$point), quantity = "power", robust = ds != "binormal")
                          addc(base = base, kind = "auroc-test", hyp = "null (AUROC at the floor)", dist = ds, A = A0, A0 = A0, cn = cn, scope = alpha, quantity = "type1", robust = ds != "binormal") }
    } else { tr <- s$metricRowModel$capTr[[1]]; A1 <- num(tr$M)
      # sixth build (#682): the interval SCOPE plans is the logit interval with the DeLong standard error and its two multipliers (read from the plan)
      ca <- s$apSim$claims[[1]]; ra <- ca$rec; stopifnot(identical(ca$sim, "ok"), identical(ra$status, "ok"), identical(ra$metric, "auroc"))
      for (ds in dists) addc(base = base, kind = "auroc-ci", hyp = "anticipated AUROC", dist = ds, A = A1, cn = cnt_cont(), scope = 0.95, quantity = "coverage", robust = ds != "binormal", qU = num(ra$qHi), qL = num(ra$qLo), scopeIntHW = num(ra$halfWidth)) }
  } else if (d$metric == "auprc") {
    cl <- s$apSim$claims[[1]]; rec <- cl$rec; sp <- s$apSim$spec$claims[[1]]; stopifnot(identical(cl$sim, "ok"), identical(rec$status, "ok"), abs(num(sp$pi) - share) < 1e-9)
    ratio <- num(sp$ratio); nPos <- max(num(rec$n), if (nat) 0 else ceiling(pe[1] - 1e-9)); cn <- if (nat) list(n = ceiling(sum(pe) - 1e-9)) else list(nP = nPos, nN = round(ratio * nPos))
    # natural sampling: SCOPE plans a number of cases and simulates each study with a binomial number of positive cases; the count SCOPE's own simulation
    # uses (rec$cases) is the planned evaluable total of an FDA-style design, and the formula count of a CAP-style design (its total can be raised by the minimum count per class)
    if (nat) { stopifnot(isTRUE(rec$natural), identical(rec$classCounts, "binomial"), identical(rec$estimate, "sample"), abs(num(rec$positiveShare) - share) < 1e-9); if (d$style == "fda") stopifnot(cn$n == num(rec$cases)) }
    nRecCases <- if (nat) num(rec$cases) else NA
    dists <- c("binormal", if (d$id %in% c("AUPRC-F1", "AUPRC-C1")) "binormal-sd2", if (d$id %in% c("AUPRC-F1", "AUPRC-C1")) "logistic", if (d$id == "AUPRC-C3") c("binormal-sd2", "logistic"))
    g2 <- function(ds) if (ds == "logistic" || (d$id == "AUPRC-C3" && ds != "binormal")) 2L else 1L
    # sixth build (#665, #673, #674; dated deviation of protocol.md): FDA style, the studentized test against SCOPE's critical value c (the
    # stated type I error of the null cell with normal scores is SCOPE's simulated value under that model); CAP style, the jackknife interval
    # with SCOPE's multipliers (the range of the estimate is no longer stated by SCOPE: its columns stay empty)
    if (d$style == "fda") {
      for (ds in dists) { addc(base = base, kind = "ap-test", hyp = "alternative", dist = ds, A = num(sp$a1), A0 = num(sp$a0), crit = num(rec$crit), cn = cn, scope = num(rec$power), quantity = "power", robust = ds != "binormal", ratio = ratio, nRec = num(rec$n), grp = g2(ds))
                          addc(base = base, kind = "ap-test", hyp = "null (AUPRC at the floor)", dist = ds, A = num(sp$a0), A0 = num(sp$a0), crit = num(rec$crit), cn = cn, scope = num(rec$sizePlan), quantity = "type1", robust = ds != "binormal", ratio = ratio, nRec = num(rec$n), grp = g2(ds)) }
    } else for (ds in dists) addc(base = base, kind = "ap-ci", hyp = "anticipated AUPRC", dist = ds, A = num(sp$a1), cn = cn, scope = 0.95, quantity = "coverage", robust = ds != "binormal", ratio = ratio, nRec = num(rec$n), nRecCases = nRecCases,
      qU = num(rec$qHi), qL = num(rec$qLo), scopeIntHW = num(rec$halfWidth), scopeCover = num(rec$coverPlan), scopeHW = NA, scopeLo = NA, scopeHi = NA, scopeHWp = NA, scopeLop = NA, scopeHip = NA, grp = g2(ds))
  }
}
cells <- cells[order(vapply(cells, function(c) c$grp, 1L))]   # stable: group 1 in design order, then group 2
for (k in seq_along(cells)) { cells[[k]]$k <- k; cells[[k]]$seed <- SEED0 + k; if (is.null(cells[[k]]$robust)) cells[[k]]$robust <- FALSE }

# ---------------------------------------------------------------------------------------------------------------
# simulation of one cell
# ---------------------------------------------------------------------------------------------------------------
draw_counts <- function(cn, share, nsim) if (!is.null(cn$n)) { nP <- rbinom(nsim, cn$n, share); list(nP = nP, nN = cn$n - nP) } else list(nP = rep(cn$nP, nsim), nN = rep(cn$nN, nsim))
score_gen <- function(dist, A, pi) {   # returns list(pos = function(m), neg = function(n)) with the stated AUROC
  switch(dist,
    "binormal" = { mu <- sqrt(2) * qnorm(A); list(pos = function(m) rnorm(m, mu), neg = function(n) rnorm(n), par = mu) },
    "binormal-sd2" = { mu <- sqrt(5) * qnorm(A); list(pos = function(m) rnorm(m, mu, 2), neg = function(n) rnorm(n), par = mu) },
    "biexponential" = { r <- (1 - A) / A; list(pos = function(m) rexp(m, r), neg = function(n) rexp(n, 1), par = r) })
}
ap_gen <- function(dist, a, pi) {      # scores with the stated AUPRC at the prevalence pi
  if (dist == "logistic") { mu <- logistic_mu_for_auprc(a, pi); return(list(pos = function(m) rlogis(m, mu, 1), neg = function(n) rlogis(n), par = mu)) }
  sd1 <- if (dist == "binormal-sd2") 2 else 1; mu <- binormal_mu_for_auprc(a, pi, sd1); list(pos = function(m) rnorm(m, mu, sd1), neg = function(n) rnorm(n), par = mu) }
prop <- function(x) { p <- mean(x); c(p, sqrt(p * (1 - p) / length(x))) }

run_cell <- function(cl) {
  set.seed(cl$seed); b <- cl$base; res <- list(); t0 <- proc.time()[3]
  put <- function(quantity, analysis, x, scope = NA, primary = TRUE, extra = "") { p <- prop(x); res[[length(res) + 1]] <<- data.frame(k = cl$k, seed = cl$seed, design_id = b$id, metric = b$metric, style = b$style, sampling = b$sampling, hypothesis = cl$hyp, distribution = if (is.null(cl$dist)) "binomial table" else cl$dist,
      nPos = if (is.null(cl$cn$n)) cl$cn$nP else NA, nNeg = if (is.null(cl$cn$n)) cl$cn$nN else NA, nTotal = if (is.null(cl$cn$n)) cl$cn$nP + cl$cn$nN else cl$cn$n, analysis = analysis, quantity = quantity, scope_value = scope, simulated = p[1], mcse = p[2], n_sim = length(x), primary = primary, robustness = cl$robust, extra = extra, stringsAsFactors = FALSE) }
  if (cl$kind %in% c("tab-test", "tab-ci", "ba-test", "ba-ci")) {
    nsim <- NS$tab; ct <- draw_counts(cl$cn, b$share, nsim); x <- rbinom(nsim, ct$nP, cl$a); y <- rbinom(nsim, ct$nN, cl$b); design <- if (b$sampling == "natural") "natural" else "enriched"
    if (cl$kind == "tab-test") put(cl$quantity, if (b$metric == "mcc") "Fisher-z Wald test" else "logit Wald test", met_wald_reject(b$metric, x, y, ct$nP, ct$nN, cl$M0, b$alpha, design), cl$scope)
    if (cl$kind == "ba-test") put(cl$quantity, "Farrington-Manning score test", ba_fm_reject(x, y, ct$nP, ct$nN, cl$J0, b$alpha), cl$scope, extra = sprintf("table: sensitivity %.6f, specificity %.6f", cl$a, cl$b))
    if (cl$kind == "tab-ci") { ci <- met_interval(b$metric, x, y, ct$nP, ct$nN, 0.95, design, cl$Mt); put("coverage", if (b$metric == "mcc") "Fisher-z interval" else "logit interval", ci$cover, cl$scope)
      put("width_attainment", if (b$metric == "mcc") "Fisher-z interval" else "logit interval", !is.na(ci$hw) & ci$hw <= b$W + 1e-12, NA, extra = sprintf("median half-width %.4f; perfect tables %.4f", median(ci$hw, na.rm = TRUE), mean(ci$perfect))) }
    if (cl$kind == "ba-ci") { ci <- ba_pb_interval(x, y, ct$nP, ct$nN, 0.95, cl$Mt); ok <- is.finite(ci$hw); put("coverage", "Price-Bonett interval", ok & ci$cover, cl$scope)
      put("width_attainment", "Price-Bonett interval", ok & ci$hw <= b$W + 1e-12, NA, extra = sprintf("median half-width %.4f", median(ci$hw, na.rm = TRUE))) }
  } else if (cl$kind %in% c("auroc-test", "auroc-ci")) {
    nsim <- NS$auroc; g <- score_gen(cl$dist, cl$A, b$share); ct <- draw_counts(cl$cn, b$share, nsim); z <- qnorm(0.975); za <- qnorm(1 - b$alpha)
    M <- matrix(NA_real_, nsim, 2)
    for (i in seq_len(nsim)) if (ct$nP[i] >= 2 && ct$nN[i] >= 2) M[i, ] <- auc_delong(g$pos(ct$nP[i]), g$neg(ct$nN[i]))
    A <- M[, 1]; se <- sqrt(M[, 2]); ok <- is.finite(A); perfect <- ok & A >= 1
    if (cl$kind == "auroc-test") {
      sc <- ok & auroc_score_reject(A, cl$A0, ct$nP, ct$nN, b$alpha)   # the planned analysis: the score form with the standard error at the floor as the methods paragraph writes it
      put(cl$quantity, "score-form test, Hanley-McNeil SE at the floor", sc, cl$scope, TRUE, sprintf("perfect AUROC in %.4f of studies", mean(perfect)))
      raw <- ok & ((A - cl$A0) > za * se | perfect); Ac <- pmin(A, 1 - 1e-15); lg <- ok & (perfect | (logit(Ac) - logit(cl$A0)) * Ac * (1 - Ac) > za * se)
      put(cl$quantity, "Wald test on the AUROC scale, DeLong SE (comparison)", raw, NA, FALSE)
      put(cl$quantity, "Wald test on the logit scale, DeLong SE (comparison)", lg, NA, FALSE)
      put(cl$quantity, "score-form test, Hanley-McNeil formula with finite-count terms (comparison)", ok & (A - cl$A0) > za * sqrt(hm_var(cl$A0, ct$nP, ct$nN)), NA, FALSE)
    } else { Ac <- pmin(A, 1 - 1e-15); lt <- logit(cl$A)
      ivl <- function(sev) { h <- z * sev / (Ac * (1 - Ac)); lo <- expit(logit(Ac) - h); hi <- expit(logit(Ac) + h); cov <- ok & !perfect & abs(logit(Ac) - lt) <= h; hw <- ifelse(perfect, 0, (hi - lo) / 2); list(cov = cov, hw = hw) }
      # sixth build (#682): the earlier planned interval, the large-sample form of the Hanley-McNeil standard error at the estimate, the form with
      # the finite-count terms of the same paper and the DeLong standard error with z are comparison analyses
      ls <- ivl(sqrt(pmax(hm_var_ls(Ac, ct$nP, ct$nN), 0))); hm <- ivl(sqrt(pmax(hm_var(Ac, ct$nP, ct$nN), 0))); dl <- ivl(se)
      # sixth build (#682): the planned interval, [expit(logit A - q_U S), expit(logit A + q_L S)], S = sqrt(V_DeLong) / (A (1 - A)), with SCOPE's multipliers
      Sd <- se / (Ac * (1 - Ac)); dq_ok <- ok & !perfect & is.finite(Sd) & Sd > 0; dq_lo <- logit(Ac) - cl$qU * Sd; dq_hi <- logit(Ac) + cl$qL * Sd
      dq_cov <- dq_ok & lt >= dq_lo & lt <= dq_hi; dq_hw <- ifelse(dq_ok, (expit(dq_hi) - expit(dq_lo)) / 2, NA_real_)
      put("coverage", "DeLong logit interval, SCOPE's multipliers", dq_cov, cl$scope, TRUE, sprintf("perfect AUROC in %.4f of studies", mean(perfect)))
      put("width_attainment", "DeLong logit interval, SCOPE's multipliers", !is.na(dq_hw) & dq_hw <= b$W + 1e-12, NA, TRUE, sprintf("median half-width %.4f", median(dq_hw, na.rm = TRUE)))
      put("coverage", "logit interval, large-sample Hanley-McNeil SE (the earlier build, comparison)", ls$cov, NA, FALSE)
      put("width_attainment", "logit interval, large-sample Hanley-McNeil SE (the earlier build, comparison)", ok & ls$hw <= b$W + 1e-12, NA, FALSE, sprintf("median half-width %.4f", median(ls$hw, na.rm = TRUE)))
      put("coverage", "logit interval, Hanley-McNeil SE with finite-count terms (comparison)", hm$cov, NA, FALSE)
      put("width_attainment", "logit interval, Hanley-McNeil SE with finite-count terms (comparison)", ok & hm$hw <= b$W + 1e-12, NA, FALSE, sprintf("median half-width %.4f", median(hm$hw, na.rm = TRUE)))
      put("coverage", "logit interval, DeLong SE (comparison)", dl$cov, NA, FALSE)
      put("width_attainment", "logit interval, DeLong SE (comparison)", ok & dl$hw <= b$W + 1e-12, NA, FALSE, sprintf("median half-width %.4f", median(dl$hw, na.rm = TRUE))) }
  } else if (cl$kind == "ap-test") {
    # sixth build (#665, #673): the studentized logit test with the jackknife variance against SCOPE's critical value (planned); the same
    # statistic against z (comparison)
    nsim <- NS$ap; g <- ap_gen(cl$dist, cl$A, b$share); ct <- draw_counts(cl$cn, b$share, nsim); est <- rep(NA_real_, nsim); Tt <- rep(-Inf, nsim); nat <- !is.null(cl$cn$n)
    for (i in seq_len(nsim)) if (ct$nP[i] >= 2 && ct$nN[i] >= 1) { j <- auprc_jack(g$pos(ct$nP[i]), g$neg(ct$nN[i]), nat); est[i] <- j[1]; Tt[i] <- ap_T(j[1], j[2], cl$A0) }   # a study with fewer than two positive cases or no negative case has no test and does not pass
    put(cl$quantity, "studentized logit test, jackknife SE, SCOPE's critical value", Tt > cl$crit, cl$scope, TRUE, sprintf("critical value %.6f; mean estimate %.4f; separation %.4f; studies without a test %.5f", cl$crit, mean(est, na.rm = TRUE), g$par, mean(!is.finite(est))))
    put(cl$quantity, "the same statistic against z (comparison)", Tt > qnorm(1 - b$alpha), NA, FALSE)
  } else if (cl$kind == "ap-ci") {
    nsim <- NS$apci; B <- NS$boot; g <- ap_gen(cl$dist, cl$A, b$share); ct <- draw_counts(cl$cn, b$share, nsim); z <- qnorm(0.975); lt <- logit(cl$A)
    tab <- ap_var_table(b$share)   # the binormal variance components over the AUPRC value, at the prevalence of the plan
    est <- rep(NA_real_, nsim); VJ <- rep(NA_real_, nsim); R <- matrix(NA_real_, nsim, 4)   # cover and half-width of the two bootstrap comparison intervals
    for (i in seq_len(nsim)) { m <- ct$nP[i]; n <- ct$nN[i]; if (m < 2 || n < 1) next   # fewer than two positive cases or no negative case: no estimate
      pos <- g$pos(m); neg <- g$neg(n); jk <- auprc_jack(pos, neg, !is.null(cl$cn$n)); a <- jk[1]; est[i] <- a; VJ[i] <- jk[2]   # sixth build (#674): the jackknife variance
      if (a >= 1 - 1e-12) next                                    # a perfect ranking: no interval of any of the three kinds
      bs <- auprc_boot(pos, neg, B)
      h2 <- z * sd(bs) / (a * (1 - a)); R[i, 1] <- abs(logit(a) - lt) <= h2; R[i, 2] <- (expit(logit(a) + h2) - expit(logit(a) - h2)) / 2   # bootstrap SE of the estimate, carried to the logit scale by the delta method
      q <- quantile(bs, c(0.025, 0.975), names = FALSE, type = 7); R[i, 3] <- cl$A >= q[1] && cl$A <= q[2]; R[i, 4] <- (q[2] - q[1]) / 2 }
    iv <- ap_logit_interval(est, ct$nP, ct$nN, tab)   # the planned interval: the variance at the estimate, the plan's prevalence, the study's own negatives per positive
    ok <- is.finite(est); perf <- mean(ok & est >= 1 - 1e-12); none <- mean(!iv$defined)
    cov1 <- iv$defined & abs(logit(pmin(est, 1 - 1e-15)) - lt) <= iv$h; cov1[is.na(cov1)] <- FALSE
    att1 <- iv$defined & iv$hw <= b$W + 1e-12; att1[is.na(att1)] <- FALSE
    # sixth build (#674): the planned interval is the jackknife interval with SCOPE's multipliers; the binormal-variance interval of the earlier build is a comparison
    jv <- ap_jack_interval(est, VJ, cl$qU, cl$qL); covJ <- jv$defined & jv$lo <= cl$A & cl$A <= jv$hi; covJ[is.na(covJ)] <- FALSE
    attJ <- jv$defined & jv$hw <= b$W + 1e-12; attJ[is.na(attJ)] <- FALSE
    put("coverage", "jackknife logit interval, SCOPE's multipliers", covJ, cl$scope, TRUE, sprintf("no interval in %.4f of studies (perfect ranking %.4f); separation %.4f; q_U %.6f, q_L %.6f; coverage SCOPE states under the planning model %.4f", mean(!jv$defined), perf, g$par, cl$qU, cl$qL, cl$scopeCover))
    put("width_attainment", "jackknife logit interval, SCOPE's multipliers", attJ, NA, TRUE, sprintf("median half-width %.4f among studies with an interval", median(jv$hw, na.rm = TRUE)))
    put("coverage", "logit interval, binormal variance at the estimate (comparison)", cov1, NA, FALSE, sprintf("no interval in %.4f of studies (perfect ranking %.4f)", none, perf))
    put("width_attainment", "logit interval, binormal variance at the estimate (comparison)", att1, NA, FALSE, sprintf("median half-width %.4f among studies with an interval", median(iv$hw, na.rm = TRUE)))
    nm <- c("logit interval, bootstrap SE (comparison)", "percentile bootstrap interval (comparison)")
    for (j in 1:2) { cv <- R[, 2 * j - 1] == 1; cv[is.na(cv)] <- FALSE; at <- R[, 2 * j] <= b$W + 1e-12; at[is.na(at)] <- FALSE
      put("coverage", nm[j], cv, NA, FALSE, sprintf("no interval in %.4f of studies (perfect ranking)", perf))
      put("width_attainment", nm[j], at, NA, FALSE, sprintf("median half-width %.4f among studies with an interval", median(R[, 2 * j], na.rm = TRUE))) }
    # the planning check SCOPE describes: half the width of the central 95% range of the estimates, at the planned counts and at SCOPE's formula count.
    # Fixed class counts for an enriched design; under natural sampling each study draws its positive count from Binomial(cases, share), and a study with
    # fewer than two positive cases or no negative case has no estimate and is left out of the range (as in SCOPE's own simulation).
    rngF <- function(m, n) { e <- vapply(seq_len(NS$range), function(i) auprc_interp(g$pos(m), g$neg(n)), 1); q <- quantile(e, c(0.025, 0.975), names = FALSE); c(q, (q[2] - q[1]) / 2, 0) }
    rngN <- function(N) { k <- rbinom(NS$range, N, b$share); e <- vapply(seq_len(NS$range), function(i) if (k[i] >= 2 && N - k[i] >= 1) auprc_interp(g$pos(k[i]), g$neg(N - k[i])) else NA_real_, 1); q <- quantile(e, c(0.025, 0.975), names = FALSE, na.rm = TRUE); c(q, (q[2] - q[1]) / 2, mean(is.na(e))) }
    rg <- function(counts, classes, nPos, nNeg, r, withScope) data.frame(design_id = b$id, distribution = cl$dist, counts = counts, class_counts = classes, nPos = nPos, nNeg = nNeg, lower = r[1], upper = r[2], half_width = r[3], studies_without_estimate = r[4],
      scope_lower = if (withScope) cl$scopeLo else NA, scope_upper = if (withScope) cl$scopeHi else NA, scope_half_width = if (withScope) cl$scopeHW else NA,
      scope_lower_percentile = if (withScope) cl$scopeLop else NA, scope_upper_percentile = if (withScope) cl$scopeHip else NA, scope_half_width_percentile = if (withScope) cl$scopeHWp else NA, W = b$W, n_sim = NS$range, stringsAsFactors = FALSE)
    if (is.null(cl$cn$n)) attr(res, "range") <- rbind(rg("planned evaluable counts", "fixed", cl$cn$nP, cl$cn$nN, rngF(cl$cn$nP, cl$cn$nN), FALSE), rg("SCOPE's formula count", "fixed", cl$nRec, round(cl$ratio * cl$nRec), rngF(cl$nRec, round(cl$ratio * cl$nRec)), TRUE))
    else attr(res, "range") <- rbind(rg("planned evaluable total", "binomial", cl$cn$n * b$share, cl$cn$n * (1 - b$share), rngN(cl$cn$n), FALSE), rg("SCOPE's formula count", "binomial", cl$nRecCases * b$share, cl$nRecCases * (1 - b$share), rngN(cl$nRecCases), TRUE))
  }
  out <- do.call(rbind, res); out$seconds <- round(proc.time()[3] - t0, 1); attr(out, "range") <- attr(res, "range"); out
}

ord <- order(vapply(cells, function(c) c$kind %in% c("auroc-test", "auroc-ci"), logical(1)), decreasing = TRUE)   # the slow cells first
# ONLY_CELLS=k1,k2,...: simulate these cells only and keep the stored rows of the other cells (results/raw-cells.csv), after checking that
# each kept cell was simulated at the counts and with the stated value that the build read gives for it
sel <- if (nzchar(Sys.getenv("ONLY_CELLS"))) as.integer(strsplit(Sys.getenv("ONLY_CELLS"), ",")[[1]]) else seq_along(cells)
R <- mclapply(cells[ord[ord %in% sel]], function(cl) { r <- tryCatch(run_cell(cl), error = function(e) structure(list(), err = paste(cl$base$id, cl$hyp, conditionMessage(e)))); cat(sprintf("[%s] cell %d %s %s %s done\n", format(Sys.time(), "%H:%M:%S"), cl$k, cl$base$id, cl$hyp, if (is.null(cl$dist)) "" else cl$dist)); r }, mc.cores = CORES, mc.preschedule = FALSE, mc.set.seed = FALSE)
errs <- unlist(lapply(R, function(x) attr(x, "err"))); if (length(errs)) { print(errs); stop("a cell failed") }
raw <- do.call(rbind, R); ranges <- do.call(rbind, lapply(R, function(x) attr(x, "range")))
if (length(sel) < length(cells)) {
  prev <- read.csv(file.path(OUT, "raw-cells.csv"), stringsAsFactors = FALSE); prev <- prev[!(prev$k %in% sel), names(raw)]; prev$extra[is.na(prev$extra)] <- ""
  for (i in which(prev$primary & prev$quantity %in% c("power", "type1", "coverage"))) { cl <- cells[[prev$k[i]]]
    stopifnot(prev$design_id[i] == cl$base$id, prev$hypothesis[i] == cl$hyp, isTRUE(all.equal(prev$scope_value[i], cl$scope, tolerance = 1e-12)),
      if (is.null(cl$cn$n)) prev$nPos[i] == cl$cn$nP && prev$nNeg[i] == cl$cn$nN else prev$nTotal[i] == cl$cn$n) }
  raw <- rbind(prev, raw)
  pr <- read.csv(file.path(OUT, "auprc-cap-range.csv"), stringsAsFactors = FALSE); pr <- pr[!(paste(pr$design_id, pr$distribution) %in% paste(ranges$design_id, ranges$distribution)), ]
  if (nrow(pr)) { for (nm in setdiff(names(ranges), names(pr))) pr[[nm]] <- if (nm == "class_counts") "fixed" else if (nm == "studies_without_estimate") 0 else NA; ranges <- rbind(pr[, names(ranges)], ranges) }
}
raw <- raw[order(raw$k), ]; rownames(raw) <- NULL

# ---------------------------------------------------------------------------------------------------------------
# prespecified acceptance criterion (protocol.md, section P)
# ---------------------------------------------------------------------------------------------------------------
tgt <- vapply(raw$k, function(k) cells[[k]]$base$target, 1); alp <- vapply(raw$k, function(k) cells[[k]]$base$alpha, 1)
judged_q <- raw$primary & raw$quantity %in% c("power", "type1", "coverage")
thr <- rep(NA, nrow(raw)); pa <- rep(NA, nrow(raw)); pb <- rep(NA, nrow(raw))
ip <- judged_q & raw$quantity == "power"
pa[ip] <- raw$simulated[ip] >= tgt[ip] - 3 * raw$mcse[ip] - 0.010                           # (a) the target is reached
pb[ip] <- abs(raw$simulated[ip] - raw$scope_value[ip]) <= 3 * raw$mcse[ip] + 0.010           # (b) the stated power is accurate
thr[ip] <- pa[ip] & pb[ip]
it <- judged_q & raw$quantity == "type1";    thr[it] <- raw$simulated[it] <= alp[it] + 3 * raw$mcse[it] + 0.003
ic <- judged_q & raw$quantity == "coverage"; thr[ic] <- raw$simulated[ic] >= 0.95 - 3 * raw$mcse[ic] - 0.010
raw$role <- ifelse(!raw$primary, "comparison analysis", ifelse(raw$robustness, "robustness cell", "main cell"))
raw$power_target_reached <- pa; raw$power_stated_accurate <- pb
raw$criterion_met <- ifelse(raw$role == "main cell", thr, NA)             # the criterion applies to the main cells
raw$within_thresholds <- ifelse(raw$role == "robustness cell", thr, NA)   # the same thresholds, evaluated for the robustness cells (reported, not a criterion)
write.csv(raw, file.path(OUT, "raw-cells.csv"), row.names = FALSE)
if (!is.null(ranges)) write.csv(ranges, file.path(OUT, "auprc-cap-range.csv"), row.names = FALSE)

# summary.csv in the common format of the validation studies
dsc <- function(r) { cnt <- if (!is.na(r$nPos)) sprintf("%d + %d evaluable cases", r$nPos, r$nNeg) else sprintf("%d evaluable cases, positive share 0.2 (class counts random)", r$nTotal)
  sprintf("%s, %s sampling, %s; %s; %s; %s%s", if (r$style == "fda") "FDA-style test" else "CAP-style interval", r$sampling, cells[[r$k]]$base$note0, cnt, r$analysis, r$hypothesis, if (r$distribution %in% c("binomial table", "binormal")) "" else paste0("; scores: ", r$distribution)) }
note <- function(r) paste(c(if (r$role == "robustness cell") sprintf("robustness cell (no criterion)%s", if (is.na(r$within_thresholds)) "" else if (r$within_thresholds) "; within the thresholds of the criterion" else "; outside the thresholds of the criterion"),
  if (r$role == "comparison analysis") "comparison analysis (not the planned analysis; no criterion)", if (r$quantity == "width_attainment") "share of studies whose half-width is at most W; SCOPE states no value",
  if (r$quantity == "power" && r$role == "main cell" && !is.na(r$criterion_met) && !r$criterion_met) sprintf("power criterion: target reached %s; stated power accurate %s", r$power_target_reached, r$power_stated_accurate), if (nzchar(r$extra)) r$extra), collapse = "; ")
summ <- data.frame(study = "d", family = unname(FAM[raw$metric]), design_id = raw$design_id, description = vapply(seq_len(nrow(raw)), function(i) dsc(raw[i, ]), ""), quantity = raw$quantity,
  scope_value = ifelse(is.na(raw$scope_value), "", formatC(raw$scope_value, digits = 4, format = "f")), simulated = formatC(raw$simulated, digits = 4, format = "f"), mcse = formatC(raw$mcse, digits = 4, format = "f"), n_sim = raw$n_sim,
  criterion_met = ifelse(is.na(raw$criterion_met), "", ifelse(raw$criterion_met, "TRUE", "FALSE")), note = vapply(seq_len(nrow(raw)), function(i) note(raw[i, ]), ""), stringsAsFactors = FALSE)
write.csv(summ, file.path(OUT, "summary.csv"), row.names = FALSE)

# ---------------------------------------------------------------------------------------------------------------
# enumeration 1: every table of the enriched BA, MCC and F1 cells (no Monte Carlo error), against the value SCOPE states
# ---------------------------------------------------------------------------------------------------------------
ex <- list()
for (cl in cells) { b <- cl$base; if (!(cl$kind %in% c("tab-test", "tab-ci", "ba-test", "ba-ci")) || !is.null(cl$cn$n)) next
  nP <- cl$cn$nP; nN <- cl$cn$nN; g <- expand.grid(x = 0:nP, y = 0:nN); w <- dbinom(g$x, nP, cl$a) * dbinom(g$y, nN, cl$b)
  val <- switch(cl$kind, "tab-test" = sum(w[met_wald_reject(b$metric, g$x, g$y, nP, nN, cl$M0, b$alpha, "enriched")]), "ba-test" = sum(w[ba_fm_reject(g$x, g$y, nP, nN, cl$J0, b$alpha)]),
    "tab-ci" = sum(w[met_interval(b$metric, g$x, g$y, nP, nN, 0.95, "enriched", cl$Mt)$cover]), "ba-ci" = sum(w[ba_pb_interval(g$x, g$y, nP, nN, 0.95, cl$Mt)$cover]))
  printed <- !cl$robust && !(cl$kind == "ba-ci") && !(cl$kind == "ba-test" && cl$hyp == "null (restricted-MLE table)")   # SCOPE prints an exact value for this cell
  ex[[length(ex) + 1]] <- data.frame(design_id = b$id, hypothesis = cl$hyp, nPos = nP, nNeg = nN, quantity = cl$quantity, exact_in_R = val, scope_value = cl$scope, difference = val - cl$scope, scope_prints_exact_value = printed,
    tolerance = if (printed) 1e-6 else NA, criterion_met = if (printed) abs(val - cl$scope) <= 1e-6 else NA, robustness = cl$robust) }
if (length(ex)) write.csv(do.call(rbind, ex), file.path(OUT, "exact-enumeration.csv"), row.names = FALSE)

# ---------------------------------------------------------------------------------------------------------------
# enumeration 2: the FDA-style balanced-accuracy designs, quantity by quantity as SCOPE prints them
# ---------------------------------------------------------------------------------------------------------------
be <- list(); addb <- function(id, item, counts, r, scope, tol, met, note = "") be[[length(be) + 1]] <<- data.frame(design_id = id, item = item, counts = counts, exact_in_R = r, scope_value = scope, difference = r - scope, tolerance = tol, criterion_met = met, note = note, stringsAsFactors = FALSE)
for (d in SV$designs) if (d$metric == "ba" && d$style == "fda") { s <- d$scope; tv <- s$baDesign$test; e <- tv$exact; alpha <- num(s$alpha); J0 <- num(tv$J0); Se <- num(tv$Se); Sp <- num(tv$Sp); target <- num(tv$power)
  if (d$sampling != "natural") { a <- num(e$spec$a); bq <- num(e$spec$b); m <- num(e$m); n1 <- num(e$n1); n2 <- num(e$n2); stopifnot(n1 == a * m, n2 == bq * m)
    pw <- function(mm) ba_exact_prob(ba_rej_matrix(a * mm, bq * mm, J0, alpha), Se, Sp)
    R0 <- ba_rej_matrix(n1, n2, J0, alpha); cnt <- sprintf("%d + %d", n1, n2)
    p0 <- ba_exact_prob(R0, Se, Sp); addb(d$id, "power at the planned allocation", cnt, p0, num(e$power), 1e-6, abs(p0 - num(e$power)) <= 1e-6)
    p1 <- pw(m - 1); addb(d$id, "power at the previous allocation", sprintf("%d + %d", a * (m - 1), bq * (m - 1)), p1, num(e$powerPrev), 1e-6, abs(p1 - num(e$powerPrev)) <= 1e-6)
    nx <- vapply(seq_len(if (SMOKE) 2 else 10), function(j) pw(m + j), 1); if (!SMOKE) addb(d$id, "lowest power among the next ten allocations", sprintf("%d + %d to %d + %d", a * (m + 1), bq * (m + 1), a * (m + 10), bq * (m + 10)), min(nx), num(e$powerMinNext), 1e-6, abs(min(nx) - num(e$powerMinNext)) <= 1e-6)
    ms <- ba_max_size(R0, J0, if (SMOKE) 101 else 2001)
    addb(d$id, "largest rejection probability on the null boundary", cnt, ms$size, num(e$size), 5e-4, abs(ms$size - num(e$size)) <= 5e-4 && ms$size <= alpha + 0.003, sprintf("attained at a false-positive rate of %.5f (SCOPE: %.5f); alpha %.4f", ms$at, num(e$sizeAt), alpha))
    addb(d$id, "rejection probability at the restricted-MLE null table", cnt, ba_exact_prob(R0, num(tv$Se0), num(tv$Sp0)), NA, NA, NA, "SCOPE prints no value for this table")
    if (isTRUE(e$complete) && !SMOKE) { sm <- vapply(seq_len(m - 1), pw, 1)
      addb(d$id, "largest power among all smaller allocations (every one evaluated)", sprintf("%d + %d to %d + %d", a, bq, a * (m - 1), bq * (m - 1)), max(sm), target, NA, max(sm) < target - 1e-12, sprintf("%d allocations; the largest power is at %d + %d; SCOPE states that every smaller allocation falls short of the target %.3f", m - 1, a * which.max(sm), bq * which.max(sm), target)) }
  } else { n <- num(e$n); sh <- num(tv$s); G <- ba_nat_regions(n, sh, J0, alpha); G1 <- ba_nat_regions(n - 1, sh, J0, alpha)
    p0 <- ba_nat_prob_many(G, Se, Sp); addb(d$id, "power at the planned total (summed over the random class counts)", sprintf("%d in total", n), p0, num(e$power), 1e-6, abs(p0 - num(e$power)) <= 1e-6)
    p1 <- ba_nat_prob_many(G1, Se, Sp); addb(d$id, "power at one case fewer", sprintf("%d in total", n - 1), p1, num(e$powerPrev), 1e-6, abs(p1 - num(e$powerPrev)) <= 1e-6)
    # the largest rejection probability on the null boundary: SCOPE prints it summed over the random reference-positive count like the power (e$size, at the
    # false-positive rate e$sizeAt) and, under its own label, at the expected class counts (e$sizeExpected, at e$sizeExpectedAt)
    stopifnot(identical(e$sizeRule, "count-sum"), is.finite(num(e$sizeExpected)))
    f <- seq(0, 1 - J0, length.out = (if (SMOKE) 41 else 401) + 2); f <- f[-c(1, length(f))]; v <- ba_nat_prob_many(G, f + J0, 1 - f); i <- which.max(v)
    o <- optimize(function(ff) ba_nat_prob_many(G, ff + J0, 1 - ff), c(f[max(1, i - 1)], f[min(length(f), i + 1)]), maximum = TRUE, tol = 1e-8); mx <- if (o$objective >= v[i]) c(o$objective, o$maximum) else c(v[i], f[i])
    addb(d$id, "largest rejection probability on the null boundary, summed over the random class counts", sprintf("%d in total", n), mx[1], num(e$size), 5e-4, abs(mx[1] - num(e$size)) <= 5e-4 && mx[1] <= alpha + 0.003, sprintf("attained at a false-positive rate of %.5f (SCOPE: %.5f); alpha %.4f", mx[2], num(e$sizeAt), alpha))
    addb(d$id, "rejection probability, summed over the random class counts, at the boundary point SCOPE reports", sprintf("%d in total", n), ba_nat_prob_many(G, num(e$sizeAt) + J0, 1 - num(e$sizeAt)), num(e$size), 1e-6, abs(ba_nat_prob_many(G, num(e$sizeAt) + J0, 1 - num(e$sizeAt)) - num(e$size)) <= 1e-6, "the table of the largest-rejection null cell of the simulation")
    c1 <- num(e$sizeCounts[[1]]); c2 <- num(e$sizeCounts[[2]]); ms <- ba_max_size(ba_rej_matrix(c1, c2, J0, alpha), J0, if (SMOKE) 101 else 2001)
    addb(d$id, "largest rejection probability on the null boundary at the expected class counts", sprintf("%d + %d", c1, c2), ms$size, num(e$sizeExpected), 5e-4, abs(ms$size - num(e$sizeExpected)) <= 5e-4, sprintf("attained at a false-positive rate of %.5f (SCOPE: %.5f); one pair of class counts, printed by SCOPE under its own label; alpha %.4f", ms$at, num(e$sizeExpectedAt), alpha))
    addb(d$id, "rejection probability at the restricted-MLE null table (random class counts)", sprintf("%d in total", n), ba_nat_prob_many(G, num(tv$Se0), num(tv$Sp0)), NA, NA, NA, "SCOPE prints no value for this table")
  } }
if (length(be)) write.csv(do.call(rbind, be), file.path(OUT, "ba-enumeration.csv"), row.names = FALSE)

# ---------------------------------------------------------------------------------------------------------------
# computed: the half-width of the planned interval at the anticipated value and the planned counts (expected class counts under
# natural sampling), which the plan states is at most W
# ---------------------------------------------------------------------------------------------------------------
hw <- list(); z975 <- qnorm(0.975)
# sixth build (#674): the half-width of the planned AUPRC interval at the anticipated value, with SCOPE's multipliers and the standard deviation
# of logit A-hat over 20,000 simulated studies with normal scores of equal variances at the planned counts (seed of the cell + 500,000)
ap_hw_planned <- function(cl, b) { set.seed(cl$seed + 500000L); g <- ap_gen("binormal", cl$A, b$share); ct <- draw_counts(cl$cn, b$share, 20000L)
  l <- vapply(seq_len(20000L), function(i) if (ct$nP[i] >= 2 && ct$nN[i] >= 1) { a <- auprc_interp(g$pos(ct$nP[i]), g$neg(ct$nN[i])); if (a < 1) logit(a) else NA_real_ } else NA_real_, 1)
  s <- sd(l, na.rm = TRUE); (expit(logit(cl$A) + cl$qL * s) - expit(logit(cl$A) - cl$qU * s)) / 2 }
auroc_hw <- function(v, A) { hh <- z975 * sqrt(v) / (A * (1 - A)); (expit(logit(A) + hh) - expit(logit(A) - hh)) / 2 }
# sixth build (#682): the half-width of the planned AUROC interval at the anticipated value, with SCOPE's multipliers and the standard deviation
# of logit A over 20,000 simulated studies with normal scores of equal variances at the planned counts (the seed of the cell + 500,000)
auroc_hw_planned <- function(cl, b) { set.seed(cl$seed + 500000L); g <- score_gen("binormal", cl$A, b$share); ct <- draw_counts(cl$cn, b$share, 20000L)
  l <- vapply(seq_len(20000L), function(i) if (ct$nP[i] >= 2 && ct$nN[i] >= 2) { a <- auc_delong(g$pos(ct$nP[i]), g$neg(ct$nN[i]))[1]; if (a < 1) logit(a) else NA_real_ } else NA_real_, 1)
  s <- sd(l, na.rm = TRUE); (expit(logit(cl$A) + cl$qL * s) - expit(logit(cl$A) - cl$qU * s)) / 2 }
for (cl in cells) { b <- cl$base; if (b$style == "fda" || cl$robust) next
  nP <- if (is.null(cl$cn$n)) cl$cn$nP else cl$cn$n * b$share; nN <- if (is.null(cl$cn$n)) cl$cn$nN else cl$cn$n * (1 - b$share); design <- if (b$sampling == "natural") "natural" else "enriched"
  h <- switch(cl$kind, "ba-ci" = ba_pb_interval(nP * cl$a, nN * cl$b, nP, nN, 0.95, cl$Mt)$hw, "tab-ci" = met_interval(b$metric, nP * cl$a, nN * cl$b, nP, nN, 0.95, design, cl$Mt)$hw,
    "auroc-ci" = auroc_hw_planned(cl, b), "ap-ci" = ap_hw_planned(cl, b))
  # AUROC: the planned (large-sample) form of the Hanley-McNeil standard error, and beside it the form with the finite-count terms; SCOPE's methods
  # paragraph prints both half-widths to four decimals, which are compared with the R values (difference at most 0.00005, the rounding)
  hx <- NA_real_   # sixth build (#682): the Hanley-McNeil forms are no longer the planned interval
  pg <- if (cl$kind %in% c("auroc-ci", "ap-ci")) c(cl$scopeIntHW, NA_real_) else c(NA_real_, NA_real_)   # #674: the half-width SCOPE prints (its sigma is an upper bound)
  hw[[length(hw) + 1]] <- data.frame(design_id = b$id, interval = switch(cl$kind, "ba-ci" = "Price-Bonett interval", "tab-ci" = if (b$metric == "mcc") "Fisher-z interval" else "logit interval", "auroc-ci" = "DeLong logit interval, SCOPE's multipliers", "ap-ci" = "jackknife logit interval, SCOPE's multipliers"),
    nPos = nP, nNeg = nN, anticipated_value = if (!is.null(cl$Mt)) cl$Mt else cl$A, half_width_at_anticipated = h, W = b$W, tolerance = 0.0005, criterion_met = h <= b$W + 0.0005,
    half_width_exact_form = hx, scope_printed_half_width = pg[1], scope_printed_half_width_exact_form = pg[2],
    printed_values_agree = NA, stringsAsFactors = FALSE) }
if (length(hw)) write.csv(do.call(rbind, hw), file.path(OUT, "halfwidth-at-anticipated.csv"), row.names = FALSE)

if (!SMOKE) writeLines(c(capture.output(sessionInfo()), "", paste("finished:", format(Sys.time(), "%Y-%m-%d %H:%M:%S %Z")), "", "Packages used for code verification and the pROC cross-check:",
  paste0(" ", paste(vapply(c("gsDesign", "pROC", "PRROC", "statpsych", "jsonlite"), function(p) paste(p, as.character(packageVersion(p))), ""), collapse = "; "))), "R-session.txt")
cat(sprintf("cells %d, rows %d; judged rows %d, criterion met in %d; output in %s\n", length(cells), nrow(raw), sum(!is.na(raw$criterion_met)), sum(raw$criterion_met, na.rm = TRUE), OUT))
print(raw[!is.na(raw$criterion_met) & !raw$criterion_met, c("design_id", "hypothesis", "analysis", "quantity", "scope_value", "simulated", "mcse")])
print(raw[!is.na(raw$within_thresholds) & !raw$within_thresholds, c("design_id", "hypothesis", "distribution", "analysis", "quantity", "scope_value", "simulated", "mcse")])
