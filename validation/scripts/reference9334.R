# SCOPE 93.37 against independent software: eleven method families (results/concordance.csv). SCOPE's values are those of
# results/browser.json (scripts/browser9334.js, readable build; the compressed build is asserted identical there). Tolerances were fixed
# before the comparison (logs/comparison-protocol.md). Also written: the Wilson operating characteristics and the simulation of the exact
# binomial designs (fixed seed), the reconciliation with pmsampsize, the kappaSize paper examples, the balanced-accuracy enumeration check
# and the R session.
# Run from the repository root:  Rscript validation/scripts/reference9334.R
library(jsonlite)
d <- 'validation'; b <- fromJSON(file.path(d,'results/browser.json'),simplifyVector=FALSE)[[1]]
stopifnot(identical(b$version, '93.370'))
rows <- list(); oc <- list(); mismatches <- list()
add <- function(family,scenario,scope,reference,unit,tolerance) {
 rows[[length(rows)+1]] <<- data.frame(family,scenario,scope,reference,unit,delta=scope-reference,tolerance,pass=abs(scope-reference)<=tolerance)
}
for(x in b$wilson){
 ref<-presize::prec_prop(x$p,conf.width=2*x$W,conf.level=.95,method='wilson')$n
 add('Wilson planning',sprintf('p=%.2f W=%.3f',x$p,x$W),x$n,ref,'continuous n',.0001)
 stopifnot(x$nInteger==ceiling(ref))
 n<-x$nInteger; z<-qnorm(.975); k<-0:n; pr<-dbinom(k,n,x$p)
 ci<-binom::binom.confint(k,n,methods='wilson'); coverage<-sum(pr[ci$lower<=x$p & ci$upper>=x$p]); assure<-sum(pr[(ci$upper-ci$lower)/2<=x$W+1e-12])
 oc[[length(oc)+1]]<-data.frame(family='Wilson',p=x$p,W=x$W,n=n,coverage=coverage,width_probability=assure)
}
for(x in b$binomial){
 at<-function(n){crit<-qbinom(1-x$alpha,n,x$p0)+1; c(c=crit,size=pbinom(crit-1,n,x$p0,lower.tail=FALSE),power=pbinom(crit-1,n,x$p1,lower.tail=FALSE))}
 grid<-t(vapply(1:20000,at,numeric(3))); n<-which(grid[,'power']>=x$power-1e-12)[1]
 id<-sprintf('p0=%.2f p1=%.2f power=%.1f',x$p0,x$p1,x$power)
 add('Exact binomial',id,x$result$n,n,'integer n',0)
 stopifnot(abs(x$result$power-grid[n,'power'])<1e-9,abs(x$result$size-grid[n,'size'])<1e-9,all(grid[seq_len(n-1),'power']<x$power))
}
# Reader-study power: RJafroc implements the Hillis approximation, so SCOPE was evaluated with powerMethod = 'hillis' (asserted)
for(x in b$mrmc){p<-x$p; stopifnot(identical(p$powerMethod,'hillis'))
 ref<-RJafroc::SsPowerGivenJKOrVarCom(J=p$J,K=x$n,KStar=x$c,effectSize=p$delta,VarTR=p$sigma2_TR,Cov1=p$rho_1*p$sigma2_eps,Cov2=p$rho_2*p$sigma2_eps,Cov3=p$rho_3*p$sigma2_eps,Var=p$sigma2_eps,alpha=p$alpha2)$powerRRRC
 add('OR-Hillis power',sprintf('J=%d N=%d',p$J,x$n),x$result$power,ref,'probability',1e-7)
}
for(x in b$riley){a<-x$a
 literal<-pmsampsize::pmsampsize(type='s',nagrsquared=a$R2nag,parameters=a$p,rate=a$rate,timepoint=a$T,meanfup=a$meanFU)$sample_size
 e<-a$rate*a$meanFU; R2<-a$R2nag*(1-exp(2*(e*log(e)-e)))
 matched<-pmsampsize::pmsampsize(type='s',csrsquared=R2,parameters=a$p,rate=a$rate,timepoint=a$T,meanfup=a$meanFU)$sample_size
 # Direct evaluation of Riley 2019 eq 28 (precision of the overall risk), without SCOPE's algebraic inverse.
 risk<-1-exp(-a$rate*a$T); nn<-1:20000
 low<-1-exp(-(a$rate-qnorm(.975)*sqrt(a$rate/(nn*a$meanFU)))*a$T)
 high<-1-exp(-(a$rate+qnorm(.975)*sqrt(a$rate/(nn*a$meanFU)))*a$T)
 riskN<-which(pmax(risk-low,high-risk)<=.05)[1]; ref<-max(matched,riskN)
 id<-sprintf('parameters=%d R2Nag=%.2f',a$p,a$R2nag)
 mismatches[[length(mismatches)+1]]<-data.frame(scenario=id,scope=ceiling(x$result$nRiley),package_literal=literal,package_exact_R2=matched,riskN,matched_reference=ref)
 add('Riley development',id,ceiling(x$result$nRiley),ref,'integer n',0)
}
for(x in b$tprec){nn<-2:20000; nr<-nn[which(qt(.975,nn-1)*x$sd/sqrt(nn)<=x$W)[1]];add('t mean precision',sprintf('sd=%g W=%g',x$sd,x$W),x$n,nr,'integer n',0)}
for(x in b$tdrift){nr<-ceiling(power.t.test(delta=x$D,sd=x$sd,sig.level=.05,power=.8,type='one.sample',alternative='two.sided',strict=TRUE)$n);add('t drift detection',sprintf('sd=%g D=%g',x$sd,x$D),x$n,nr,'integer n',0)}
# PowerTOST's paired design uses SE = CV * sqrt(2/n). SCOPE's sd is the SD of the paired differences, so CV = sd/sqrt(2) gives SE = sd/sqrt(n).
tostLiteral <- list()
for(x in b$tost){pr<-PowerTOST::power.TOST(alpha=x$alpha,logscale=FALSE,theta1=-x$D,theta2=x$D,theta0=x$mu,CV=x$sd/sqrt(2),n=x$n,design='paired',method='exact');add('TOST mean equivalence',sprintf('n=%d mu=%g',x$n,x$mu),x$power,pr,'probability',1e-6)
 tostLiteral[[length(tostLiteral)+1]] <- data.frame(n=x$n, mu=x$mu, scope=x$power, powertost_matched=pr, powertost_same_number_as_one_measurement_sd=PowerTOST::power.TOST(alpha=x$alpha,logscale=FALSE,theta1=-x$D,theta2=x$D,theta0=x$mu,CV=x$sd,n=x$n,design='paired',method='exact'))}
