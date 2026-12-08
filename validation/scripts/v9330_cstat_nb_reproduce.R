# SCOPE 93.37: Riley 2021 eq 11 (C statistic, Newcombe standard error) and eq 13 (standardized net benefit). Four values per example: the
# value printed in the paper, pmvalsampsize 0.1.0, an R evaluation of the two formulas (with the package's rounding and with unrounded
# values), and SCOPE's own functions read from the page (results/browser.json: scope_page at z = 1.959964 and an unrounded standard error,
# as the page computes; scope_matched at the source's z = 1.96 and standard error 0.051).
# Run from the repository root:  Rscript validation/scripts/v9330_cstat_nb_reproduce.R
suppressMessages({library(pmvalsampsize); library(jsonlite)})
S <- fromJSON('validation/results/browser.json', simplifyVector=FALSE); stopifnot(identical(S[[1]]$version, '93.370'), identical(toJSON(S[[1]][c('cstat','nb')]), toJSON(S[[2]][c('cstat','nb')])))
z <- qnorm(0.975)
seC2 <- function(C, n, phi) C*(1-C)*(1 + (n/2-1)*(1-C)/(2-C) + (n/2-1)*C/(1+C))/(as.numeric(n)^2*phi*(1-phi))
nC_exact <- function(C, phi, width, zz=z){ n <- 2; while(2*zz*sqrt(seC2(C,n,phi)) > width) n <- n+1; n }
nC_pkg <- function(C, phi, width){ size <- 1:1e6; w <- 2*1.96*sqrt(seC2(C,size,phi)); size[which(w <= width)[1]] }
nb_var <- function(se, sp, phi, pt){ w <- (1-phi)/phi*pt/(1-pt); se*(1-se)/phi + w*w*sp*(1-sp)/(1-phi) + w*w*(1-sp)^2/(phi*(1-phi)) }
nNB_pkg <- function(se, sp, phi, pt, width=0.2){ s <- 0; wd <- 0; while(wd < width){ s <- s + 1e-4; wd <- 2*1.96*s }; s <- round(s,3); ceiling(nb_var(se,sp,phi,pt)/s^2) }
nNB_exact <- function(se, sp, phi, pt, width=0.2){ s <- width/(2*z); ceiling(nb_var(se,sp,phi,pt)/s^2) }
cases <- data.frame(src=c("Riley 2021 §3.3.1","Riley 2021 §3.3.1","Riley 2021 §4.3","Riley 2021 §4.3","Riley 2021 §4.3"),
  C=c(0.70,0.80,0.80,0.75,0.85), phi=c(0.10,0.50,0.018,0.018,0.018), width=0.1, published=c(1154,302,4252,5125,3271))
cases$pkg_function <- mapply(nC_pkg, cases$C, cases$phi, cases$width)
cases$pmvalsampsize <- mapply(function(C,phi) { r <- suppressWarnings(pmvalsampsize(type="b", prevalence=phi, cstatistic=C, lpcstat=NA, lpnormal=c(-2,0.5), cstatciwidth=0.1)); as.numeric(r$results_table[3,1]) }, cases$C, cases$phi)
cases$exact_z1.959964 <- mapply(nC_exact, cases$C, cases$phi, cases$width)
cases$scope_page <- sapply(S[[1]]$cstat, function(x) x$page); cases$scope_matched <- sapply(S[[1]]$cstat, function(x) x$matched)
stopifnot(all(sapply(S[[1]]$cstat, function(x) x$C) == cases$C), all(sapply(S[[1]]$cstat, function(x) x$phi) == cases$phi))
print(cases)
nb <- data.frame(src=c("Riley 2021 §3.4.1 (Marsh)","Riley 2021 §4.4 (Pavlou)"), se=c(0.60,0.53), sp=c(0.88,0.96), phi=c(0.72,0.018), pt=c(0.80,0.08), width=0.2, published=c(546,6443))
nb$pkg_function <- mapply(nNB_pkg, nb$se, nb$sp, nb$phi, nb$pt)
nb$pmvalsampsize <- mapply(function(se,sp,phi,pt){ r <- suppressWarnings(pmvalsampsize(type="b", prevalence=phi, cstatistic=0.75, lpnormal=c(-2,0.5), sensitivity=se, specificity=sp, threshold=pt)); as.numeric(r$results_table[4,1]) }, nb$se, nb$sp, nb$phi, nb$pt)
nb$exact_SE <- mapply(nNB_exact, nb$se, nb$sp, nb$phi, nb$pt)
nb$exact_SE_value <- 0.2/(2*z)
nb$sNB <- with(nb, (se*phi - (1-sp)*(1-phi)*pt/(1-pt))/phi)
nb$scope_page <- sapply(S[[1]]$nb, function(x) x$page); nb$scope_matched <- sapply(S[[1]]$nb, function(x) x$matched)
stopifnot(all(sapply(S[[1]]$nb, function(x) x$se) == nb$se))
print(nb)
stopifnot(all(cases$scope_matched == cases$published), all(cases$scope_matched == cases$pmvalsampsize), all(cases$scope_page == cases$exact_z1.959964), all(nb$scope_matched == nb$published), all(nb$scope_matched == nb$pmvalsampsize), all(nb$scope_page == nb$exact_SE))
cat(sprintf('C statistic: SCOPE at z = 1.96 equals the paper and the package in %d of %d; the page (z = 1.959964) gives %s\n', sum(cases$scope_matched == cases$published), nrow(cases), paste(cases$scope_page, collapse=', ')))
cat(sprintf('Net benefit: SCOPE at a standard error of 0.051 equals the paper and the package in %d of %d; the page (unrounded standard error) gives %s\n', sum(nb$scope_matched == nb$published), nrow(nb), paste(nb$scope_page, collapse=', ')))
R <- "validation/results/"
write.csv(cases, paste0(R,"v9330-cstat-reproduction.csv"), row.names=FALSE)
write.csv(nb, paste0(R,"v9330-netbenefit-reproduction.csv"), row.names=FALSE)
