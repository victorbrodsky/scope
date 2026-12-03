# Study (q): exploratory checks, added after the results were seen (not part of the protocol; no criterion).
# Two simulated rates of the main run lay more than 2.4 Monte Carlo standard errors from their exact values (the covered-case accuracy claim
# of the rare class under natural sampling, and the type I error of the CAP-style periodic drift check). Each is simulated again here with
# 200,000 studies and a different seed, to see whether the difference was chance. The exact values are those of the main run.
# Run from the repository root:  Rscript validation/studies/q-remaining-pathways/exploratory_checks.R
suppressMessages(library(jsonlite))
HERE <- 'validation/studies/q-remaining-pathways'
SV <- fromJSON(file.path(HERE, 'results/scope-values.json'), simplifyVector = FALSE); num <- function(x) as.numeric(x)
B <- 200000L; out <- list()
# (1) CAP-style, natural sampling with class shares 0.1 and 0.9: the covered-case accuracy claim of the rare class (class membership, coverage and outcome drawn case by case)
v <- SV[['q4d-sp-natural-cap-0.1-0.9']]; sp <- v$obj[['_v9335_sp']]; cl <- sp$claims[[1]]; wd <- v$obj$per_row_cp_by_idx[[1]]$wd
N <- floor(num(cl$comps[[1]]$b) * (num(sp$total) - num(sp$ch)) + 1e-9); s <- num(wd$share); cc <- num(cl$comps[[1]]$p) / s; p0 <- num(cl$rule$p0); p1 <- num(cl$rule$p1); a <- num(cl$rule$alpha)
set.seed(20261123L + 1L); nrow_ <- rbinom(B, N, s); M <- rbinom(B, nrow_, cc); X <- rbinom(B, M, p1); r <- mean((M >= 1) & (X >= 1) & (suppressWarnings(qbeta(a, pmax(X, 1), M - X + 1)) >= p0))
ex <- sum(dbinom(0:N, N, s * cc) * sapply(0:N, function(m) { if (m < 1) return(0); k <- qbinom(1 - a, m, p0) + 1; while (k <= m && pbinom(k - 1, m, p0, lower.tail = FALSE) > a) k <- k + 1; while (k > 0 && pbinom(k - 2, m, p0, lower.tail = FALSE) <= a) k <- k - 1; if (k > m) 0 else pbinom(k - 1, m, p1, lower.tail = FALSE) }))
out[[1]] <- data.frame(check = 'covered-case accuracy claim of the rare class, natural sampling (design q4d), power', evaluable_cohort = N, exact = ex, simulated = r, mcse = sqrt(r * (1 - r) / B), n_sim = B, z = (r - ex) / sqrt(ex * (1 - ex) / B))
# (2) the periodic drift check, CAP-style: type I error of the two-sided one-sample t test (exactly the level for normal errors)
v <- SV[['q10h-rb-periodic-drift-cap']]; m <- v$obj$assistiveMRMC; n <- num(m$N_cases_evaluable); a2 <- num(m$alphaTwoSided); sg <- num(m$sigmaCase)
set.seed(20261123L + 2L); rej <- 0
for (b in 1:100) { X <- matrix(rnorm(2000 * n, 0, sg), 2000); mm <- rowMeans(X); sd_ <- sqrt(rowSums((X - mm)^2) / (n - 1)); rej <- rej + sum(abs(mm / (sd_ / sqrt(n))) > qt(1 - a2 / 2, n - 1)) }
r <- rej / B
out[[2]] <- data.frame(check = 'periodic drift check, CAP-style (design q10h), type I error', evaluable_cohort = n, exact = a2, simulated = r, mcse = sqrt(r * (1 - r) / B), n_sim = B, z = (r - a2) / sqrt(a2 * (1 - a2) / B))
res <- do.call(rbind, out); write.csv(res, file.path(HERE, 'results/exploratory-repeat-simulations.csv'), row.names = FALSE); print(res)
