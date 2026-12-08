# Validation study (k): summary files. Applies the criterion fixed in ../protocol.md section 8.
#   Rscript validation/studies/k-clustered-units/scripts/k_summary.R
# Reads results/scope-values.json, k-exact-known-rho.csv, k-main.csv, k-joint.csv, k-more-parts.csv and (part 1) ../../results/v9332-units-*.csv.
# Writes results/summary.csv (the common schema of the validation studies), k-cells.csv, k-joint-cells.csv, k-more-parts-first.csv,
# k-headline.json (every number quoted in ../summary.md and in the table notes), k-tables.md (all tables), k-table-manuscript.md (the
# supplementary tables), and ../../tables/fragments/plan-table-S11.md (the single-claim table).
pub <- 'validation'; dir <- file.path(pub, 'validation/k-clustered-units')
d <- read.csv(file.path(dir, 'results', 'k-main.csv'), stringsAsFactors = FALSE); mech <- read.csv(file.path(dir, 'results', 'k-mechanisms.csv'), stringsAsFactors = FALSE)
ex <- read.csv(file.path(dir, 'results', 'k-exact-known-rho.csv'), stringsAsFactors = FALSE); j <- read.csv(file.path(dir, 'results', 'k-joint.csv'), stringsAsFactors = FALSE)
SV <- jsonlite::fromJSON(file.path(dir, 'results', 'scope-values.json'), simplifyVector = TRUE); stopifnot(SV$scopeVersion == '93.370')
# Every simulated cell must have been run at the plan read from the page (results/scope-values.json): its parts and, in part 2, its units, n0 and
# design effects (protocol, amendment of 2026-11-25). A cell whose plan differs stops the summary; it must be simulated again.
first1 <- function(x) if (is.list(x)) x[[1]][1] else x[1]
plan1 <- function(claim, rule, cv, rho, mix) { r <- if (abs(mix - 1) < 1e-9) SV$rows else SV$mixed
  r <- r[r$claim == claim & r$rule == rule & abs(r$cv_u - cv) < 1e-9 & abs(r$rho_u - rho) < 1e-9 & abs(r$rho_mix - mix) < 1e-9, ]; stopifnot(nrow(r) == 1); r }
pk <- unique(d[, c('claim', 'mechanism', 'rho_u', 'plan', 'parts', 'cv_entered', 'rho_mix_entered')])
pk$read <- vapply(seq_len(nrow(pk)), function(i) { x <- pk[i, ]; if (x$mechanism == '4') plan1(x$claim, x$plan, x$cv_entered, x$rho_u, 0.20)$partsTotalPage else plan1(x$claim, x$plan, x$cv_entered, x$rho_u, 1)$partsOneClass }, 0)
jk <- unique(j[, c('scenario', 'plan', 'rho_u', 'rho_mix_planned', 'parts', 'units_planned', 'n0', 'endpoint', 'D_model')])
jk$ok <- vapply(seq_len(nrow(jk)), function(i) { x <- jk[i, ]; r <- plan1('primary', x$plan, 0, x$rho_u, x$rho_mix_planned)
  x$parts == r$partsTotalPage && x$units_planned == r$totalCard && x$n0 == r$n0 && abs(x$D_model - first1(if (x$endpoint == 'Sp') r$dSp else r$dSe)) < 1e-9 }, TRUE)
xk <- ex; xk$read <- vapply(seq_len(nrow(xk)), function(i) plan1(xk$claim[i], xk$plan[i], 0, xk$rho_u[i], 1)$partsOneClass, 0)
mk <- if (file.exists(file.path(dir, 'results', 'k-more-parts.csv'))) unique(read.csv(file.path(dir, 'results', 'k-more-parts.csv'))[, c('mechanism', 'rho_u', 'cv_entered', 'scope_parts')]) else NULL
if (!is.null(mk)) mk$read <- vapply(seq_len(nrow(mk)), function(i) plan1('primary', 'exact', mk$cv_entered[i], mk$rho_u[i], 1)$partsOneClass, 0)
stopifnot(pk$parts == pk$read, jk$ok, xk$parts == xk$read, is.null(mk) || all(mk$scope_parts == mk$read))
PLANS <- list(read_on = SV$scopeVersion, main_cells = nrow(pk), joint_cells = nrow(unique(jk[, c('scenario', 'plan', 'rho_u', 'rho_mix_planned')])), exact_rows = nrow(xk), more_parts_bases = if (is.null(mk)) 0L else nrow(mk), all_equal = TRUE)
an <- c(Bknown = 'B-known: exact beta-binomial test, correlation known (the planned test of the exact rule)', Dknown = 'D-known: clustered score test, correlation known (the planned test of the score rule)',
  At = 'A-t: cluster-robust Wald test, t critical value', Az = 'A-z: cluster-robust Wald test, normal critical value', Alogit = 'A-logit: cluster-robust Wald test on the logit scale, t critical value',
  B = 'B: exact beta-binomial test with the ANOVA estimate of the correlation', D = 'D: clustered score test of Hu, Schucany & Ahn 2010 with the ANOVA estimate', C = 'C: binomial test that ignores the parts (negative control)')
met <- function(q, rate, mcse) { q <- rep_len(q, length(rate)); ifelse(q == 'type1', rate <= 0.025 + 3 * mcse + 0.005, rate >= 0.80 - 3 * mcse - 0.02) }
planned <- function(plan, analysis) (grepl('^exact', plan) & analysis == 'Bknown') | (plan == 'score' & analysis == 'Dknown')
role <- function(plan, analysis) ifelse(planned(plan, analysis), 'criterion analysis', ifelse(analysis %in% c('Bknown', 'Dknown'), 'planned test of the other rule',
  ifelse(analysis == 'C', 'negative control: expected to fail', 'extension: correlation estimated')))