for(x in b$monitoring){v<-if(x$method=='CUSUM') spc::xcusum.arl(.5,4,x$mu,sided='one',r=80) else spc::xewma.arl(.2,2.7,x$mu,sided='two',r=80);add(paste(x$method,'ARL'),sprintf('mu=%g',x$mu),x$arl,v,'observations',1e-5)}

# Balanced accuracy, FDA-style: the Farrington-Manning score test of H0: p1 - p2 <= d0 with p1 = Se (reference positives), p2 = 1 - Sp
# (reference negatives), d0 = Se + Sp - 1 - 2 Delta. (a) The large-sample count against gsDesign::nBinomial. (b) The enumerated design
# against an enumeration written from the definition of the test: the restricted maximum-likelihood estimates by bisection of the score
# (SCOPE uses the closed-form root), every table summed (SCOPE sums within 7 SD of each mean), every allocation scanned from the smallest.
fm_restricted_p2 <- function(x1, n1, x2, n2, d0) {
  lo <- rep(max(0, -d0), length(x1)) + 1e-12; hi <- rep(min(1, 1 - d0), length(x1)) - 1e-12
  score <- function(p2) x1 / (p2 + d0) - (n1 - x1) / (1 - p2 - d0) + x2 / p2 - (n2 - x2) / (1 - p2)
  for (i in 1:70) { mid <- (lo + hi) / 2; up <- score(mid) > 0; lo[up] <- mid[up]; hi[!up] <- mid[!up] }
  (lo + hi) / 2
}
fm_reject <- function(x1, n1, x2, n2, d0, alpha) {
  p2 <- fm_restricted_p2(x1, n1, x2, n2, d0); p1 <- p2 + d0
  z <- (x1 / n1 - x2 / n2 - d0) / sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)
  r <- z > qnorm(1 - alpha); r[!is.finite(r)] <- FALSE; r
}
region <- function(n1, n2, d0, alpha) { g <- expand.grid(x1 = 0:n1, x2 = 0:n2); matrix(fm_reject(g$x1, n1, g$x2, n2, d0, alpha), n1 + 1, n2 + 1) }
prob <- function(R, n1, n2, p1, p2) sum(outer(dbinom(0:n1, n1, p1), dbinom(0:n2, n2, p2)) * R)
ba <- list()
for (x in b$ba) {
  p1 <- x$Se; p2 <- 1 - x$Sp; d0 <- x$Se + x$Sp - 1 - 2 * x$Delta; a <- 1; bb <- x$ratio; id <- sprintf('Se=%.2f Sp=%.2f margin=%.2f power=%.2f classes=%d', x$Se, x$Sp, x$Delta, x$power, x$classes)
  ls <- gsDesign::nBinomial(p1 = p1, p2 = p2, alpha = x$alpha, beta = 1 - x$power, delta0 = d0, ratio = bb, sided = 1, scale = 'Difference')
  add('Balanced accuracy, large-sample count', id, x$nStart, ls, 'continuous n', 1e-4)
  mMax <- ceiling(1.15 * ls / (a + bb)) + 12
  pw <- vapply(1:mMax, function(m) prob(region(a * m, bb * m, d0, x$alpha), a * m, bb * m, p1, p2), 1)
  m <- which(pw >= x$power)[1]; stopifnot(!is.na(m), m + 10 <= mMax)
  R <- region(a * m, bb * m, d0, x$alpha); g <- seq(max(0, -d0) + 1e-6, min(1, 1 - d0) - 1e-6, length.out = 2001)
  sz <- vapply(g, function(q) prob(R, a * m, bb * m, q + d0, q), 1)
  add('Balanced accuracy, enumerated design', id, x$exact$n, (a + bb) * m, 'integer n', 0)
  ba[[length(ba)+1]] <- data.frame(scenario = id, alpha = x$alpha, target = x$power, large_sample_scope = x$nStart, large_sample_gsDesign = ls,
    n_scope = x$exact$n, n1_scope = x$exact$n1, n2_scope = x$exact$n2, n_R = (a + bb) * m, n1_R = a * m, n2_R = bb * m,
    power_scope = x$exact$power, power_R = pw[m], power_prev_scope = x$exact$powerPrev, power_prev_R = pw[m - 1], max_power_below_R = max(pw[seq_len(m - 1)]),
    min_power_next10_scope = x$exact$powerMinNext, min_power_next10_R = min(pw[(m + 1):(m + 10)]), max_null_rejection_scope = x$exact$size, max_null_rejection_R = max(sz), at_p2_R = g[which.max(sz)],
    large_sample_allocation = (a + bb) * ceiling(ls / (a + bb) - 1e-9), power_at_large_sample_allocation_R = pw[ceiling(ls / (a + bb) - 1e-9)])
  stopifnot(x$exact$n1 == a * m, x$exact$n2 == bb * m, abs(x$exact$power - pw[m]) < 1e-9, abs(x$exact$powerPrev - pw[m - 1]) < 1e-9, max(pw[seq_len(m - 1)]) < x$power,
            abs(x$exact$powerMinNext - min(pw[(m + 1):(m + 10)])) < 1e-9, abs(x$exact$size - max(sz)) < 5e-4)
  cat(sprintf('balanced accuracy %s: large-sample %.6f (gsDesign %.6f); enumerated %d + %d (R %d + %d), power %.6f (R %.6f), largest null rejection %.5f (R %.5f)\n', id, x$nStart, ls, x$exact$n1, x$exact$n2, a * m, bb * m, x$exact$power, pw[m], x$exact$size, max(sz)))
}
write.csv(do.call(rbind, ba), file.path(d,'results/ba-enumeration-check.csv'), row.names=FALSE)
write.csv(do.call(rbind,mismatches),file.path(d,'results/riley-reconciliation.csv'),row.names=FALSE)
write.csv(do.call(rbind,tostLiteral),file.path(d,'results/tost-convention.csv'),row.names=FALSE)

