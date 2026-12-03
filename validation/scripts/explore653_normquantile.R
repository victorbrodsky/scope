# #653, EXPLORATORY (added after the results of compare653.R were seen; not part of the protocol): protocol 2.2(a) asked that SCOPE's AUROC
# count equal pROC's formula with Hanley-McNeil variances within a relative 1e-9; one design of 20 reached 1.09e-9. This check evaluates the
# same formula with SCOPE's own normal quantiles (normInv, read from the readable build by scripts/scope_source.js) instead of R's qnorm.
# Run from the repository root:  Rscript validation/scripts/explore653_normquantile.R
suppressMessages(library(jsonlite))
D <- 'validation'
calls <- tempfile(fileext = '.json'); writeLines(toJSON(lapply(c(0.8, 0.9, 0.975, 0.995), function(p) list(fn = 'normInv', args = list(p))), auto_unbox = TRUE), calls)
z <- fromJSON(system2('node', c('validation/scripts/scope_source.js', calls), stdout = TRUE))
zS <- setNames(unlist(z$results), c('0.8', '0.9', '0.975', '0.995'))
q <- data.frame(p = c(0.8, 0.9, 0.975, 0.995), scope_normInv = zS, R_qnorm = qnorm(c(0.8, 0.9, 0.975, 0.995))); q$relative_error <- (q$scope_normInv - q$R_qnorm) / q$R_qnorm
print(q, digits = 17)
hm <- function(A, k) { Q1 <- A / (2 - A) - A^2; Q2 <- 2 * A^2 / (1 + A) - A^2; Q2 + Q1 / k }
pr <- read.csv(file.path(D, 'results/proc-comparison.csv'))
pr$HM_structure_scope_z <- with(pr, (zS[['0.975']] * sqrt(hm(0.5, controls_per_case)) + ifelse(power == 0.8, zS[['0.8']], zS[['0.9']]) * sqrt(hm(auc, controls_per_case)))^2 / (auc - 0.5)^2)
pr$rel_diff_scope_z <- (pr$scope_nPos - pr$HM_structure_scope_z) / pr$HM_structure_scope_z
cat(sprintf('with SCOPE quantiles: largest |relative difference| %.2e (with R qnorm: %.2e); SCOPE build %s\n', max(abs(pr$rel_diff_scope_z)), max(abs(pr$rel_diff_scope_vs_HM_structure)), z$sha256))
write.csv(q, file.path(D, 'results/explore-normquantile.csv'), row.names = FALSE)
