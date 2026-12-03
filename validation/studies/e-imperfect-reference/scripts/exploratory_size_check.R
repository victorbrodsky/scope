# Validation study (e), EXPLORATORY (added after the main results were seen; not part of the prespecified criteria).
# In design F9 (five classes, exact rule) the simulated type I errors of the specificity tests of classes 1 and 5 were 0.0050 and 0.0050,
# above the attained sizes SCOPE states (0.0044 and 0.0045) by 3.1 and 2.3 Monte Carlo standard errors. With five classes no exact
# enumeration is feasible, so these cells, and the same cells of the Wilson design F6 for comparison, are simulated again with
# 1,000,000 studies each (Monte Carlo SE about 0.00007), new seeds 20261122 + 300 + i, the same data-generating mechanism and analysis
# as the main script (whose functions are read from scripts/sim_imperfect_reference.R, so there is one implementation).
# Run from the repository root:
#   Rscript validation/studies/e-imperfect-reference/scripts/exploratory_size_check.R
# Writes results/exploratory-size-check.csv.
suppressWarnings(suppressMessages(library(jsonlite)))
DIR <- "validation/studies/e-imperfect-reference"; RES <- file.path(DIR, "results")
src <- readLines(file.path(DIR, "scripts", "sim_imperfect_reference.R"))
a <- grep("^## -+ analysis \\(independent implementation\\)", src); b <- grep("^## -+ data-generating mechanism", src); c2 <- grep("^mcse <- function", src)
eval(parse(text = src[a:(c2)]))                          # the analysis, the data-generating mechanism and mcse()
sv <- fromJSON(file.path(RES, "scope-values.json"), simplifyVector = FALSE)$designs
stopifnot(all(vapply(sv, function(g) identical(g$version, "93.360"), logical(1))))
pop_prevs <- function(g) { p <- g$design$popPrevs; K <- g$inputs$N; if (is.null(p)) rep(1 / K, K) else { p <- unlist(p); p / sum(p) } }
NBIG <- 1000000L; CHUNK <- 250000L; SEED <- 20261122L; i_seed <- 300L
cells <- list(list("F9", 1L, "Sp"), list("F9", 5L, "Sp"), list("F9", 1L, "Se"), list("F9", 5L, "Se"), list("F6", 1L, "Sp"), list("F6", 5L, "Sp"))
out <- list()
for (cc in cells) {
  id <- cc[[1]]; k <- cc[[2]]; ep <- cc[[3]]; g <- sv[[id]]; I <- g$inputs; K <- I$N; eps <- I$epsSe; pis <- pop_prevs(g); delta <- I$delta
  rule <- if (identical(I$rule, "exact")) "exact" else "wilson"; z <- qnorm(1 - I$alpha / K); n <- rep(g$seSpDesign$final$rows[[1]]$nPos, K)
  AI <- if (ep == "Se") ai_with_class(K, I$Se, k, I$Se - delta, 1 - I$Sp) else ai_with_class(K, I$Se, k, I$Se, 1 - (I$Sp - delta))
  tc <- kclass(pis, AI, even(K, 1 - eps)); p0 <- if (ep == "Se") I$Se - delta else I$Sp - delta
  i_seed <- i_seed + 1L; set.seed(SEED + i_seed); rej <- 0
  for (ch in seq_len(NBIG / CHUNK)) {
    X <- vapply(1:K, function(j) as.numeric(rbinom(CHUNK, n[j], tc$pT_given_R[j, k])), numeric(CHUNK))
    res <- corrected_weighted(X, n, pis, eps, k, z, rule); o <- if (ep == "Se") res$se else res$sp
    rej <- rej + sum(o$lo > p0)
  }
  p <- rej / NBIG; st <- g$seSpDesign$final$rows[[k]][[if (ep == "Se") "pos" else "neg"]]$size
  out[[length(out) + 1L]] <- data.frame(cell = id, rule = rule, class = k, endpoint = ep, quantity = "type1", level = I$alpha / K, scope_size = st, simulated = p, mcse = mcse(p, NBIG), n_sim = NBIG, seed = SEED + i_seed,
                                        z_vs_scope = (p - st) / mcse(p, NBIG), z_vs_level = (p - I$alpha / K) / mcse(p, NBIG), stringsAsFactors = FALSE)
  cat(sprintf("%s class %d %s (%s): simulated %.5f (MCSE %.5f), SCOPE %.5f, level %.5f\n", id, k, ep, rule, p, mcse(p, NBIG), st, I$alpha / K))
}
write.csv(do.call(rbind, out), file.path(RES, "exploratory-size-check.csv"), row.names = FALSE)
