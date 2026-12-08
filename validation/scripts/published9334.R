# SCOPE 93.37 against published results: one row per value printed in the paper that introduced a method, or returned by that paper's own
# program for the same design (results/published.csv), and the tally of identical, near and not reproduced values
# (results/published-tally.csv). SCOPE's values are those of results/browser.json and results/browser9334c.json (readable build; the
# compressed build is asserted identical). Rules (logs/comparison-protocol.md): "identical" = the printed whole number, or the printed
# decimals after rounding SCOPE's unrounded value as the source does; "within k" = differs by k because the source rounds an intermediate
# value; "not reproduced" otherwise. scope = what the page returns for the inputs of the source ("setting" names a page option that the
# source's method requires); scope_matched = the same SCOPE function evaluated at the source's rounded intermediate value, where one exists.
# Run from the repository root:  Rscript validation/scripts/published9334.R
library(jsonlite)
d <- 'validation'; B <- fromJSON(file.path(d,'results/browser.json'),simplifyVector=FALSE)
b <- B[[1]]; m <- B[[2]]; stopifnot(identical(b$version,'93.370'), identical(m$version,'93.370'))
C9 <- fromJSON(file.path(d,'results/browser9334c.json'),simplifyVector=FALSE); c1 <- C9[[1]]; stopifnot(identical(c1$version,'93.370'))
keys <- c('hs','hsExact','hsT3','hsFixed','hsFixedCases','hsT3fc','hsNested','rileyPub','oe','cstat','nb','kappa')
stopifnot(identical(toJSON(b[keys]), toJSON(m[keys])), identical(toJSON(c1[c('archerExamples','rileyPart1')]), toJSON(C9[[2]][c('archerExamples','rileyPart1')])))
rows <- list()
add <- function(family, source, scenario, printed, package, scope, scope_matched=NA, scope_default=NA, unit, setting='page defaults', printed_in_paper=TRUE, status, status_matched=status, note='') {
  rows[[length(rows)+1]] <<- data.frame(family, source, scenario, printed, package, scope, scope_matched, scope_default, unit, setting, printed_in_paper, status, status_matched, note, stringsAsFactors=FALSE) }
cmp <- function(scope, ref) if (is.na(scope)) 'not reproduced' else if (scope == ref) 'identical' else sprintf('within %g', abs(scope - ref))
nOf <- function(res) if (identical(res$status,'ok')) res$N_cases else NA

# ---- Hillis & Schartz 2018: random readers and cases (their program implements the Hillis approximation) ----
pubA <- c(NA,361,213,170,148,134,125,119); pubB <- c(971,335,221,172,145,127,115,106)
for (i in seq_along(b$hs)) { x <- b$hs[[i]]; e <- b$hsExact[[i]]; stopifnot(x$J == e$J, x$set == e$set); J <- x$J
  pub <- if (x$set=='A') pubA[J-2] else pubB[J-2]; fig <- if (x$set=='A') 'Figure 9 (Van Dyke pilot values)' else 'Figure 16 (conjectured inputs)'
  if (is.na(pub)) add('Reader study, random readers and cases', paste('Hillis & Schartz 2018,', fig), sprintf('%d readers', J), NA, NA, NA, NA, NA, 'cases', 'Hillis approximation', TRUE, 'both report no solution', 'both report no solution',
        sprintf('program: no solution up to 2,000 cases; SCOPE: no case count reaches the target (highest possible power %.3f)', x$res$bestPossiblePower))
  else add('Reader study, random readers and cases', paste('Hillis & Schartz 2018,', fig), sprintf('%d readers', J), pub, NA, nOf(x$res), NA, nOf(e$res), 'cases', 'Hillis approximation selected', TRUE, cmp(nOf(x$res), pub), cmp(nOf(x$res), pub),
        sprintf('page default (exact power of the planned analysis): %s', format(nOf(e$res), big.mark=','))) }