fam <- function(analysis) ifelse(analysis %in% c('Bknown', 'Dknown'), 'Units inside a part, correlation known (planned test)', ifelse(analysis == 'C', 'Units inside a part, parts ignored (negative control)', 'Units inside a part, correlation estimated (extension)'))
# rates are multiples of 1/n_sim, so a value such as 0.01695 is an exact half: the small addition makes every such value round up, as printed decimals do
f3 <- function(x) formatC(x + 1e-9, format = 'f', digits = 3); f2 <- function(x) formatC(x + 1e-9, format = 'f', digits = 2); fi <- function(x) formatC(round(x), big.mark = ',', format = 'd')
andl <- function(v) if (length(v) < 2) paste(v) else paste(paste(v[-length(v)], collapse = ', '), 'and', v[length(v)])
rng <- function(x, k = 3) paste(formatC(min(x), format = 'f', digits = k), 'to', formatC(max(x), format = 'f', digits = k)); pct <- function(x) paste0(formatC(100 * min(x), format = 'f', digits = 1), '% to ', formatC(100 * max(x), format = 'f', digits = 1), '%')
mshort <- c('1' = 'planning model', '2' = 'variable yields', '3a' = 'informative yields, larger parts less accurate', '3b' = 'informative yields, larger parts more accurate', '4' = 'both classes in every part', '5' = 'logit-normal clustering')
claimtxt <- function(c) ifelse(c == 'primary', 'sensitivity 0.95 vs 0.90', 'sensitivity 0.85 vs 0.75')

# ---------------------------------------------------------------------------------------------------- part 3 (and the planned test in every mechanism)
d$quantity <- ifelse(d$hypothesis == 'null', 'type1', 'power'); d$target <- ifelse(d$quantity == 'type1', 0.025, 0.80); d$met <- met(d$quantity, d$rate, d$mcse); d$role <- role(d$plan, d$analysis)
exval <- function(r) { e <- ex[ex$claim == r$claim & ex$plan == r$plan & abs(ex$rho_u - r$rho_u) < 1e-9, ]; if (r$analysis == 'Bknown') (if (r$quantity == 'type1') e$exact_size else e$exact_power) else (if (r$quantity == 'type1') e$score_size else e$score_power) }
d$exact_value <- NA_real_; i1 <- which(d$mechanism == '1' & d$analysis %in% c('Bknown', 'Dknown')); d$exact_value[i1] <- vapply(i1, function(i) exval(d[i, ]), 0)
d$z_exact <- (d$rate - d$exact_value) / d$mcse
d$scenario <- ifelse(d$mechanism %in% c('3a', '3b'), 'departure SCOPE does not model (informative yields)', 'inside the stated model')
s1 <- data.frame(study = 'k', family = fam(d$analysis),
  design_id = sprintf('k-%s-m%s-rho%.2f-%s-%s', d$claim, d$mechanism, d$rho_u, d$plan, d$analysis),
  description = sprintf('%s; mechanism %s (%s); rho_u %.2f; %s plan, %d parts%s; analysis %s', claimtxt(d$claim), d$mechanism, mshort[d$mechanism], d$rho_u, d$plan, d$parts, ifelse(d$mechanism == '4', ' in total (both classes; class clustering 0.20 entered)', ' of one class'), an[d$analysis]),
  quantity = d$quantity, scope_value = d$target, simulated = round(d$rate, 5), mcse = round(d$mcse, 5), n_sim = d$n_sim, criterion_met = d$met,
  note = paste0(d$role, '; ', d$scenario, ifelse(is.na(d$exact_value), '', sprintf('; exact value %.4f, difference %.1f Monte Carlo SE', d$exact_value, d$z_exact))), stringsAsFactors = FALSE)

# one row per cell (mechanism x rho x plan x claim), wide over analyses
key <- unique(d[, c('claim', 'mechanism', 'rho_u', 'plan', 'parts', 'cv_entered', 'rho_mix_entered')]); w <- key; kk <- function(x) paste(x$claim, x$mechanism, x$rho_u, x$plan)
for (a in names(an)) for (q in c('type1', 'power')) { x <- d[d$analysis == a & d$quantity == q, ]; m <- match(kk(key), kk(x)); w[[paste0(a, '_', q)]] <- x$rate[m]; w[[paste0(a, '_', q, '_mcse')]] <- x$mcse[m] }
for (q in c('type1', 'power')) { x <- d[planned(d$plan, d$analysis) & d$quantity == q, ]; m <- match(kk(key), kk(x)); w[[paste0('planned_', q)]] <- x$rate[m]; w[[paste0('planned_', q, '_mcse')]] <- x$mcse[m] }
x <- d[d$analysis == 'At' & d$quantity == 'power', ]; m <- match(kk(key), kk(x)); w$mean_units <- x$mean_units[m]; w$mean_rho_hat_alt <- x$mean_rho_hat[m]; w$share_rho_hat_zero_alt <- x$share_rho_hat_zero[m]
w$supports_plan <- met('type1', w$planned_type1, w$planned_type1_mcse) & met('power', w$planned_power, w$planned_power_mcse)
for (a in c('At', 'Alogit', 'B', 'D')) w[[paste0(a, '_both_bounds')]] <- met('type1', w[[paste0(a, '_type1')]], w[[paste0(a, '_type1_mcse')]]) & met('power', w[[paste0(a, '_power')]], w[[paste0(a, '_power_mcse')]])
w$planned_power_shortfall <- pmax(0, 0.80 - w$planned_power); w$planned_type1_excess <- pmax(0, w$planned_type1 - 0.025)
write.csv(w, file.path(dir, 'results', 'k-cells.csv'), row.names = FALSE)

# ---------------------------------------------------------------------------------------------------- part 2: two classes planned together
j$quantity <- ifelse(j$hypothesis == 'null', 'type1', 'power'); j$target <- ifelse(j$quantity == 'type1', 0.025, 0.80); j$met <- met(j$quantity, j$rate, j$mcse); j$role <- role(j$plan, j$analysis)
je <- j[j$endpoint %in% c('Se', 'Sp'), ]
s2 <- data.frame(study = 'k', family = fam(je$analysis),
  design_id = sprintf('k-joint-%s-mix%.2f%s-rho%.2f-%s-%s', je$plan, je$rho_mix_planned, ifelse(je$rho_mix_true != je$rho_mix_planned, sprintf('-true%.2f', je$rho_mix_true), ''), je$rho_u, je$endpoint, je$analysis),
  description = sprintf('two classes planned together, sensitivity = specificity 0.95 vs 0.90; class clustering %.2f entered%s; rho_u %.2f; %s plan, %d parts (%s objects); endpoint %s (design effect %.3f); analysis %s', je$rho_mix_planned,
    ifelse(je$rho_mix_true != je$rho_mix_planned, sprintf(', %.2f true', je$rho_mix_true), ''), je$rho_u, je$plan, je$parts, fi(je$units_planned), ifelse(je$endpoint == 'Se', 'sensitivity', 'specificity'), je$D_model, an[je$analysis]),
  quantity = je$quantity, scope_value = je$target, simulated = round(je$rate, 5), mcse = round(je$mcse, 5), n_sim = je$n_sim, criterion_met = je$met,
  note = paste0(je$role, '; ', ifelse(je$scenario == 'as planned', 'inside the stated model', 'class clustering entered too low (expected to fall short; outside the criterion)')), stringsAsFactors = FALSE)