r<-do.call(rbind,rows)
# #653: the 24 comparisons with the sizing code of iMRMC (scripts/imrmc653.R, scripts/compare653.R; logs/comparison-protocol-653.md) stay in the file
r<-rbind(r,read.csv(file.path(d,'results/concordance-imrmc.csv'))[,names(r)])
write.csv(r,file.path(d,'results/concordance.csv'),row.names=FALSE);write.csv(do.call(rbind,oc),file.path(d,'results/wilson-oc.csv'),row.names=FALSE)
# Independent assessment of the exact binomial designs, with fresh streams unrelated to SCOPE's deterministic search.
set.seed(20261118); sims<-list();B<-100000
for(x in b$binomial){n<-x$result$n;c<-x$result$c
 for(isNull in c(TRUE,FALSE)){p<-if(isNull)x$p0 else x$p1;k<-sum(rbinom(B,n,p)>=c);ph<-k/B;ci<-binom::binom.confint(k,B,methods='wilson');exact<-pbinom(c-1,n,p,lower.tail=FALSE)
 sims[[length(sims)+1]]<-data.frame(p0=x$p0,p1=x$p1,target=x$power,n=n,c=c,condition=if(isNull)'null' else 'alternative',B=B,successes=k,estimate=ph,mcse=sqrt(ph*(1-ph)/B),lower=ci$lower,upper=ci$upper,exact=exact)
 }}