t3 <- b$hsT3
add('Reader study, random readers and cases', 'Hillis & Schartz 2018, Table 3', '7 readers, 148 cases: noncentrality', 8.439, NA, t3$lambda, NA, NA, 'noncentrality', 'Hillis approximation selected', TRUE, if (round(t3$lambda,3)==8.439) 'identical' else 'not reproduced')
add('Reader study, random readers and cases', 'Hillis & Schartz 2018, Table 3', '7 readers, 148 cases: denominator df', 29.140, NA, t3$ddf, NA, NA, 'degrees of freedom', 'Hillis approximation selected', TRUE, if (round(t3$ddf,3)==29.140) 'identical' else 'not reproduced')
add('Reader study, random readers and cases', 'Hillis & Schartz 2018, Table 3', '7 readers, 148 cases: power', 0.802, NA, t3$power, NA, NA, 'probability', 'Hillis approximation selected', TRUE, if (round(t3$power,3)==0.802) 'identical' else 'not reproduced')
# ---- fixed readers (Figure 10), fixed cases (Figure 11, Table 3), reader-nested (Figure 15) ----
pub10 <- c(159,138,126,118,112,107,104,101)
for (i in seq_along(b$hsFixed)) { x <- b$hsFixed[[i]]; add('Reader study, fixed readers', 'Hillis & Schartz 2018, Figure 10', sprintf('%d readers', x$J), pub10[i], NA, nOf(x$res), NA, NA, 'cases', 'reader inference: fixed readers', TRUE, cmp(nOf(x$res), pub10[i])) }
pub11 <- c(NA,529,166,99,70,55,45,38)
for (i in seq_along(b$hsFixedCases)) { x <- b$hsFixedCases[[i]]
  if (is.na(pub11[i])) add('Reader study, fixed cases', 'Hillis & Schartz 2018, Figure 11', sprintf('%d readers', x$J), NA, NA, NA, NA, NA, 'cases', 'reader inference: fixed cases', TRUE, 'both report no solution', 'both report no solution',
        sprintf('SCOPE: no case count reaches the target (highest possible power %.3f)', x$res$bestPossiblePower))
  else add('Reader study, fixed cases', 'Hillis & Schartz 2018, Figure 11', sprintf('%d readers', x$J), pub11[i], NA, nOf(x$res), NA, NA, 'cases', 'reader inference: fixed cases', TRUE, cmp(nOf(x$res), pub11[i])) }
f3 <- b$hsT3fc
add('Reader study, fixed cases', 'Hillis & Schartz 2018, Table 3', '7 readers, 148 cases: noncentrality', 18.598, NA, f3$lambda, NA, NA, 'noncentrality', 'reader inference: fixed cases', TRUE, if (round(f3$lambda,3)==18.598) 'identical' else 'not reproduced')
add('Reader study, fixed cases', 'Hillis & Schartz 2018, Table 3', '7 readers, 148 cases: denominator df', 6, NA, f3$ddf, NA, NA, 'degrees of freedom', 'reader inference: fixed cases', TRUE, if (f3$ddf==6) 'identical' else 'not reproduced')
add('Reader study, fixed cases', 'Hillis & Schartz 2018, Table 3', '7 readers, 148 cases: power', 0.945, NA, f3$power, NA, NA, 'probability', 'reader inference: fixed cases', TRUE, if (round(f3$power,3)==0.945) 'identical' else 'not reproduced')
for (x in b$hsNested) if (!is.null(x$published)) add('Reader study, reader-nested', 'Hillis & Schartz 2018, Figure 15', sprintf('%d readers per modality', x$J), x$published, NA, if (identical(x$hillis$status,'ok')) x$hillis$N else NA, NA, if (identical(x$exact$status,'ok')) x$exact$N else NA, 'cases', 'reader-nested design', TRUE, 'not reproduced', 'not reproduced',
  sprintf('SCOPE: no case count reaches 0.80 (highest possible power %.3f); power at the printed count %.3f (noncentrality %.3f, denominator df %.2f)', x$hillis$best, x$atPublished$power, x$atPublished$lambda, x$atPublished$ddf))
# ---- Archer et al. 2021: the paper's worked examples (the paper prints rounded values; SCOPE's value is unrounded) ----
for (x in c1$archerExamples) { p <- x$paper; s <- x$scope
  dp <- nchar(sub('^[^.]*\\.?', '', format(p, scientific=FALSE, trim=TRUE))); whole <- (p == round(p))
  ok <- abs(round(s + 1e-9, dp) - p) < 1e-9 || (whole && ceiling(s - 1e-9) == p)
  add('Calibration and R2 of a continuous output', 'Archer et al. 2021', x$id, p, NA, s, NA, NA, if (grepl('MMOE\\(', x$id)) 'ratio' else 'participants', 'page defaults', TRUE, if (ok) 'identical' else 'not reproduced', note=if (whole && abs(s - p) > 1e-9) 'the paper rounds up to a whole number' else 'the paper rounds to the printed decimals') }