write.csv(rbind(s1, s2), file.path(dir, 'results', 'summary.csv'), row.names = FALSE)
# one row per joint cell and endpoint
jk <- unique(je[, c('scenario', 'plan', 'rho_mix_planned', 'rho_mix_true', 'rho_u', 'parts', 'units_planned', 'n0', 'endpoint', 'D_model')]); jw <- jk; k2 <- function(x) paste(x$scenario, x$plan, x$rho_mix_planned, x$rho_mix_true, x$rho_u, x$endpoint)
for (a in names(an)) for (q in c('type1', 'power')) { x <- je[je$analysis == a & je$quantity == q, ]; m <- match(k2(jk), k2(x)); jw[[paste0(a, '_', q)]] <- x$rate[m]; jw[[paste0(a, '_', q, '_mcse')]] <- x$mcse[m] }
for (q in c('type1', 'power')) { x <- je[planned(je$plan, je$analysis) & je$quantity == q, ]; m <- match(k2(jk), k2(x)); jw[[paste0('planned_', q)]] <- x$rate[m]; jw[[paste0('planned_', q, '_mcse')]] <- x$mcse[m]
  jw[[paste0('D_empirical_', q)]] <- x$D_empirical[m]; jw[[paste0('D_empirical_', q, '_se')]] <- x$D_empirical_se[m]; jw[[paste0('mean_units_', q)]] <- x$mean_units[m]; jw[[paste0('sd_units_', q)]] <- x$sd_units[m]; jw[[paste0('share_below_requirement_', q)]] <- x$share_below_n0D[m] }
jw$D_ratio_null <- jw$D_empirical_type1 / jw$D_model; jw$D_ratio_alt <- jw$D_empirical_power / jw$D_model
jw$supports_plan <- met('type1', jw$planned_type1, jw$planned_type1_mcse) & met('power', jw$planned_power, jw$planned_power_mcse)
jb <- j[j$endpoint == 'both endpoints' & planned(j$plan, j$analysis) & j$hypothesis == 'alt', ]; k3 <- function(x) paste(x$scenario, x$plan, x$rho_mix_planned, x$rho_mix_true, x$rho_u); jw$power_both_endpoints <- jb$rate[match(k3(jw), k3(jb))]
jo <- j[j$endpoint == 'either endpoint' & planned(j$plan, j$analysis) & j$hypothesis == 'null', ]; jw$type1_either_endpoint <- jo$rate[match(k3(jw), k3(jo))]
write.csv(jw, file.path(dir, 'results', 'k-joint-cells.csv'), row.names = FALSE)

# ---------------------------------------------------------------------------------------------------- part 1: the single-claim table (fragment)
u <- read.csv(file.path(pub, 'results', 'v9332-units-within-parts.csv')); nv <- read.csv(file.path(pub, 'results', 'v9332-units-naive.csv'))
pg <- SV$rows; pg <- pg[pg$claim == 'primary' & pg$rule == 'exact' & pg$cv_u == 0, ]; pg <- pg[match(u$rho, pg$rho_u), ]
rr <- function(x) ifelse(x %in% c(0, 1), formatC(x, format = 'd'), f2(x)); f4 <- function(x) formatC(x + 1e-9, format = 'f', digits = 4)
gap <- u$parts_scope_plan - u$parts_exact; stopifnot(all(gap >= 0), all(u$power_at_scope_plan >= 0.80 - 1e-12)); rz <- u[u$parts_scope_plan > u$parts_design_effect, ]
exs <- ex[ex$claim == 'primary' & ex$plan == 'score', ]; exs <- exs[order(exs$rho_u), ]; sc0 <- SV$rows[SV$rows$claim == 'primary' & SV$rows$rule == 'score' & SV$rows$cv_u == 0, ]; stopifnot(nrow(exs) == 3, sc0$partsOneClass[order(sc0$rho_u)] == exs$parts)
S11 <- c('**Table S11. A claim on objects inside a part with a known within-part correlation: the parts SCOPE plans, the parts an exact clustered test needs, and simulated studies.**',
  '- **Purpose:** SCOPE plans a claim on units inside a part with a design effect, an approximation, and checks the plan against the exact clustered test of the claim. This table compares that plan with the smallest part count the exact clustered test needs. It also shows what goes wrong when the units are treated as independent.',
  '- **Claim:** the AI\'s sensitivity exceeds 0.90 when it is truly 0.95; exact one-sided test, α 0.025, power 0.80.',
  '- **Design:** 25 objects (for example glomeruli) of the class of the claim are read in every part, so every object of a part is eligible for the claim; the correct calls of one part follow a beta-binomial distribution with intraclass correlation ρ_u under both hypotheses (Supplementary Methods, E6), and ρ_u is known to the analyst.',
  '- **Columns:**',
  sprintf('  - **SCOPE:** the plan for one class. The design effect D_u = 1 + 24ρ_u gives %d independent objects × D_u / 25 parts, rounded up; SCOPE raises that count to the first count at which the exact clustered test reaches a power of 0.80, where it does not already. In SCOPE this is the plan with the input Class clustering within parts set to 1 (every part holds objects of one class).', u$scope_n0[1]),
  '  - **Exact:** the first part count, counting up from one, whose exact clustered test reaches a power of 0.80, with that test\'s rejection threshold, type I error and power (exact enumeration; numerical error below 1e-9).',
  '  - **Simulated:** 100,000 simulated studies at the exact design, under the null and under the true sensitivity (R, seed 20261120).',
  '- **Sources:** the exact values were computed twice, by SCOPE (JavaScript) and by independent R code (`lbeta` and convolution), with identical part counts and thresholds and the same type I error and power to nine decimal places.', '',
  '| Within-part correlation ρ_u | Design effect D_u | Parts SCOPE plans | Power at those parts | Parts needed by the exact clustered test | Objects at the exact design | Rejection threshold (correct calls) | Exact type I error | Exact power | Simulated type I error | Simulated power |',
  '|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|')
