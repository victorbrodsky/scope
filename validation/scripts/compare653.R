# #653: the comparisons of protocol.md, from SCOPE's values (results/scope653.json, scripts/browser653.js, readable build; the compressed
# build is asserted identical there) and the reference programs (iMRMC 4.0.3 through scripts/imrmc653.R; pROC 1.19.1 here; the printed
# documentation values of reference-inputs/documented-examples-printed.csv). Writes results/*.csv and prints the tallies.
# Run from the repository root:  Rscript validation/scripts/compare653.R   (#715: the package's own folder)
suppressMessages({ library(jsonlite); library(pROC); library(mvtnorm) })
D <- 'validation'
S <- fromJSON(file.path(D, 'results/scope653.json'), simplifyVector = FALSE)[['pathology-ai-sample-size-calculator.html']]
MF <- 'validation/freeze/manifest-v93.370.tsv'
if (file.exists(MF)) {   # the development repository: the run is the frozen build
  M <- read.delim(MF, header = FALSE, comment.char = '#', colClasses = 'character')
  stopifnot(identical(S$version, '93.370'), identical(S$sha256, M$V1[M$V3 == 'pathology-ai-sample-size-calculator.html']))
} else stopifnot(identical(S$version, '93.370'))   # a public copy: its readable calculator is the stripped copy, which the export checks (#715)
num <- function(x) if (is.null(x)) NA_real_ else if (is.character(x)) as.numeric(x) else x
# ======================= Section 1: iMRMC =======================
im <- read.csv(file.path(D, 'results/imrmc-designs.csv'))
sc <- do.call(rbind, lapply(S$imrmc, function(x) data.frame(J = x$J, N = x$N, lambda = num(x$hillis$lambda), ddf = num(x$hillis$ddf), Var = num(x$hillis$Var),
  power_hillis = num(x$hillis$power), power_exact = num(x$exact$power), exact_method = if (is.null(x$exact$powerMethod)) NA else x$exact$powerMethod)))
im$N <- im$N0 + im$N1; m <- merge(sc, im, by.x = c('J', 'N'), by.y = c('NR', 'N')); m <- m[order(m$J, m$N), ]; stopifnot(nrow(m) == 24)
# 1.2 agreement: lambda and ddf
m$rel_lambda <- (m$lambda - m$lambdaHillis) / m$lambdaHillis; m$rel_ddf <- (m$ddf - m$DF_Hillis) / m$DF_Hillis
m$agree <- abs(m$rel_lambda) <= 1e-9 & abs(m$rel_ddf) <= 1e-9
# 1.3 contrast: power; iMRMC's rule (StatTest.PowerFtest) applied to SCOPE's lambda and ddf
imrmcRule <- function(lambda, ddf, a = 0.05) { if (ddf < 2) ddf <- 2
  if (ddf >= 50) return(1 - pnorm(qnorm(1 - a / 2) - sqrt(lambda)))
  k <- floor(ddf); crit <- qf(1 - a, 1, k); 1 - pf(crit, 1, k - 1, ncp = lambda) }
m$rule_from_scope <- mapply(imrmcRule, m$lambda, m$ddf); m$rule_minus_imrmc <- m$rule_from_scope - m$powerHillis
m$scope_hillis_minus_imrmc <- m$power_hillis - m$powerHillis; m$scope_exact_minus_imrmc <- m$power_exact - m$powerHillis
m$imrmc_branch <- ifelse(m$DF_Hillis >= 50, 'normal (ddf >= 50)', sprintf('F(1, %d) critical value, F\'(1, %d) power', floor(m$DF_Hillis), floor(m$DF_Hillis) - 1))
# 1.4 contrast: iMRMC's U-statistic (BDG) sizing
m$rel_var_BDG_vs_OR <- (m$totalVar - m$Var) / m$Var; m$rel_lambda_BDG_vs_OR <- (m$lambdaBDG - m$lambda) / m$lambda
out12 <- m[, c('J', 'N', 'N0', 'N1', 'lambda', 'lambdaHillis', 'rel_lambda', 'ddf', 'DF_Hillis', 'rel_ddf', 'agree', 'power_hillis', 'powerHillis', 'scope_hillis_minus_imrmc', 'imrmc_branch',
  'rule_from_scope', 'rule_minus_imrmc', 'power_exact', 'exact_method', 'scope_exact_minus_imrmc', 'Var', 'totalVar', 'rel_var_BDG_vs_OR', 'lambdaBDG', 'rel_lambda_BDG_vs_OR', 'DF_BDG', 'powerBDG', 'powerNormal')]
