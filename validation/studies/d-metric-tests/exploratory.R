# Validation study (d): an exploratory analysis, added after results of the simulation were seen (summary.md, "Protocol adherence").
# It explains a result of the main run and carries no criterion.   Run from this folder:  Rscript exploratory.R
#   E2  AUROC (designs AUROC-F1 and, at its expected class counts, AUROC-F3): the variance of the empirical AUROC in simulated studies
#       against the large-sample Hanley-McNeil variance of the planning equation, at the floor and at the anticipated value.
suppressPackageStartupMessages(library(jsonlite)); source("lib_metrics.R")
SV <- fromJSON("results/scope-values.json", simplifyVector = FALSE); byid <- function(id) Filter(function(d) d$id == id, SV$designs)[[1]]$scope
out <- list(); add <- function(...) out[[length(out) + 1]] <<- data.frame(..., stringsAsFactors = FALSE)
prop <- function(x) c(mean(x), sqrt(mean(x) * (1 - mean(x)) / length(x)))

# E2
s <- byid("AUROC-F1"); tv <- s$metricRowModel$twoVar[[1]]; m <- ceiling(as.numeric(s$perRowEval[[1]]) - 1e-9); n <- ceiling(as.numeric(s$perRowEval[[2]]) - 1e-9); nsim <- 50000L; k <- 110L
auc <- function(pos, neg) (sum(rank(c(pos, neg))[seq_along(pos)]) - length(pos) * (length(pos) + 1) / 2) / (length(pos) * length(neg))
gen <- function(dist, A) switch(dist, "binormal" = { mu <- sqrt(2) * qnorm(A); function() auc(rnorm(m, mu), rnorm(n)) }, "binormal-sd2" = { mu <- sqrt(5) * qnorm(A); function() auc(rnorm(m, mu, 2), rnorm(n)) }, "biexponential" = { r <- (1 - A) / A; function() auc(rexp(m, r), rexp(n, 1)) })
for (dist in c("binormal", "binormal-sd2", "biexponential")) for (A in c(as.numeric(tv$A0), as.numeric(tv$A1))) { k <- k + 1L; set.seed(20261122 + k); g <- gen(dist, A); a <- vapply(seq_len(nsim), function(i) g(), 1); v <- var(a); hv <- hm_var_ls(A, m, n)
  add(analysis = "E2", design_id = "AUROC-F1", setting = sprintf("%d + %d; %s scores; true AUROC %.2f", m, n, dist, A), quantity = "large-sample Hanley-McNeil variance divided by the simulated variance of the estimate",
      value = hv / v, mcse = (hv / v) * sqrt(2 / (nsim - 1)) * sqrt(1 + (mean((a - mean(a))^4) / v^2 - 3) / 2), n_sim = nsim, scope_value = NA, note = sprintf("Hanley-McNeil variance %.6f; simulated variance %.6f; mean estimate %.4f", hv, v, mean(a))) }
s3 <- byid("AUROC-F3"); m <- round(as.numeric(s3$perRowEval[[1]])); n <- round(as.numeric(s3$perRowEval[[2]]))   # the expected class counts of the natural design
for (A in c(as.numeric(tv$A0), as.numeric(tv$A1))) { k <- k + 1L; set.seed(20261122 + k); g <- gen("binormal", A); a <- vapply(seq_len(nsim), function(i) g(), 1); v <- var(a); hv <- hm_var_ls(A, m, n)
  add(analysis = "E2", design_id = "AUROC-F3", setting = sprintf("%d + %d (expected class counts); binormal scores; true AUROC %.2f", m, n, A), quantity = "large-sample Hanley-McNeil variance divided by the simulated variance of the estimate",
      value = hv / v, mcse = (hv / v) * sqrt(2 / (nsim - 1)) * sqrt(1 + (mean((a - mean(a))^4) / v^2 - 3) / 2), n_sim = nsim, scope_value = NA, note = sprintf("Hanley-McNeil variance %.6f; simulated variance %.6f; mean estimate %.4f", hv, v, mean(a))) }
res <- do.call(rbind, out); write.csv(res, "results/exploratory.csv", row.names = FALSE); print(res[, c("analysis", "setting", "quantity", "value", "mcse", "scope_value")], digits = 4)