for (i in seq_len(nrow(u))) S11 <- c(S11, paste0('| ', paste(c(rr(u$rho[i]), f2(u$D_u[i]), u$parts_scope_plan[i], f3(u$power_at_scope_plan[i]), u$parts_exact[i], fi(u$units_exact[i]), fi(u$critical[i]), f4(u$size_exact[i]), f3(u$power_exact[i]), f4(u$size_sim[i]), f3(u$power_sim[i])), collapse = ' | '), ' |'))
S11 <- c(S11, '', '*Footnote.*',
  sprintf('- **One read per part:** the same claim needs %d parts (critical value %d), the row for ρ_u = 1 in parts.', u$parts_exact[u$rho == 1], pg$crit0[1]),
  sprintf('- **Agreement of the two plans:** SCOPE\'s plan is never below the exact requirement and is within %d parts of it. The design effect alone gives %s parts at ρ_u = %s, where the exact clustered test has a power of %s; SCOPE\'s check raises the plan to %s parts (power %s). At the other correlations the design-effect count already reaches the target.', max(gap), andl(rz$parts_design_effect), andl(rr(rz$rho)), andl(f3(rz$power_at_design_effect)), andl(rz$parts_scope_plan), andl(f3(rz$power_at_scope_plan))),
  sprintf('- **Simulation:** every simulated value lies within %.1f Monte Carlo standard errors (%s for the type I error, %s for the power) of the exact value.', ceiling(10 * max(abs(c(u$z_size, u$z_power)))) / 10, rng(u$mcse_size, 4), rng(u$mcse_power, 4)),
  sprintf('- **Negative control:** treating the 25 objects of a part as independent plans %d parts with the binomial threshold of %d correct calls. At ρ_u = %s that test has a type I error of %s (not 0.025) and power %s (not 0.80).', nv$parts, nv$critical, f2(nv$rho), f3(nv$size), f3(nv$power)),
  sprintf('- **Score rule:** with the score rule SCOPE plans from %d independent objects and checks the plan against the clustered score test, which gives %s parts at ρ_u = %s. That test, with the known correlation, then has an exact type I error of %s and an exact power of %s.',
    sc0$n0[1], andl(exs$parts), andl(f2(exs$rho_u)), andl(f4(exs$score_size)), andl(f3(exs$score_power))),
  sprintf('- **Two classes on the page:** SCOPE plans sensitivity and specificity together. With Class clustering within parts set to 1 its Parts card shows the parts of both classes (%s for the five rows), twice the single-claim plan before rounding. With classes mixed within parts each endpoint has a smaller design effect (Supplementary Table {TS:units-joint}).', andl(pg$partsTotalPage)),
  '- **Assumptions:** the values are conditional on the stated model (fixed 25 eligible objects per part, the same ρ_u under both hypotheses, a known ρ_u, independent parts); for an estimated ρ_u, variable or informative yields, and another clustering model, see Supplementary Table {TS:units-estimated}.',
  '- **Source:** `results/v9332-units-within-parts.csv`, `results/v9332-units-naive.csv`, `scripts/v9332_units_sim.R`; SCOPE values from `validation/k-clustered-units/results/scope-values.json` (`scripts/scope_values.js` of that study).')
writeLines(S11, file.path(pub, 'tables', 'fragments', 'plan-table-S11.md'))

# ---------------------------------------------------------------------------------------------------- tables for ../summary.md
o <- c('# Validation study (k): tables', '', 'Generated by `scripts/k_summary.R` from the result files; nothing is typed by hand.', '')
# SCOPE's plans
pl <- function(t, title) { o <<- c(o, title, '', '| Claim | Rule | CV_u | ρ_u | ρ_mix | n₀ | D_u | D (sensitivity) | D (specificity) | Exact check | Total (objects) | Parts card | Parts of one class |', '|---|---|---:|---:|---:|---:|---:|---:|---:|---|---:|---:|---:|')
  for (i in seq_len(nrow(t))) o <<- c(o, paste0('| ', paste(c(t$claim[i], t$rule[i], t$cv_u[i], rr(t$rho_u[i]), rr(t$rho_mix[i]), t$n0[i], f3(t$Du[i]), f3(t$dSe[[i]][1]), f3(t$dSp[[i]][1]), t$exactCheck[i], fi(t$totalCard[i]), t$partsTotalPage[i], if (t$rho_mix[i] >= 1) t$partsOneClass[i] else 'n/a'), collapse = ' | '), ' |')); o <<- c(o, '') }
pl(SV$rows, '**SCOPE\'s plans, one class per part (Class clustering within parts = 1)**'); pl(SV$mixed, '**SCOPE\'s plans, classes mixed within parts (primary claim)**')
o <- c(o, '**Part 1: one claim, known correlation (the fragment `tables/fragments/plan-table-S11.md`)**', '', S11[grepl('^\\|', S11)], '')
# part 2
jt <- function(t, title, cols) { o <<- c(o, title, '', paste0('| Plan | ρ_mix entered | ρ_mix true | ρ_u | Parts | Objects | Endpoint | D model | ', paste(vapply(cols, function(c) c[[1]], ''), collapse = ' | '), ' | Supports the plan |'), paste0('|---|---:|---:|---:|---:|---:|---|---:|', paste(rep('---:', length(cols)), collapse = '|'), '|---|'))
  for (i in seq_len(nrow(t))) o <<- c(o, paste0('| ', paste(c(t$plan[i], f2(t$rho_mix_planned[i]), f2(t$rho_mix_true[i]), f2(t$rho_u[i]), t$parts[i], fi(t$units_planned[i]), t$endpoint[i], f3(t$D_model[i]), vapply(cols, function(c) formatC(t[[c[[2]]]][i] + 1e-9, format = 'f', digits = as.integer(c[[3]])), ''), ifelse(t$supports_plan[i], 'yes', 'no')), collapse = ' | '), ' |')); o <<- c(o, '') }
jcols <- list(c('D empirical / model (null)', 'D_ratio_null', 3), c('D empirical / model (alternative)', 'D_ratio_alt', 3), c('Mean units of the class', 'mean_units_power', 1), c('SD', 'sd_units_power', 1), c('Planned test: type I', 'planned_type1', 3), c('Planned test: power', 'planned_power', 3),
  c('B-known type I', 'Bknown_type1', 3), c('B-known power', 'Bknown_power', 3), c('D-known type I', 'Dknown_type1', 3), c('D-known power', 'Dknown_power', 3), c('Power, both endpoints', 'power_both_endpoints', 3))
