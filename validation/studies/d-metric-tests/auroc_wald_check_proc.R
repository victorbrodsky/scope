# Validation study (d): the two Wald comparison analyses of the AUROC test, recomputed with pROC alone (no code from lib_metrics.R).
# 44 + 44 equal-variance binormal scores with AUROC 0.87 (the floor of the default FDA design): how often does a one-sided Wald test with
# the DeLong standard error reject at alpha = 0.025, on the AUROC scale and on the logit scale? On the AUROC scale this is the same
# decision as "the lower limit of pROC's two-sided 95% DeLong interval exceeds the floor". These are comparison analyses: SCOPE plans the
# score form of the test, not a Wald test (protocol.md, section M).   Run: Rscript auroc_wald_check_proc.R
suppressPackageStartupMessages(library(pROC)); set.seed(20261123); nsim <- 10000; A0 <- 0.87; mu <- sqrt(2) * qnorm(A0); m <- 44; n <- 44
rej <- logical(nsim); rejci <- logical(nsim); rejlogit <- logical(nsim)
for (i in seq_len(nsim)) { r <- roc(response = c(rep(1, m), rep(0, n)), predictor = c(rnorm(m, mu), rnorm(n)), levels = c(0, 1), direction = "<", quiet = TRUE)
  a <- as.numeric(auc(r)); se <- sqrt(as.numeric(var(r, method = "delong")))
  rej[i] <- (a - A0) / se > qnorm(0.975); rejci[i] <- as.numeric(ci.auc(r, conf.level = 0.95, method = "delong"))[1] > A0
  rejlogit[i] <- a >= 1 || (qlogis(a) - qlogis(A0)) * a * (1 - a) / se > qnorm(0.975) }
p <- function(x) c(rate = mean(x), mcse = sqrt(mean(x) * (1 - mean(x)) / length(x)))
out <- data.frame(analysis = c("Wald test on the AUROC scale, DeLong SE (pROC::var)", "lower limit of pROC::ci.auc (95%, DeLong) above the floor", "Wald test on the logit scale, DeLong SE"), rbind(p(rej), p(rejci), p(rejlogit)), n_sim = nsim, nominal_alpha = 0.025)
write.csv(out, "results/auroc-wald-check-proc.csv", row.names = FALSE); print(out)
