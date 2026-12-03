# The Obuchowski-Rockette variance components of the Van Dyke pilot data (5 readers, 114 cases, empirical AUC) under each covariance
# estimator of MRMCaov, recomputed with the installed version, beside the two sets printed in the literature: the jackknife components of
# Hillis & Schartz 2018 (their Figure 1) and the output printed in Smith & Hillis 2020 for the unbiased estimator (package version 0.1.3).
# Written to results/estimator-components.csv, which scripts/estimator.js enters into SCOPE.
# Run from the repository root:  Rscript validation/scripts/estimator_components.R
suppressMessages(library(MRMCaov))
data(VanDyke, package = 'MRMCaov')
one <- function(nm) { s <- summary(eval(bquote(mrmc(empirical_auc(truth, rating), treatment, reader, case, data = VanDyke, cov = .(as.name(nm)))))); e <- s$vcov_comps$Estimate; names(e) <- rownames(s$vcov_comps)
  data.frame(set = nm, source = sprintf('MRMCaov %s, cov = %s (this run)', as.character(packageVersion('MRMCaov')), nm), sigma2_R = e[['reader']], sigma2_TR = e[['treatment:reader']], sigma2_eps = e[['Error']],
             Cov1 = e[['Cov1']], Cov2 = e[['Cov2']], Cov3 = e[['Cov3']], p_value = s$test_equality[['p-value']]) }
D <- rbind(
  data.frame(set = 'jackknife-published', source = 'Hillis & Schartz 2018, Figure 1 (OR-DBM MRMC 2.5, jackknife)', sigma2_R = 0.001535, sigma2_TR = 0.00020040, sigma2_eps = 0.00080229, Cov1 = 0.00034661, Cov2 = 0.00034407, Cov3 = 0.00023903, p_value = 0.0517),
  one('jackknife'), one('unbiased'), one('DeLong'),
  data.frame(set = 'unbiased-printed-2020', source = 'Smith & Hillis 2020, printed summary output (MRMCaov 0.1.3, method = unbiased)', sigma2_R = 0.0015697, sigma2_TR = 0.0002641, sigma2_eps = 0.0005943, Cov1 = 0.0002337, Cov2 = 0.0002344, Cov3 = 0.0001608, p_value = 0.04295))
write.csv(D, 'validation/results/estimator-components.csv', row.names = FALSE)
print(D, digits = 8, row.names = FALSE)
j <- D[D$set == 'jackknife', ]; h <- D[D$set == 'jackknife-published', ]
stopifnot(abs(j$sigma2_TR - h$sigma2_TR) < 5e-9, abs(j$sigma2_eps - h$sigma2_eps) < 5e-9, abs(j$Cov1 - h$Cov1) < 5e-9, abs(j$Cov2 - h$Cov2) < 5e-9, abs(j$Cov3 - h$Cov3) < 5e-9)
cat('The jackknife components of the installed MRMCaov equal those printed by Hillis & Schartz 2018 to the printed digits.\n')
u <- D[D$set == 'unbiased', ]; q <- D[D$set == 'unbiased-printed-2020', ]
cat(sprintf('Unbiased estimator: installed version gives sigma2_TR %.7f, error %.7f, Cov1-3 %.7f %.7f %.7f (p %.4f); the 2020 paper prints %.7f, %.7f, %.7f %.7f %.7f (p %.5f).\n',
  u$sigma2_TR, u$sigma2_eps, u$Cov1, u$Cov2, u$Cov3, u$p_value, q$sigma2_TR, q$sigma2_eps, q$Cov1, q$Cov2, q$Cov3, q$p_value))
# the news file of the installed package: the entry on the unbiased covariance calculation, with the version heading above it
nw <- readLines(system.file('NEWS.md', package = 'MRMCaov')); h <- grep('^## ', nw)
for (i in grep('unbiased covariance', nw)) cat(sprintf('MRMCaov news file: "%s" under "%s"\n', sub('^\\* ', '', nw[i]), nw[max(h[h < i])]))