names(out12) <- c('readers', 'cases', 'normal', 'diseased', 'lambda_scope', 'lambda_imrmc', 'lambda_rel_diff', 'ddf_scope', 'ddf_imrmc', 'ddf_rel_diff', 'agree_within_1e-9',
  'power_scope_hillis', 'power_imrmc_hillis', 'power_diff_scope_minus_imrmc', 'imrmc_power_rule', 'imrmc_rule_applied_to_scope_lambda_ddf', 'rule_minus_imrmc',
  'power_scope_default_exact', 'scope_default_method', 'power_diff_scope_default_minus_imrmc', 'var_scope_OR', 'var_imrmc_BDG', 'var_rel_diff_BDG_vs_OR', 'lambda_imrmc_BDG', 'lambda_rel_diff_BDG_vs_OR', 'ddf_imrmc_BDG', 'power_imrmc_BDG', 'power_imrmc_normal')
write.csv(out12, file.path(D, 'results/imrmc-comparison.csv'), row.names = FALSE)
# 1.5 contrast: case counts
cs <- read.csv(file.path(D, 'results/imrmc-count-search.csv'))
cnt <- do.call(rbind, lapply(S$imrmcCounts, function(x) { J <- x$J; s <- cs[cs$J == J, ]; s <- s[order(s$N), ]; i <- which(s$powerHillis >= 0.8)[1]
  stay <- if (is.na(i)) NA else { ok <- s$powerHillis >= 0.8; j <- max(which(!ok)); if (j < nrow(s)) s$N[j + 1] else NA }
  data.frame(readers = J, imrmc_first_N = if (is.na(i)) NA else s$N[i], imrmc_power_there = if (is.na(i)) NA else s$powerHillis[i], imrmc_N_from_which_power_stays = stay,
             imrmc_max_power_to_2000 = max(s$powerHillis), scope_hillis_N = num(x$hillis$N), scope_hillis_status = x$hillis$status, scope_default_N = num(x$exact$N), scope_default_status = x$exact$status,
             scope_best_possible = num(x$exact$best)) }))
cnt$scope_hillis_minus_imrmc <- cnt$scope_hillis_N - cnt$imrmc_first_N
psd <- do.call(rbind, lapply(S$imrmcPsd, function(x) data.frame(readers = x$J, condition_value = num(x$value))))
cnt <- merge(cnt, psd, by = 'readers')
write.csv(cnt, file.path(D, 'results/imrmc-counts.csv'), row.names = FALSE)
# ======================= Section 2: pROC =======================
hm <- function(A, k) { Q1 <- A / (2 - A) - A^2; Q2 <- 2 * A^2 / (1 + A) - A^2; Q2 + Q1 / k }       # Hanley-McNeil, per positive case, k controls per case
# equal-variance binormal model (positives N(mu, 1), negatives N(0, 1), AUC = Phi(mu / sqrt 2)): the large-sample variance of the empirical AUC per
# positive case is (P_XYY - A^2) + (P_XXY - A^2) / k; with equal variances P_XXY = P_XYY = P(X1 - Y > 0, X2 - Y > 0), a bivariate normal probability with
# correlation 1/2 at mu / sqrt 2 (TVPACK, deterministic)
binormExact <- function(A, k) { mu <- sqrt(2) * qnorm(A)
  q <- as.numeric(pmvnorm(upper = c(mu, mu) / sqrt(2), corr = matrix(c(1, 0.5, 0.5, 1), 2), algorithm = TVPACK())); (q - A^2) * (1 + 1 / k) }