# ---- Riley et al.: development (time-to-event), O/E, C statistic, net benefit, continuous-outcome development ----
pubR <- c(5143,3429,4286); srcR <- c('Riley 2020, Example 2','Riley 2020, Example 2 (20 parameters)','Riley 2019 Part II, §5.2')
for (i in seq_along(b$rileyPub)) { x <- b$rileyPub[[i]]; pk <- pmsampsize::pmsampsize(type='s',csrsquared=x$R2cs,parameters=x$p,rate=x$rate,timepoint=x$T,meanfup=x$meanFU)$sample_size
  add('Prediction-model development, time-to-event', srcR[i], sprintf('p=%d R2CS=%.3f rate=%.3f T=%g', x$p, x$R2cs, x$rate, x$T), pubR[i], pk, ceiling(x$res$nRiley), NA, NA, 'participants', 'page defaults', TRUE, cmp(ceiling(x$res$nRiley), pubR[i])) }
pubOE <- c(385,294,3461,909)
for (i in 1:4) { x <- b$oe[[i]]; pk <- suppressMessages(pmvalsampsize::pmvalsampsize(type='b',prevalence=x$pi,oeciwidth=x$width,lpnormal=c(0,1),cstatistic=0.7))$results_table[1,1]; sc <- ceiling(x$events/x$pi - 1e-9)
  sm <- ceiling(x$eventsMatched/x$pi - 1e-9)
  add('O/E ratio', 'Riley 2021, eq 5 examples', sprintf('prevalence=%g O/E CI width=%g', x$pi, x$width), pubOE[i], pk, sc, sm, NA, 'participants', 'page defaults', TRUE, cmp(sc, pubOE[i]), cmp(sm, pubOE[i]),
      if (sc != pubOE[i]) sprintf('the paper solves at a standard error of ln(O/E) rounded to %.3f, and pmvalsampsize 0.1.0 steps it; SCOPE uses the unrounded %.5f (scope_matched = the SCOPE function at the standard error printed in the paper)', x$sePaper, x$seUnrounded) else '') }
for (x in b$cstat) { pk <- suppressWarnings(as.numeric(pmvalsampsize::pmvalsampsize(type='b', prevalence=x$phi, cstatistic=x$C, lpcstat=NA, lpnormal=c(-2,0.5), cstatciwidth=x$width)$results_table[3,1]))
  add('C statistic', paste0(x$src, ', eq 11'), sprintf('C=%g outcome proportion=%g CI width=%g', x$C, x$phi, x$width), x$published, pk, x$page, x$matched, NA, 'participants', 'page defaults', TRUE, cmp(x$page, x$published), cmp(x$matched, x$published),
      if (x$page != x$published) 'the source uses z = 1.96; SCOPE uses z = 1.959964 (scope_matched = the SCOPE function at z = 1.96)' else '') }
for (x in b$nb) { pk <- suppressWarnings(as.numeric(pmvalsampsize::pmvalsampsize(type='b', prevalence=x$phi, cstatistic=0.75, lpnormal=c(-2,0.5), sensitivity=x$se, specificity=x$sp, threshold=x$pt)$results_table[4,1]))
  add('Net benefit', paste0(x$src, ', eq 13'), sprintf('Se=%g Sp=%g outcome proportion=%g threshold=%g CI width=%g', x$se, x$sp, x$phi, x$pt, x$width), x$published, pk, x$page, x$matched, NA, 'participants', 'page defaults', TRUE, cmp(x$page, x$published), cmp(x$matched, x$published),
      if (x$page != x$published) 'the source rounds the standard error to 0.051; SCOPE uses 0.2/(2 x 1.959964) = 0.05102 (scope_matched = the SCOPE function at a standard error of 0.051)' else '') }
pubP1 <- list(c(206,181,264), c(918,401,259)); srcP1 <- c('Riley 2019 Part I, §2.3 to §3.1 (blood pressure)', 'Riley 2019 Part I, §4 (lung function)')
for (i in 1:2) { x <- c1$rileyPart1[[i]]; v <- c(x$res$n_i, x$res$n_ii, x$res$n_iii); nm <- c('(i) shrinkage','(ii) optimism','(iii) residual SD')
  for (j in 1:3) add('Continuous-outcome development', srcP1[i], sprintf('p=%d R2adj=%g: criterion %s', x$p, x$R2adj, nm[j]), pubP1[[i]][j], NA, v[j], NA, NA, 'participants', 'page defaults', TRUE, cmp(v[j], pubP1[[i]][j])) }