jt(jw[jw$scenario == 'as planned', ], '**Part 2: two classes planned together, classes mixed within parts, correlation known (planned test = B-known for the exact plan, D-known for the score plan)**', jcols)
jt(jw[jw$scenario != 'as planned', ], '**Part 2, sensitivity scenario: the class clustering entered too low (outside the criterion)**', jcols)
ecols <- list(c('A-t type I', 'At_type1', 3), c('A-t power', 'At_power', 3), c('A-logit type I', 'Alogit_type1', 3), c('A-logit power', 'Alogit_power', 3), c('B type I', 'B_type1', 3), c('B power', 'B_power', 3), c('D type I', 'D_type1', 3), c('D power', 'D_power', 3), c('C type I', 'C_type1', 3))
jt(jw[jw$scenario == 'as planned', ], '**Part 2, extension: the same designs analyzed with an estimated correlation**', ecols)
# part 3
tab <- function(claim, title, cols) { o <<- c(o, title, '', paste0('| Mechanism | ρ_u | Plan | Parts | ', paste(vapply(cols, function(c) c[[1]], ''), collapse = ' | '), ' | Supports the plan |'),
  paste0('|---|---:|---|---:|', paste(rep('---:', length(cols)), collapse = '|'), '|---|'))
  k <- w[w$claim == claim, ]; for (i in seq_len(nrow(k))) o <<- c(o, paste0('| ', k$mechanism[i], ' ', mshort[k$mechanism[i]], ' | ', f2(k$rho_u[i]), ' | ', k$plan[i], ' | ', k$parts[i], ' | ',
    paste(vapply(cols, function(c) f3(k[[c[[2]]]][i]), ''), collapse = ' | '), ' | ', ifelse(k$supports_plan[i], 'yes', 'no'), ' |')); o <<- c(o, '') }
allcols <- list(c('Planned test type I', 'planned_type1'), c('Planned test power', 'planned_power'), c('B-known type I', 'Bknown_type1'), c('B-known power', 'Bknown_power'), c('D-known type I', 'Dknown_type1'), c('D-known power', 'Dknown_power'),
  c('A-t type I', 'At_type1'), c('A-t power', 'At_power'), c('A-z type I', 'Az_type1'), c('A-z power', 'Az_power'), c('A-logit type I', 'Alogit_type1'), c('A-logit power', 'Alogit_power'),
  c('B type I', 'B_type1'), c('B power', 'B_power'), c('D type I', 'D_type1'), c('D power', 'D_power'), c('C type I', 'C_type1'), c('C power', 'C_power'))
tab('primary', '**Part 3: primary claim (0.95 against 0.90), every analysis ("Supports the plan" refers to the planned test)**', allcols); tab('secondary', '**Part 3: secondary claim (0.85 against 0.75), every analysis**', allcols)
# check of the simulation: mechanism 1, planned tests against their exact values
ck <- d[d$mechanism == '1' & d$analysis %in% c('Bknown', 'Dknown'), ]
o <- c(o, '**Check of the simulation: mechanism 1, the two planned tests against their exact values (equal yields)**', '', '| Claim | Plan | ρ_u | Parts | Test | Quantity | Simulated | Exact | Difference in Monte Carlo SE |', '|---|---|---:|---:|---|---|---:|---:|---:|')
for (i in seq_len(nrow(ck))) o <- c(o, paste0('| ', paste(c(ck$claim[i], ck$plan[i], f2(ck$rho_u[i]), ck$parts[i], ck$analysis[i], ck$quantity[i], f4(ck$rate[i]), f4(ck$exact_value[i]), formatC(ck$z_exact[i], format = 'f', digits = 2)), collapse = ' | '), ' |'))
o <- c(o, '')

# ---------------------------------------------------------------------------------------------------- exploratory: more parts
af <- file.path(dir, 'results', 'k-more-parts.csv'); first80 <- NULL; g <- NULL
if (file.exists(af)) { a <- read.csv(af, stringsAsFactors = FALSE); a$quantity <- ifelse(a$hypothesis == 'null', 'type1', 'power')
  base <- d[d$claim == 'primary' & d$plan == 'exact' & d$mechanism %in% c('1', '2'), ]; base$factor <- 1; base$scope_parts <- base$parts
  cols <- c('mechanism', 'rho_u', 'factor', 'parts', 'scope_parts', 'analysis', 'quantity', 'rate', 'mcse'); g <- rbind(base[, cols], a[, cols])
  o <- c(o, '**Exploratory: more parts than SCOPE plans (primary claim, exact plan; mechanisms 1 and 2)**', '',
    '| Mechanism | ρ_u | Parts | Multiple of the plan | Robust Wald, t: type I / power | Robust Wald, logit: type I / power | Exact beta-binomial, ρ̂: type I / power | Clustered score test, ρ̂: type I / power |', '|---|---:|---:|---:|---:|---:|---:|---:|')
  for (mm in c('1', '2')) for (rr0 in c(0.02, 0.10, 0.40)) { for (ff in sort(unique(g$factor))) { x <- g[g$mechanism == mm & abs(g$rho_u - rr0) < 1e-9 & abs(g$factor - ff) < 1e-9, ]
      cell <- function(a1) paste0(f3(x$rate[x$analysis == a1 & x$quantity == 'type1']), ' / ', f3(x$rate[x$analysis == a1 & x$quantity == 'power']))
      o <- c(o, paste0('| ', mm, '. ', mshort[mm], ' | ', f2(rr0), ' | ', x$parts[1], ' | ', f2(ff), ' | ', cell('At'), ' | ', cell('Alogit'), ' | ', cell('B'), ' | ', cell('D'), ' |')) }
    for (a1 in c('At', 'Alogit', 'B', 'D')) { x <- g[g$mechanism == mm & abs(g$rho_u - rr0) < 1e-9 & g$analysis == a1 & g$quantity == 'power', ]; x <- x[order(x$factor), ]; h <- which(x$rate >= 0.80)[1]
      t1 <- g[g$mechanism == mm & abs(g$rho_u - rr0) < 1e-9 & g$analysis == a1 & g$quantity == 'type1', ]; t1 <- t1[order(t1$factor), ]
      first80 <- rbind(first80, data.frame(mechanism = mm, rho_u = rr0, analysis = a1, scope_parts = x$scope_parts[1], factor_for_power_0.80 = if (is.na(h)) NA else x$factor[h], parts = if (is.na(h)) NA else x$parts[h], power = if (is.na(h)) NA else x$rate[h],
        type1_there = if (is.na(h)) NA else t1$rate[h], type1_at_plan = t1$rate[1], power_at_plan = x$rate[1], type1_at_twice = t1$rate[nrow(t1)], power_at_twice = x$rate[nrow(x)])) } }
  o <- c(o, ''); write.csv(first80, file.path(dir, 'results', 'k-more-parts-first.csv'), row.names = FALSE) }