pr <- do.call(rbind, lapply(S$auroc, function(x) { k <- x$kappa; a <- 0.025; zA <- qnorm(1 - a); zB <- qnorm(x$power)
  p <- power.roc.test(auc = x$A, sig.level = a, power = x$power, kappa = k, alternative = 'one.sided')
  hmN <- (zA * sqrt(hm(0.5, k)) + zB * sqrt(hm(x$A, k)))^2 / (x$A - 0.5)^2
  Aob <- qnorm(x$A) * 1.414; vOb <- 0.0099 * exp(-Aob^2 / 2) * ((5 * Aob^2 + 8) + (Aob^2 + 8) / k)
  data.frame(auc = x$A, power = x$power, controls_per_case = k, scope_sampling = x$sampling, scope_nPos = x$nPos, pROC_ncases = p$ncases, ratio_scope_to_pROC = x$nPos / p$ncases,
             scope_whole = ceiling(x$nPos - 1e-9), pROC_whole = ceiling(p$ncases - 1e-9), whole_diff = ceiling(x$nPos - 1e-9) - ceiling(p$ncases - 1e-9),
             pROC_structure_with_HM = hmN, rel_diff_scope_vs_HM_structure = (x$nPos - hmN) / hmN,
             V0_pROC = 0.0792 * (1 + 1 / k), V0_HM_exact = hm(0.5, k), VA_pROC_binormal_approx = vOb, VA_HM = hm(x$A, k), VA_binormal_exact = binormExact(x$A, k)) }))
write.csv(pr, file.path(D, 'results/proc-comparison.csv'), row.names = FALSE)
# ======================= Section 3: documentation examples =======================
PF <- file.path(D, 'reference-inputs/documented-examples-printed.csv'); if (!file.exists(PF)) PF <- file.path(D, 'results/documented-examples-printed.csv')   # public / package layout (#715)
P <- read.csv(PF, stringsAsFactors = FALSE)
dc <- S$docs; P$scope <- NA_real_
for (i in seq_len(nrow(P))) { e <- P$example[i]; q <- P$quantity[i]; d <- P$design[i]
  v <- switch(e,
    'stata-onemean-ex1' = num(dc$stataOnemean$N),
    'stata-onemean-ex4' = num(dc$stataOnemean$powerAt30),
    'stata-onemean-ex7' = if (q == 'ma') 15 + num(dc$stataOnemean$detectableAt30) else num(dc$stataOnemean$detectableAt30) / 40,
    'stata-oneproportion-ex6' = if (q == 'power') num(dc$stataOneprop$power) else num(dc$stataOneprop$size),
    'pass-oneproportion-ex12' = switch(q, 'power' = num(dc$passOneprop$power), 'actual alpha' = num(dc$passOneprop$size), 'reject if R >=' = num(dc$passOneprop$c)),
    'pass-cimean-ex1' = { lv <- as.numeric(sub('.*level=([0-9.]+).*', '\\1', d)); DD <- as.numeric(sub('.*D=([0-9]+).*', '\\1', d))
                          r <- Filter(function(x) abs(x$level - lv) < 1e-9 && x$D == DD, dc$passCiMean)[[1]]; if (q == 'N') num(r$N) else num(r$actual) },
    'sas-onesamplemeans-gs' = { mm <- as.numeric(sub('^mean=([0-9]+) .*', '\\1', d)); ss <- as.numeric(sub('.*stddev=([0-9]+) .*', '\\1', d))
                                num(Filter(function(x) x$mean == mm && x$sd == ss, dc$sasGs)[[1]]$power) },
    'sas-onesamplefreq-ex71.2' = { NN <- as.numeric(sub('.*ntotal=([0-9]+) .*', '\\1', d)); r <- Filter(function(x) x$N == NN, dc$sasEx)[[1]]
                                   switch(q, 'LowerCritVal' = num(r$lowerCritVal), 'Alpha (actual)' = num(r$alpha), 'Power' = num(r$power)) })
  P$scope[i] <- v }
