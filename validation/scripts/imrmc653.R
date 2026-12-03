# #653, protocol Section 1: the iMRMC application (FDA) on the Van Dyke data, and the input check against MRMCaov.
# Writes the Van Dyke data in the iMRMC input format, runs the application's own analysis and "Size a Trial" code through the harness
# scripts/ImrmcSizing.java (compiled against iMRMC-v4.0.3.jar), runs the iMRMC R package and MRMCaov on the same data, and writes:
#   reference-inputs/vandyke.imrmc, results/imrmc-pilot.json, results/imrmc-designs.csv (the 24 designs of 1.2 to 1.4),
#   results/imrmc-count-search.csv (1.5), results/imrmc-components-for-scope.json (the SCOPE inputs), results/imrmc-input-check.csv (1.1).
# Run from the repository root with the Java runtime and the jar named in the environment:
#   IMRMC_JAVA=/path/to/bin IMRMC_JAR=/path/to/iMRMC-v4.0.3.jar Rscript validation/scripts/imrmc653.R
suppressMessages({ library(jsonlite); library(MRMCaov); library(iMRMC) })
D <- 'validation'
jbin <- Sys.getenv('IMRMC_JAVA'); jar <- Sys.getenv('IMRMC_JAR'); stopifnot(nzchar(jbin), nzchar(jar), file.exists(jar))
work <- file.path(tempdir(), 'imrmc653'); dir.create(work, showWarnings = FALSE)
# ---- 1.0 the Van Dyke data in the iMRMC format ----
data(VanDyke, package = 'MRMCaov'); v <- VanDyke
truth <- unique(v[, c('case', 'truth')]); stopifnot(nrow(truth) == 114, sum(truth$truth == 0) == 69, sum(truth$truth == 1) == 45)
df <- rbind(data.frame(readerID = 'truth', caseID = paste0('case', truth$case), modalityID = 'truth', score = truth$truth),
            data.frame(readerID = paste0('reader', v$reader), caseID = paste0('case', v$case), modalityID = paste0('treatment', v$treatment), score = v$rating))
inp <- file.path(D, 'reference-inputs/vandyke.imrmc')
writeLines(c('Van Dyke data (MRMCaov 0.3.1, data(VanDyke)): 5 readers, 2 treatments, 114 cases (69 without, 45 with disease), ratings 1 to 5.', 'BEGIN DATA:'), inp)
write.table(df, inp, quote = FALSE, row.names = FALSE, col.names = FALSE, append = TRUE, sep = ', ')
# ---- compile the harness and run the application ----
cls <- file.path(work, 'classes'); dir.create(cls, showWarnings = FALSE)
st <- system2(file.path(jbin, 'javac'), c('-d', shQuote(cls), '-cp', shQuote(jar), shQuote(file.path(D, 'scripts/ImrmcSizing.java'))), stdout = TRUE, stderr = TRUE); stopifnot(is.null(attr(st, 'status')))
runSizing <- function(designs, tag) {
  f <- file.path(work, paste0(tag, '.csv')); write.table(designs, f, sep = ',', row.names = FALSE, col.names = FALSE, quote = FALSE)
  out <- system2(file.path(jbin, 'java'), c('-Dapple.awt.UIElement=true', '-cp', shQuote(paste0(jar, ':', cls)), 'ImrmcSizing', shQuote(normalizePath(inp)), 'treatment1', 'treatment2', shQuote(f)), stdout = TRUE, stderr = TRUE)
  # the full console output of the application for the 24 designs; for the count search only its warnings (the rest is in the CSV)
  writeLines(if (tag == 'designs24') out else grep('Warning|Error|DF_Hillis less|cannot', out, value = TRUE), file.path(D, 'logs', paste0('imrmc-harness-', tag, '.log')))
  js <- grep('^\\{"kind"', out, value = TRUE); lapply(js, fromJSON)
}
d24 <- expand.grid(N = c(114, 228, 456), J = 3:10)[, c('J', 'N')]
d24$N0 <- d24$N * 69 / 114; d24$N1 <- d24$N - d24$N0; stopifnot(all(d24$N0 == round(d24$N0)))
r24 <- runSizing(data.frame(d24$J, d24$N0, d24$N1, 0.05, 0.05), 'designs24')
pilot <- r24[[1]]; stopifnot(pilot$kind == 'pilot', pilot$NR == 5, pilot$N0 == 69, pilot$N1 == 45)
sz <- do.call(rbind, lapply(r24[-1], function(x) as.data.frame(x[c('ok', 'NR', 'N0', 'N1', 'effSize', 'sigLevel', 'totalVar', 'SE', 'powerNormal', 'DF_BDG', 'lambdaBDG', 'powerBDG', 'lambdaHillis', 'DF_Hillis', 'powerHillis', 'cutoffHillis')])))
stopifnot(nrow(sz) == 24, all(sz$ok))
write.csv(sz, file.path(D, 'results/imrmc-designs.csv'), row.names = FALSE)
write_json(pilot, file.path(D, 'results/imrmc-pilot.json'), digits = NA, auto_unbox = TRUE, pretty = TRUE)
# the SCOPE inputs: OR components of the difference (TR, COV1, COV2, COV3, ERROR) and var_tr as the sizing code forms it (StatTest.java)
OR <- pilot$OR_diff; names(OR) <- c('R', 'TR', 'COV1', 'COV2', 'COV3', 'ERROR')
var_tr <- pilot$ms_tr - OR[['ERROR']] + OR[['COV1']] + max(OR[['COV2']] - OR[['COV3']], 0)
comp <- list(source = 'iMRMC 4.0.3 (U-statistics), Van Dyke data, modality treatment1 minus treatment2', sigma2_TR = var_tr, sigma2_TR_ORtable = OR[['TR']], sigma2_eps = OR[['ERROR']],
             Cov1 = OR[['COV1']], Cov2 = OR[['COV2']], Cov3 = OR[['COV3']], ms_tr = pilot$ms_tr, c = 114, designs = d24[, c('J', 'N', 'N0', 'N1')])