writeLines(o, file.path(dir, 'results', 'k-tables.md'))

# ---------------------------------------------------------------------------------------------------- the supplementary tables (rows and the numbers of their notes)
lab <- c('1' = '1. Planning model: 25 eligible units of one class per part', '2' = '2. Variable yields (CV 0.5, entered in SCOPE)', '3a' = '3a. Informative yields: larger parts less accurate', '3b' = '3b. Informative yields: larger parts more accurate',
  '4' = '4. Both classes in every part (class clustering 0.20, entered in SCOPE)', '5' = '5. Logit-normal clustering, same correlation')
k <- w[w$claim == 'primary' & w$plan == 'exact', ]; pp <- w[w$claim == 'primary', ]
mt <- c('**Table A (units-estimated). Rows of the supplementary table: primary claim, SCOPE\'s plan under the exact rule; the planned test (correlation known) and the analyses that estimate the correlation.**', '',
  '| Data-generating mechanism | ρ_u | Parts planned by SCOPE | Planned test, ρ_u known: type I error | Planned test, ρ_u known: power | Robust Wald test, t: type I error | Robust Wald test, t: power | Robust Wald test, logit scale: type I error | Robust Wald test, logit scale: power | Exact beta-binomial test with ρ̂: type I error | Exact beta-binomial test with ρ̂: power | Clustered score test with ρ̂: type I error | Clustered score test with ρ̂: power | Parts ignored (negative control): type I error |',
  '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|')
for (i in seq_len(nrow(k))) mt <- c(mt, paste0('| ', lab[k$mechanism[i]], ' | ', f2(k$rho_u[i]), ' | ', k$parts[i], ' | ',
  paste(f3(c(k$planned_type1[i], k$planned_power[i], k$At_type1[i], k$At_power[i], k$Alogit_type1[i], k$Alogit_power[i], k$B_type1[i], k$B_power[i], k$D_type1[i], k$D_power[i], k$C_type1[i])), collapse = ' | '), ' |'))
ja <- jw[jw$scenario == 'as planned', ]; jx <- jw[jw$scenario != 'as planned', ]; se <- function(t) t[t$endpoint == 'Se', ]; sp <- function(t) t[t$endpoint == 'Sp', ]
jrow <- function(t, scen) { t <- t[order(match(t$plan, c('exact', 'score')), -t$rho_mix_planned, t$rho_u), ]; a <- se(t); b <- sp(t); stopifnot(k3(a) == k3(b))
  paste0('| ', scen, ' | ', a$plan, ' | ', f2(a$rho_mix_planned), ifelse(a$rho_mix_true != a$rho_mix_planned, paste0(' (true ', f2(a$rho_mix_true), ')'), ''), ' | ', f2(a$rho_u), ' | ', a$parts, ' | ', fi(a$units_planned), ' | ', f2(a$D_model), ' | ', f2(a$D_ratio_alt), ' / ', f2(b$D_ratio_alt), ' | ',
    f3(a$planned_type1), ' / ', f3(b$planned_type1), ' | ', f3(a$planned_power), ' / ', f3(b$planned_power), ' | ', f3(a$power_both_endpoints), ' |') }
mt <- c(mt, '', '**Table B (units-joint). Rows of the supplementary table: sensitivity and specificity planned together with both classes in every part, within-part correlation known.**', '',
  '| Scenario | Rule | Class clustering ρ_mix entered | ρ_u | Parts planned by SCOPE | Objects planned | Design effect of each endpoint (model) | Empirical / model design effect: sensitivity / specificity | Type I error of the planned test: sensitivity / specificity | Power of the planned test: sensitivity / specificity | Power, both endpoints |',
  '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|', jrow(ja, 'As planned'), jrow(jx, 'Class clustering entered too low'))
if (!is.null(first80)) { mt <- c(mt, '', '**Table C (exploratory). Level and power of each analysis at more parts than SCOPE plans: primary claim, exact plan, mechanisms 1 and 2.**', '',
    '| Mechanism | ρ_u | Parts | Multiple of the plan | Robust Wald test, t: type I error / power | Robust Wald test, logit scale: type I error / power | Exact beta-binomial test with ρ̂: type I error / power | Clustered score test with ρ̂: type I error / power |', '|---|---:|---:|---:|---:|---:|---:|---:|')
  for (mm in c('1', '2')) for (rr0 in c(0.02, 0.10, 0.40)) for (ff in sort(unique(g$factor))) { x <- g[g$mechanism == mm & abs(g$rho_u - rr0) < 1e-9 & abs(g$factor - ff) < 1e-9, ]
    cell <- function(a1) paste0(f3(x$rate[x$analysis == a1 & x$quantity == 'type1']), ' / ', f3(x$rate[x$analysis == a1 & x$quantity == 'power']))
    mt <- c(mt, paste0('| ', sub(':.*| \\(.*', '', lab[mm]), ' | ', f2(rr0), ' | ', x$parts[1], ' | ', f2(ff), ' | ', cell('At'), ' | ', cell('Alogit'), ' | ', cell('B'), ' | ', cell('D'), ' |')) } }
writeLines(mt, file.path(dir, 'results', 'k-table-manuscript.md'))