P$scope_rounded <- round(P$scope, P$printed_decimals); P$printed_value <- as.numeric(P$printed)
P$agree <- abs(P$scope_rounded - P$printed_value) < 1e-12 | (P$printed_decimals > 0 & abs(P$scope - P$printed_value) <= 0.5 * 10^(-P$printed_decimals) + 1e-12)
P$difference <- P$scope - P$printed_value
write.csv(P[, c('example', 'design', 'quantity', 'printed', 'printed_decimals', 'scope', 'scope_rounded', 'difference', 'agree', 'source', 'convention')], file.path(D, 'results/documented-examples.csv'), row.names = FALSE)
rows <- aggregate(agree ~ example + design, data = P, FUN = all)
# ======================= tallies =======================
cat('\n== 1.2 iMRMC agreement (lambda, ddf) ==\n'); print(out12[, c('readers', 'cases', 'lambda_scope', 'lambda_imrmc', 'lambda_rel_diff', 'ddf_scope', 'ddf_imrmc', 'ddf_rel_diff', 'agree_within_1e-9')], digits = 10, row.names = FALSE)
cat(sprintf('1.2: %d of %d designs agree; largest |relative difference| lambda %.2e, ddf %.2e\n', sum(out12$`agree_within_1e-9`), nrow(out12), max(abs(out12$lambda_rel_diff)), max(abs(out12$ddf_rel_diff))))
cat('\n== 1.3 power (contrast) ==\n'); print(out12[, c('readers', 'cases', 'ddf_scope', 'imrmc_power_rule', 'power_scope_hillis', 'power_imrmc_hillis', 'power_diff_scope_minus_imrmc', 'rule_minus_imrmc', 'power_scope_default_exact')], digits = 6, row.names = FALSE)
cat(sprintf('1.3: iMRMC rule reproduced from SCOPE lambda/ddf within %.2e (criterion 1e-7); SCOPE Hillis minus iMRMC from %.4f to %.4f\n', max(abs(out12$rule_minus_imrmc)), min(out12$power_diff_scope_minus_imrmc), max(out12$power_diff_scope_minus_imrmc)))
cat('\n== 1.4 BDG (contrast) ==\n'); print(out12[, c('readers', 'cases', 'var_scope_OR', 'var_imrmc_BDG', 'var_rel_diff_BDG_vs_OR', 'ddf_scope', 'ddf_imrmc_BDG', 'power_imrmc_BDG')], digits = 6, row.names = FALSE)
cat('\n== 1.5 counts (contrast) ==\n'); print(cnt, row.names = FALSE)
cat('\n== 2 pROC (contrast) ==\n'); print(pr[, c('auc', 'power', 'controls_per_case', 'scope_nPos', 'pROC_ncases', 'ratio_scope_to_pROC', 'scope_whole', 'pROC_whole', 'rel_diff_scope_vs_HM_structure', 'V0_pROC', 'V0_HM_exact', 'VA_pROC_binormal_approx', 'VA_HM', 'VA_binormal_exact')], digits = 5, row.names = FALSE)
cat(sprintf('2.2(a): SCOPE equals the pROC structure with Hanley-McNeil variances within %.2e (criterion 1e-9)\n', max(abs(pr$rel_diff_scope_vs_HM_structure))))
cat('\n== 3 documentation examples ==\n'); print(P[!P$agree, c('example', 'design', 'quantity', 'printed', 'scope')], row.names = FALSE)
cat(sprintf('3: %d of %d printed values and %d of %d designs agree\n', sum(P$agree), nrow(P), sum(rows$agree), nrow(rows)))
for (e in unique(P$example)) cat(sprintf('   %-28s values %d/%d, designs %d/%d\n', e, sum(P$agree[P$example == e]), sum(P$example == e), sum(rows$agree[rows$example == e]), sum(rows$example == e)))