# ---- Rotondi & Donner 2012 through kappaSize 1.2: power (Power*Cats) and lower-limit (CI*Cats, one-sided alpha 0.025) components ----
f <- function(K, kind) switch(paste0(kind,K), CI2=kappaSize::CIBinary, CI3=kappaSize::CI3Cats, CI4=kappaSize::CI4Cats, CI5=kappaSize::CI5Cats, P2=kappaSize::PowerBinary, P3=kappaSize::Power3Cats, P4=kappaSize::Power4Cats, P5=kappaSize::Power5Cats)
printedCI <- c(696, 171, 295, 76, NA, NA)   # lower-limit counts printed in the paper (its Tables 2 and 4); the other values are outputs of its program
for (i in seq_along(b$kappa)) { x <- b$kappa[[i]]; p <- unlist(x$p); K <- length(p); pp <- if (K==2) p[1] else p
  pw <- f(K,'P')(x$k0,x$kw,pp,x$J,alpha=.05,power=.8)$N; ci <- f(K,'CI')(x$kw,x$k0,NA,pp,x$J,alpha=.025)$n
  id <- sprintf('kappa=%.2f kappa0=%.2f raters=%d categories=%d', x$kw, x$k0, x$J, K)
  add('Agreement among raters', 'kappaSize 1.2 (program of Rotondi & Donner 2012)', paste(id, 'power component'), NA, ceiling(pw), x$res$N_pwr_component, NA, NA, 'subjects', 'page defaults', FALSE, cmp(x$res$N_pwr_component, ceiling(pw)))
  add('Agreement among raters', if (is.na(printedCI[i])) 'kappaSize 1.2 (program of Rotondi & Donner 2012)' else 'Rotondi & Donner 2012 (and kappaSize 1.2)', paste(id, 'lower-limit component'), printedCI[i], ci, x$res$N_CI_component, NA, NA, 'subjects', 'page defaults', !is.na(printedCI[i]),
      cmp(x$res$N_CI_component, if (is.na(printedCI[i])) ci else printedCI[i])); stopifnot(x$res$N_CI_component == ci) }
r <- do.call(rbind, rows)
r$counted <- r$status != 'both report no solution'
cls <- function(s) ifelse(s == 'identical', 'identical', ifelse(grepl('^within', s), 'within 1 to 8', ifelse(s == 'not reproduced', 'not reproduced', 'no solution in both')))
r$class_page <- cls(r$status); r$class_matched <- cls(r$status_matched)
write.csv(r, file.path(d,'results/published.csv'), row.names=FALSE)
k <- r[r$counted, ]
tally <- function(x, label) data.frame(set=label, values=nrow(x), identical_page=sum(x$class_page=='identical'), within_1_to_8_page=sum(x$class_page=='within 1 to 8'), not_reproduced_page=sum(x$class_page=='not reproduced'),
  identical_matched=sum(x$class_matched=='identical'), within_1_to_8_matched=sum(x$class_matched=='within 1 to 8'), not_reproduced_matched=sum(x$class_matched=='not reproduced'))
tl <- rbind(tally(k, 'all values (printed in a source paper, or returned by its program)'), tally(k[k$printed_in_paper, ], 'values printed in a source paper'), tally(k[!k$printed_in_paper, ], 'values returned by the program of a source paper (kappaSize)'),
            do.call(rbind, lapply(unique(k$family), function(fm) tally(k[k$family==fm, ], paste('family:', fm)))))
write.csv(tl, file.path(d,'results/published-tally.csv'), row.names=FALSE)
op <- options(width=250); print(r[, c('family','scenario','printed','package','scope','scope_matched','scope_default','status','status_matched')], row.names=FALSE); print(tl, row.names=FALSE)
cat('\nRows that are not identical under the page conventions:\n'); print(k[k$class_page != 'identical', c('source','scenario','printed','package','scope','scope_matched','status','note')], row.names=FALSE); options(op)
stopifnot(max(abs(k$scope[grepl('^within', k$status)] - k$printed[grepl('^within', k$status)])) <= 8, sum(k$class_page=='not reproduced') == 4, all(k$family[k$class_page=='not reproduced'] == 'Reader study, reader-nested'))
cat(sprintf('\nPublished results: %d values; page conventions: %d identical, %d within 1 to 8, %d not reproduced; with the rounding of the source matched: %d identical, %d within 1 to 8, %d not reproduced. The readable and the compressed build are identical.\n',
  nrow(k), tl$identical_page[1], tl$within_1_to_8_page[1], tl$not_reproduced_page[1], tl$identical_matched[1], tl$within_1_to_8_matched[1], tl$not_reproduced_matched[1]))