# ---------------------------------------------------------------------------------------------------- the calculator's own validation record of the class-specific design effect (not re-run here)
recf <- 'test-data/scope-501-class-yield-design-effect-validation.json'; REC <- NULL
if (file.exists(recf)) { R0 <- jsonlite::fromJSON(recf, simplifyVector = FALSE); rc <- do.call(rbind, lapply(R0$cells, function(cl) do.call(rbind, lapply(cl$endpoints, function(e) { g <- function(x) if (is.null(x)) NA else x
    data.frame(cell = cl$cell, classes = cl$classes, sampling = cl$sampling, shares = paste(unlist(cl$shares), collapse = '/'), units_per_part = cl$units_per_part, cv_units = cl$cv_units, rho_u = cl$rho_u, rho_mix_planned = cl$rho_mix_planned, rho_mix_true = cl$rho_mix_true,
      n_independent = cl$n_independent, D_u = cl$D_u, D_applied = cl$D_applied, units = cl$units, parts = cl$parts, exact_test_run = g(cl$exact_test_run), endpoint = e$endpoint, share = e$share, D_model = e$D_model, D_empirical = e$D_empirical,
      size_score = g(e$size_score), power_score = g(e$power_score), size_exact = g(e$size_exact), power_exact = g(e$power_exact)) }))))
  write.csv(rc, file.path(dir, 'results', 'k-record-54-cells.csv'), row.names = FALSE); REC <- list(location = 'test-data folder of the calculator repository', sha256 = unname(tools::sha256sum(recf)), studies_per_cell = R0$simulation$studies_per_cell, seed = R0$simulation$seed, summary = R0$summary) }

# ---------------------------------------------------------------------------------------------------- the saw-tooth of the two rules for independent units
# power of each rule at every count within 12 units of the count SCOPE plans (exact binomial values; no simulation)
saw_one <- function(rule, n, p0 = 0.90, p1 = 0.95, a = 0.025) { cr <- if (rule == 'exact') qbinom(1 - a, n, p0) + 1 else { sx <- 0:n; min(sx[(sx - n * p0) / sqrt(n * p0 * (1 - p0)) > qnorm(1 - a)]) }
  data.frame(rule = rule, n = n, critical = cr, size = pbinom(cr - 1, n, p0, lower.tail = FALSE), power = pbinom(cr - 1, n, p1, lower.tail = FALSE)) }
n0s <- c(exact = SV$singleClaim$n0$n[SV$singleClaim$n0$test == 'exact'], score = SV$singleClaim$n0$n[SV$singleClaim$n0$test == 'score'])
saw <- do.call(rbind, lapply(names(n0s), function(r) do.call(rbind, lapply((n0s[[r]] - 12):(n0s[[r]] + 12), function(n) cbind(saw_one(r, n), planned_n = n0s[[r]])))))
write.csv(saw, file.path(dir, 'results', 'k-sawtooth.csv'), row.names = FALSE)
SAW <- lapply(split(saw, saw$rule), function(x) { at <- x[x$n == x$planned_n, ]; stopifnot(abs(at$power - SV$singleClaim$n0$power[SV$singleClaim$n0$test == x$rule[1]]) < 1e-9, at$critical == SV$singleClaim$n0$c[SV$singleClaim$n0$test == x$rule[1]])
  list(planned_n = at$n, power_at_planned = at$power, size_at_planned = at$size, power_one_below = x$power[x$n == at$n - 1], power_range_within_12 = range(x$power), power_mean_within_12 = mean(x$power), size_range_within_12 = range(x$size)) })

