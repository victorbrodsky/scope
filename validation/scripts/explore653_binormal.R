# #653, EXPLORATORY (added after the results of compare653.R were seen; not part of the protocol): a Monte Carlo check of the exact
# large-sample variance of the empirical AUC under the equal-variance binormal model that compare653.R computes by bivariate normal
# probabilities (column VA_binormal_exact of results/proc-comparison.csv), at AUC 0.5, 0.8 and 0.9 with equal class sizes.
# Run from the repository root:  Rscript validation/scripts/explore653_binormal.R
suppressMessages(library(mvtnorm)); set.seed(653)
for (A in c(0.5, 0.8, 0.9)) { mu <- sqrt(2) * qnorm(A); n <- 300
  v <- replicate(4000, { x <- rnorm(n, mu); y <- rnorm(n); mean(outer(x, y, '>')) })
  q <- as.numeric(pmvnorm(upper = c(mu, mu) / sqrt(2), corr = matrix(c(1, 0.5, 0.5, 1), 2), algorithm = TVPACK()))
  a <- qnorm(A) * 1.414; Q1 <- A / (2 - A) - A^2; Q2 <- 2 * A^2 / (1 + A) - A^2
  cat(sprintf('AUC %.2f: n_pos x Var(empirical AUC) simulated %.4f (4,000 studies of 300 + 300; SE about %.4f), large-sample binormal %.4f, Obuchowski approximation (pROC) %.4f, Hanley-McNeil %.4f\n',
    A, n * var(v), n * var(v) * sqrt(2 / 3999), 2 * (q - A^2), 0.0099 * exp(-a^2 / 2) * ((5 * a^2 + 8) + (a^2 + 8)), Q1 + Q2)) }