write.csv(do.call(rbind,sims),file.path(d,'results/binomial-simulation.csv'),row.names=FALSE)
# The paper examples of Rotondi & Donner 2012 through kappaSize (an identity check of the comparator).
k<-data.frame(kappa=.44,lower=c(.39,.34),upper=c(.49,.54),n=sapply(c(.05,.1),function(w) kappaSize::CI3Cats(.44,.44-w,.44+w,c(.11,.70,.19),raters=3)$n));stopifnot(identical(as.numeric(k$n),c(696,171)));write.csv(k,file.path(d,'results/kappa-paper-examples.csv'),row.names=FALSE)
pk <- c('presize','binom','RJafroc','MRMCaov','pmsampsize','pmvalsampsize','kappaSize','irrCAC','irr','PowerTOST','SimplyAgree','spc','spcadjust','pROC','PRROC','gsDesign','geepack','sandwich','mvtnorm','survival','ggplot2','patchwork','jsonlite')
sink(file.path(d,'results/R-session.txt'));print(sessionInfo());cat('\nPackage versions (installed)\n');for(p in pk)cat(p,if(requireNamespace(p,quietly=TRUE)) packageDescription(p)$Version else 'not installed','\n');sink()
fam <- aggregate(cbind(n=1, pass=as.integer(r$pass)) ~ family, data=r, FUN=sum); fam$largest_abs_difference <- sapply(fam$family, function(f) max(abs(r$delta[r$family==f])))
print(r); print(fam, digits=4); stopifnot(all(r$pass))
cat(sprintf('PASS: %d of %d comparisons with independent software within tolerance, in %d families; exact binomial designs confirmed as the first passing count\n', sum(r$pass), nrow(r), nrow(fam)))