# ---------------------------------------------------------------------------------------------------- headline numbers (quoted in ../summary.md and in the table notes)
sel <- function(t, mechs, plan = 'exact', claim = 'primary') t[t$claim == claim & t$plan == plan & t$mechanism %in% mechs, ]
m125 <- sel(w, c('1', '2', '5')); jas <- ja[ja$rho_u > 0, ]; ja0 <- ja[ja$rho_u == 0, ]
H <- list(scope_version = SV$scopeVersion, builds = SV$builds, plans_simulated_equal_plans_read = PLANS, n_sim_main = unique(d$n_sim), n_sim_joint = unique(j$n_sim),
  part1 = list(rows = nrow(u), parts_design_effect = u$parts_design_effect, parts_exact = u$parts_exact, power_at_design_effect = u$power_at_design_effect, parts_scope_plan = u$parts_scope_plan, power_at_scope_plan = u$power_at_scope_plan, size_at_scope_plan = u$size_at_scope_plan, max_abs_gap_parts = max(abs(gap)), max_abs_z = max(abs(c(u$z_size, u$z_power))),
    naive = as.list(nv), page_parts_two_classes = pg$partsTotalPage, page_total_two_classes = pg$totalCard),
  exact_planned_tests = list(exact_rule = ex[ex$plan == 'exact', c('claim', 'rho_u', 'parts', 'exact_size', 'exact_power')], score_rule = ex[ex$plan == 'score', c('claim', 'rho_u', 'parts', 'score_size', 'score_power')]),
  check = list(comparisons = nrow(ck), max_abs_z = max(abs(ck$z_exact)), within_3_mcse = sum(abs(ck$z_exact) <= 3)),
  mcse = list(type1_max = max(d$mcse[d$quantity == 'type1' & d$analysis != 'C']), power_max = max(d$mcse[d$quantity == 'power']), joint_type1_max = max(je$mcse[je$quantity == 'type1' & je$analysis != 'C']), joint_power_max = max(je$mcse[je$quantity == 'power'])),
  criterion = list(cells_all = nrow(w), supports_all = sum(w$supports_plan), primary_cells = nrow(pp), primary_supports = sum(pp$supports_plan),
    by_mechanism = lapply(split(pp, pp$mechanism), function(x) list(cells = nrow(x), supports = sum(x$supports_plan), planned_type1 = range(x$planned_type1), planned_power = range(x$planned_power))),
    secondary_cells = sum(w$claim == 'secondary'), secondary_supports = sum(w$supports_plan[w$claim == 'secondary']),
    inside_model_cells = sum(pp$mechanism %in% c('1', '2', '4', '5')), inside_model_supports = sum(pp$supports_plan[pp$mechanism %in% c('1', '2', '4', '5')]),
    by_rule = lapply(split(pp, pp$plan), function(x) { i <- x$mechanism %in% c('1', '2', '4', '5'); y <- x[i, ]; z <- x[!i, ]
      list(inside_cells = nrow(y), inside_supports = sum(y$supports_plan), inside_type1 = range(y$planned_type1), inside_power = range(y$planned_power), inside_type1_bound = sum(met('type1', y$planned_type1, y$planned_type1_mcse)), inside_power_bound = sum(met('power', y$planned_power, y$planned_power_mcse)),
        informative_cells = nrow(z), informative_supports = sum(z$supports_plan), informative_type1 = range(z$planned_type1), informative_power = range(z$planned_power)) }),
    secondary_by_rule = lapply(split(w[w$claim == 'secondary', ], w$plan[w$claim == 'secondary']), function(x) list(cells = nrow(x), supports = sum(x$supports_plan), type1 = range(x$planned_type1), power = range(x$planned_power)))),
  planned_m125_exact = list(type1 = range(m125$planned_type1), power = range(m125$planned_power)),
  extension_m125_exact = lapply(c(At = 'At', Alogit = 'Alogit', B = 'B', D = 'D', C = 'C'), function(a) list(type1 = range(m125[[paste0(a, '_type1')]]), power = range(m125[[paste0(a, '_power')]]))),
  extension_m125_both_rules = { x <- pp[pp$mechanism %in% c('1', '2', '5'), ]; lapply(c(At = 'At', Alogit = 'Alogit', B = 'B', D = 'D'), function(a) list(type1 = range(x[[paste0(a, '_type1')]]), power = range(x[[paste0(a, '_power')]]))) },
  extension_both_bounds_primary = lapply(c(At = 'At', Alogit = 'Alogit', B = 'B', D = 'D'), function(a) list(cells = nrow(pp), both = sum(pp[[paste0(a, '_both_bounds')]]),
    type1_bound = sum(met('type1', pp[[paste0(a, '_type1')]], pp[[paste0(a, '_type1_mcse')]])), power_bound = sum(met('power', pp[[paste0(a, '_power')]], pp[[paste0(a, '_power_mcse')]])))),
  by_mechanism_exact = lapply(split(k, k$mechanism), function(x) lapply(c(planned = 'planned', At = 'At', Alogit = 'Alogit', B = 'B', D = 'D'), function(a) list(type1 = range(x[[paste0(a, '_type1')]]), power = range(x[[paste0(a, '_power')]])))),
  secondary = lapply(c(planned = 'planned', At = 'At', Alogit = 'Alogit', B = 'B', D = 'D'), function(a) { x <- w[w$claim == 'secondary', ]; list(type1 = range(x[[paste0(a, '_type1')]]), power = range(x[[paste0(a, '_power')]])) }),
  joint = list(cells_endpoints = nrow(ja), supports = sum(ja$supports_plan), rho_u_above_0 = list(endpoints = nrow(jas), supports = sum(jas$supports_plan), planned_type1 = range(jas$planned_type1), planned_power = range(jas$planned_power),
      exact_plan_power = range(jas$planned_power[jas$plan == 'exact']), score_plan_power = range(jas$planned_power[jas$plan == 'score']), exact_plan_type1 = range(jas$planned_type1[jas$plan == 'exact']), score_plan_type1 = range(jas$planned_type1[jas$plan == 'score']),
      D_ratio = range(c(jas$D_ratio_null, jas$D_ratio_alt)), D_ratio_mean = mean(c(jas$D_ratio_null, jas$D_ratio_alt)), power_both = range(jas$power_both_endpoints)),
    by_rule = lapply(split(ja, ja$plan), function(x) { p <- x[x$rho_u > 0, ]; z <- x[x$rho_u == 0, ]
      list(above0_endpoints = nrow(p), above0_supports = sum(p$supports_plan), above0_type1 = range(p$planned_type1), above0_power = range(p$planned_power), zero_endpoints = nrow(z), zero_supports = sum(z$supports_plan), zero_type1 = range(z$planned_type1), zero_power = range(z$planned_power)) }),
    independent_fixed_count = SV$singleClaim$n0,
    rho_u_0 = list(endpoints = nrow(ja0), supports = sum(ja0$supports_plan), planned_type1 = range(ja0$planned_type1), planned_power = range(ja0$planned_power), D_ratio = range(c(ja0$D_ratio_null, ja0$D_ratio_alt)), sd_units = range(ja0$sd_units_power), mean_units = range(ja0$mean_units_power)),
    default_mix = lapply(split(ja[ja$rho_mix_planned == 0.25, ], ja$rho_u[ja$rho_mix_planned == 0.25]), function(x) list(parts = unique(x$parts), units = unique(x$units_planned), planned_power = range(x$planned_power), planned_type1 = range(x$planned_type1))),
    too_low = list(endpoints = nrow(jx), planned_power = range(jx$planned_power), planned_type1 = range(jx$planned_type1), D_ratio = range(c(jx$D_ratio_null, jx$D_ratio_alt)),
      by_case = lapply(split(jx, paste0('entered_', jx$rho_mix_planned, '_true_', jx$rho_mix_true)), function(x) list(planned_power = range(x$planned_power), D_ratio = range(c(x$D_ratio_null, x$D_ratio_alt))))),
    extension_rho_u_above_0 = lapply(c(At = 'At', Alogit = 'Alogit', B = 'B', D = 'D'), function(a) list(type1 = range(jas[[paste0(a, '_type1')]]), power = range(jas[[paste0(a, '_power')]])))),
  sawtooth = SAW,
  record_54_cells = REC,
  more_parts = if (is.null(first80)) NULL else list(first = first80, At_type1_at_larger = range(g$rate[g$analysis == 'At' & g$quantity == 'type1' & g$factor > 1]), At_type1_at_twice = range(g$rate[g$analysis == 'At' & g$quantity == 'type1' & g$factor == 2]),
    Alogit_type1_at_larger = range(g$rate[g$analysis == 'Alogit' & g$quantity == 'type1' & g$factor > 1]), mcse_type1_max = max(g$mcse[g$quantity == 'type1' & g$analysis != 'C']), mcse_power_max = max(g$mcse[g$quantity == 'power'])))
writeLines(jsonlite::toJSON(H, auto_unbox = TRUE, digits = 6, pretty = TRUE), file.path(dir, 'results', 'k-headline.json'))
cat('main cells', nrow(w), 'supporting the plan', sum(w$supports_plan), '| joint endpoint-cells as planned', nrow(ja), 'supporting', sum(ja$supports_plan), '\n'); print(aggregate(supports_plan ~ claim + mechanism + plan, w, sum))
cat('check of the simulation: largest |z|', max(abs(ck$z_exact)), 'over', nrow(ck), 'comparisons\n')
