# Units inside a part, one claim, within-part correlation known (validation study k, part 1; Supplementary Table "units-exact").
# One sensitivity claim (0.95 against 0.90, one-sided alpha 0.025, power 0.80) with m = 25 eligible units of one class in every part and
# beta-binomial correct calls (intraclass correlation rho_u, the same under both hypotheses, known to the analyst).
# Independent R code (lbeta / lchoose pmf, direct convolution) gives, for each rho_u:
#   - the parts SCOPE's design effect plans, ceiling(231 x D_u / 25), and the exact size and power of the exact clustered test at those parts;
#   - the parts SCOPE plans: that count, raised to the first count at or above it whose exact clustered test reaches the target power,
#     with the exact size and power there;
#   - the smallest part count whose exact clustered test reaches the target power (every part count from 1 is evaluated), its critical
#     value, size and power;
#   - 100,000 simulated studies at that exact design under the null and under the alternative (seed 20261120);
#   - the naive plan that treats the units as independent.
# SCOPE's own values (the page with Class clustering within parts set to 1, and its exact clustered test) are read from
# validation/k-clustered-units/results/scope-values.json and must equal the R values (the page's applied design effect is its planned parts
# as a multiple of the 231 independent units: parts x 25 / 231).
# Run from the repository root: Rscript validation/scripts/v9332_units_sim.R
pub <- 'validation'
bbpmf <- function(m, p, rho) { if (rho >= 1) { v <- numeric(m + 1); v[1] <- 1 - p; v[m + 1] <- p; return(v) }
  if (rho <= 0) return(dbinom(0:m, m, p)); a <- p * (1/rho - 1); b <- (1 - p) * (1/rho - 1)
  x <- 0:m; exp(lchoose(m, x) + lbeta(x + a, m - x + b) - lbeta(a, b)) }
dist <- function(m, p, rho, C) { q <- bbpmf(m, p, rho); d <- 1; for (i in seq_len(C)) d <- convolve(d, rev(q), type='open'); pmax(d, 0) }
crit <- function(d0, alpha) { t <- rev(cumsum(rev(d0))); k <- which(t <= alpha + 1e-12)[1]; k - 1 }   # smallest count c with P(S >= c) <= alpha
oc <- function(m, rho, C, alpha=.025) { d0 <- dist(m, .90, rho, C); d1 <- dist(m, .95, rho, C); c <- crit(d0, alpha); if (is.na(c)) return(list(c=NA, size=0, power=0)); list(c=c, size=sum(d0[(c+1):length(d0)]), power=sum(d1[(c+1):length(d1)])) }
# the first part count, counting up from one, whose exact test reaches the target power (the convolution is extended by one part at a time)
first <- function(m, rho, alpha=.025) { q0 <- rev(bbpmf(m, .90, rho)); q1 <- rev(bbpmf(m, .95, rho)); d0 <- 1; d1 <- 1
  for (C in 1:400) { d0 <- convolve(d0, q0, type='open'); d1 <- convolve(d1, q1, type='open'); e0 <- pmax(d0, 0); e1 <- pmax(d1, 0); c <- crit(e0, alpha)
    if (!is.na(c)) { pw <- sum(e1[(c+1):length(e1)]); if (pw >= .8 - 1e-12) return(list(C=C, c=c, size=sum(e0[(c+1):length(e0)]), power=pw)) } } }
set.seed(20261120); R <- 100000; out <- list()
sim <- function(m, p, rho, C, c) { a <- p*(1/rho - 1); b <- (1-p)*(1/rho - 1)
  tot <- numeric(R); for (i in seq_len(C)) { pr <- if (rho <= 0) rep(p, R) else if (rho >= 1) rbinom(R, 1, p) else rbeta(R, a, b); tot <- tot + if (rho >= 1) pr * m else rbinom(R, m, pr) }
  mean(tot >= c) }
for (rho in c(0, .02, .10, .40, 1)) { f <- first(25, rho); D <- 1 + 24 * rho; Cd <- ceiling(231 * D / 25 - 1e-9); od <- oc(25, rho, Cd)
  Cs <- Cd; os <- od; while (os$power < .8 - 1e-12) { Cs <- Cs + 1; os <- oc(25, rho, Cs) }   # SCOPE's plan: the first count at or above Cd that reaches 0.80
  out[[length(out)+1]] <- data.frame(rho=rho, D_u=D, parts_design_effect=Cd, power_at_design_effect=od$power, size_at_design_effect=od$size,
    parts_scope_plan=Cs, power_at_scope_plan=os$power, size_at_scope_plan=os$size,
    parts_exact=f$C, units_exact=f$C*25, critical=f$c, size_exact=f$size, power_exact=f$power,
    size_sim=sim(25, .90, rho, f$C, f$c), power_sim=sim(25, .95, rho, f$C, f$c)) }
res <- do.call(rbind, out); res$mcse_size <- sqrt(res$size_sim*(1-res$size_sim)/R); res$mcse_power <- sqrt(res$power_sim*(1-res$power_sim)/R)
res$z_size <- (res$size_sim - res$size_exact) / res$mcse_size; res$z_power <- (res$power_sim - res$power_exact) / res$mcse_power
d0 <- dist(25, .90, .10, 10); d1 <- dist(25, .95, .10, 10); naive <- data.frame(rho=.10, parts=10, units=250, critical=235, size=sum(d0[236:length(d0)]), power=sum(d1[236:length(d1)]))

# SCOPE 93.37: the page (FDA-style exact rule, two classes, 25 objects per part, Class clustering within parts = 1) and its exact clustered test
sv <- jsonlite::fromJSON(file.path(pub, 'validation/k-clustered-units/results/scope-values.json'), simplifyVector=TRUE); stopifnot(sv$scopeVersion == '93.370')
pg <- sv$rows; pg <- pg[pg$claim == 'primary' & pg$rule == 'exact' & pg$cv_u == 0 & pg$rho_mix == 1, ]; pg <- pg[match(res$rho, pg$rho_u), ]; fx <- sv$singleClaim$exact; fx <- fx[match(res$rho, fx$rho), ]
stopifnot(!anyNA(pg$rho_u), !anyNA(fx$rho), pg$n0 == 231, pg$crit0 == 217, abs(pg$Du - res$D_u) < 1e-9, pg$partsOneClass == res$parts_scope_plan, abs(pg$D - res$parts_scope_plan * 25 / 231) < 1e-9,   # the page's design effect and parts for one class
  fx$parts == res$parts_exact, fx$critical == res$critical, abs(fx$size - res$size_exact) < 1e-9, abs(fx$power - res$power_exact) < 1e-9)                                            # SCOPE's exact clustered test = the R values
res$scope_n0 <- pg$n0; res$scope_D <- pg$D; res$scope_total_units_two_classes <- pg$totalCard; res$scope_parts_card_two_classes <- pg$partsTotalPage
res$scope_parts_exact <- fx$parts; res$scope_critical <- fx$critical; res$scope_size_exact <- fx$size; res$scope_power_exact <- fx$power
write.csv(res, file.path(pub, 'results/v9332-units-within-parts.csv'), row.names=FALSE); write.csv(naive, file.path(pub, 'results/v9332-units-naive.csv'), row.names=FALSE)
print(res, digits=6); print(naive, digits=6)
cat(sprintf('largest |simulated - exact| in Monte Carlo standard errors: type I error %.2f, power %.2f\n', max(abs(res$z_size)), max(abs(res$z_power))))
cat(sprintf('largest |SCOPE - R| for the exact clustered test: size %.2e, power %.2e\n', max(abs(fx$size - res$size_exact)), max(abs(fx$power - res$power_exact))))
