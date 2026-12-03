# Study (q): exploratory check, added after the results were seen (not part of the protocol; no criterion).
# The type I error of the random-reader test on the difference in mean signed error was 0.0614 with five readers in the main run (20,000
# studies), against the model-based false-positive rate of 0.0564 that SCOPE prints. This script repeats the null simulation with 200,000
# studies and a different seed for five readers (197 cases) and for six readers (134 cases), with the generator and the analysis of sim_q.R
# (family 10), to measure the level of the planned test more precisely.
# Run from the repository root:  Rscript validation/studies/q-remaining-pathways/exploratory_reader_level.R
suppressMessages(library(jsonlite))
HERE <- 'validation/studies/q-remaining-pathways'
SV <- fromJSON(file.path(HERE, 'results/scope-values.json'), simplifyVector = FALSE); num <- function(x) as.numeric(x)
cmp <- SV[['q10a-rb-random-6']]$obj$assistiveMRMC$readerBias$components
cP <- num(cmp$pilotCases); s2e <- num(cmp$sigma2_eps); r1 <- num(cmp$rho_1); r2 <- num(cmp$rho_2); r3 <- num(cmp$rho_3); sTR <- num(cmp$sigma2_TR); sR <- num(cmp$sigma2_R)
vTot <- cP * s2e; vC <- cP * r3 * s2e; vRC <- cP * r1 * s2e - vC; vTC <- cP * r2 * s2e - vC; vE <- vTot - vC - vRC - vTC
null_reject <- function(N, J, alpha2) {   # one study with no true difference: the Obuchowski-Rockette test with the Hillis degrees of freedom
  Rj <- rnorm(J, 0, sqrt(sR)); TR <- matrix(rnorm(2 * J, 0, sqrt(sTR)), 2, J); Ck <- rnorm(N, 0, sqrt(vC)); TC <- matrix(rnorm(2 * N, 0, sqrt(vTC)), 2, N); RC <- matrix(rnorm(J * N, 0, sqrt(vRC)), J, N)
  X <- matrix(0, N, 2 * J); for (i in 1:2) for (j in 1:J) X[, (i - 1) * J + j] <- Rj[j] + TR[i, j] + Ck + TC[i, ] + RC[j, ] + rnorm(N, 0, sqrt(vE))
  m <- matrix(colMeans(X), 2, J, byrow = TRUE); S <- cov(X) / N
  idx <- expand.grid(a = 1:(2 * J), b = 1:(2 * J)); idx <- idx[idx$a < idx$b, ]; ia <- (idx$a - 1) %/% J + 1; ja <- (idx$a - 1) %% J + 1; ib <- (idx$b - 1) %/% J + 1; jb <- (idx$b - 1) %% J + 1
  cv <- S[cbind(idx$a, idx$b)]; Cov2 <- mean(cv[ia == ib & ja != jb]); Cov3 <- mean(cv[ia != ib & ja != jb])
  mi <- rowMeans(m); mj <- colMeans(m); mm <- mean(m); MST <- J * sum((mi - mm)^2); MSTR <- sum((m - outer(mi, rep(1, J)) - outer(rep(1, 2), mj) + mm)^2) / (J - 1)
  den <- MSTR + J * max(Cov2 - Cov3, 0); ddf <- den^2 / (MSTR^2 / (J - 1)); pf(MST / den, 1, ddf, lower.tail = FALSE) < alpha2 }
B <- 200000L; out <- list(); k <- 0
for (id in c('q10c-rb-random-5', 'q10a-rb-random-6')) { k <- k + 1; m <- SV[[id]]$obj$assistiveMRMC; N <- num(m$N_cases_evaluable); J <- num(m$J); a2 <- num(m$alphaTwoSided)
  set.seed(20261123L + 10L + k); x <- 0L; for (i in seq_len(B)) x <- x + null_reject(N, J, a2); r <- x / B
  out[[k]] <- data.frame(design_id = id, readers = J, evaluable_cases = N, nominal_level = a2, scope_model_based_false_positive_rate = num(m$exactCheck$sizeAtN), simulated_type1 = r, mcse = sqrt(r * (1 - r) / B), n_sim = B)
  print(out[[k]]); write.csv(do.call(rbind, out), file.path(HERE, 'results/exploratory-reader-level.csv'), row.names = FALSE) }
