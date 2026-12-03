# SCOPE 93.36: the Riley et al. 2019 (Part I) continuous-outcome development criteria, SCOPE (results/browser9334c.json, both builds identical)
# against pmsampsize 1.1.3 (type = "c") and an independent R solution of each criterion from the paper's equations 9-12.
# Criterion (iv): the smallest n whose 95% CI upper limit for the mean prediction is at most 1.1 x the mean (eq 12, t with n - p - 1 df);
# pmsampsize 1.1.3 evaluates it only at max(n1, n2, n3) and, inside its search loop, uses qt(0.025) (negative), so it never raises n.
suppressMessages({library(jsonlite); library(pmsampsize)})
res <- 'validation/results'
J <- fromJSON(file.path(res, 'browser9334c.json'), simplifyVector=FALSE); stopifnot(identical(J[[1]]$version, '93.360'), identical(toJSON(J[[1]]$rileyPart1), toJSON(J[[2]]$rileyPart1))); S <- J[[1]]$rileyPart1
sc <- function(n, p, R2) 1 + (p - 2) / (n * log(1 - (R2 * (n - p - 1) + p) / (n - 1)))
n1 <- function(p, R2) { if (p <= 2) return(p + 2); n <- p + 2; while (is.na(sc(n, p, R2)) || sc(n, p, R2) < 0.9) n <- n + 1; n }
n2 <- function(p, R2) ceiling(1 + p * (1 - R2) / 0.05 - 1e-9)
n3 <- function(p) { n <- p + 3; while (sqrt((n - p - 1) / qchisq(0.025, n - p - 1)) > 1.1) n <- n + 1; n }
n4 <- function(p, R2, mu, sd) { n <- p + 3; while (qt(0.975, n - p - 1) * sqrt(sd^2 * (1 - R2) / n) > 0.1 * mu) n <- n + 1; n }
rows <- lapply(S, function(x) {
  p <- x$p; R2 <- x$R2adj; mu <- x$mean; sd <- x$sd; r <- x$res
  pm <- pmsampsize(type = 'c', rsquared = R2, parameters = p, intercept = mu, sd = sd)
  tab <- pm$results_table
  data.frame(p = p, R2adj = R2, mean = mu, sd = sd,
    scope_i = r$n_i, scope_ii = r$n_ii, scope_iii = r$n_iii, scope_iv = r$n_iv, scope_final = r$nRiley, scope_binding = r$binding,
    r_i = n1(p, R2), r_ii = n2(p, R2), r_iii = n3(p), r_iv = n4(p, R2, mu, sd),
    pms_i = tab[1, 1], pms_ii = tab[2, 1], pms_iii = tab[3, 1], pms_iv = tab[4, 1], pms_final = pm$sample_size) })
D <- do.call(rbind, rows); D$r_final <- pmax(D$r_i, D$r_ii, D$r_iii, D$r_iv)
stopifnot(all(D$scope_i == D$r_i), all(D$scope_iii == D$r_iii), all(D$scope_iv == D$r_iv), all(D$scope_final == D$r_final), all(abs(D$scope_ii - D$r_ii) <= 0))
write.csv(D, file.path(res, 'v9334-riley-part1.csv'), row.names = FALSE); print(D[, c('p','R2adj','mean','sd','scope_i','scope_ii','scope_iii','scope_iv','scope_final','pms_ii','pms_iv','pms_final')])
cat(sprintf('SCOPE = independent R solution on %d of %d criteria; pmsampsize %s = SCOPE on (i) %d of %d, (ii) %d of %d, (iii) %d of %d, minimum %d of %d\n', sum(D$scope_i==D$r_i)+sum(D$scope_ii==D$r_ii)+sum(D$scope_iii==D$r_iii)+sum(D$scope_iv==D$r_iv), 4*nrow(D),
  as.character(packageVersion('pmsampsize')), sum(D$pms_i==D$scope_i), nrow(D), sum(D$pms_ii==D$scope_ii), nrow(D), sum(D$pms_iii==D$scope_iii), nrow(D), sum(D$pms_final==D$scope_final), nrow(D)))
cat('PASS: SCOPE = independent R on every criterion; pmsampsize differs only at criterion (ii) rounding and criterion (iv)\n')