write_json(comp, file.path(D, 'results/imrmc-components-for-scope.json'), digits = NA, auto_unbox = TRUE, pretty = TRUE)
# ---- 1.5 the count search: J = 3..10, N = 20..2000, N0 = round(69 N / 114) ----
ds <- expand.grid(N = 20:2000, J = 3:10)[, c('J', 'N')]; ds$N0 <- floor(69 * ds$N / 114 + 0.5); ds$N1 <- ds$N - ds$N0
rs <- runSizing(data.frame(ds$J, ds$N0, ds$N1, 0.05, 0.05), 'countsearch')
cs <- do.call(rbind, lapply(rs[-1], function(x) data.frame(J = x$NR, N0 = x$N0, N1 = x$N1, N = x$N0 + x$N1, ok = x$ok, powerHillis = x$powerHillis, DF_Hillis = x$DF_Hillis, lambdaHillis = x$lambdaHillis, powerBDG = x$powerBDG)))
stopifnot(nrow(cs) == nrow(ds), all(cs$ok))
write.csv(cs, file.path(D, 'results/imrmc-count-search.csv'), row.names = FALSE)
# ---- 1.1 input check: MRMCaov 0.3.1, cov = unbiased (same call as scripts/estimator_components.R), and the iMRMC R package ----
s <- summary(mrmc(empirical_auc(truth, rating), treatment, reader, case, data = VanDyke, cov = unbiased)); e <- s$vcov_comps$Estimate; names(e) <- rownames(s$vcov_comps)
ic <- data.frame(component = c('sigma2_TR', 'sigma2_eps', 'Cov1', 'Cov2', 'Cov3'),
                 iMRMC_4.0.3 = c(var_tr, OR[['ERROR']], OR[['COV1']], OR[['COV2']], OR[['COV3']]),
                 MRMCaov_0.3.1_unbiased = c(e[['treatment:reader']], e[['Error']], e[['Cov1']], e[['Cov2']], e[['Cov3']]))
ic$abs_difference <- ic$iMRMC_4.0.3 - ic$MRMCaov_0.3.1_unbiased; ic$same_estimator <- abs(ic$abs_difference) <= 1e-9
pub <- read.csv('validation/results/estimator-components.csv'); u <- pub[pub$set == 'unbiased', ]
ic$manuscript_results_file <- c(u$sigma2_TR, u$sigma2_eps, u$Cov1, u$Cov2, u$Cov3)
write.csv(ic, file.path(D, 'results/imrmc-input-check.csv'), row.names = FALSE)
rp <- doIMRMC(df); rU <- rp$Ustat[rp$Ustat$modalityA == 'treatment1' & rp$Ustat$modalityB == 'treatment2', ]
ident <- data.frame(quantity = c('AUC A', 'AUC B', 'U-statistic variance of AUC A - AUC B'), application_4.0.3 = c(pilot$AUCsReaderAvg[1], pilot$AUCsReaderAvg[2], pilot$totalVar),
                    R_package_2.1.0 = c(rU$AUCA, rU$AUCB, rU$varAUCAminusAUCB))
ident$relative_difference <- (ident$application_4.0.3 - ident$R_package_2.1.0) / ident$R_package_2.1.0
write.csv(ident, file.path(D, 'results/imrmc-app-vs-rpackage.csv'), row.names = FALSE)
print(ic, digits = 12); print(ident, digits = 12)
cat(sprintf('iMRMC pilot: AUC %.6f and %.6f, var(diff) %.6e, DF_Hillis %.4f, DF_BDG %.4f; var_tr %.10f\n', pilot$AUCsReaderAvg[1], pilot$AUCsReaderAvg[2], pilot$totalVar, pilot$DF_Hillis, pilot$DF_BDG, var_tr))
sink(file.path(D, 'results/R-session-653.txt')); print(sessionInfo()); for (p in c('pROC', 'iMRMC', 'MRMCaov', 'mvtnorm', 'jsonlite')) cat(p, as.character(packageVersion(p)), '\n')
cat('java:', paste(system2(file.path(jbin, 'java'), '-version', stdout = TRUE, stderr = TRUE), collapse = ' | '), '\n'); cat('jar sha256:', system2('shasum', c('-a', '256', shQuote(jar)), stdout = TRUE), '\n'); sink()
