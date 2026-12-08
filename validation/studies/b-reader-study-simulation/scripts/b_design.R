# Validation study (b), step 2: the design table. Applies the case-count rules of protocol section 2 with SCOPE's own values from the
# frozen build (SCOPE 93.37) at the calibrated components. Uses no simulated study outcome.
#   - page level (scripts/b_scope_page.js, minified build): the count the page plans when the inputs are typed into it, with the page's
#     own report of that count. This count, capped at 600, is the case count of the cell.
#   - function level (scripts/b_scope_predict.js, both builds): the count of the page's solver on the grid of even counts from 40 to 600
#     (it must equal the page's count), the smallest even count whose power reaches the target by a scan of every even count, and every
#     prediction at the cell's count for the alternative and the null components.
# Writes results/build-sha256.txt, results/page-plans-input.json, results/scope-page-plans-min.json, results/scope-function-level-*.json,
# results/design-cells.csv and results/design-table.md (the text of protocol section 7).
# The readable build is read at page level with the same input file (b_scope_page.js run on it; b_summarise.R compares the two builds).
# Run from the repository root: Rscript validation/studies/b-reader-study-simulation/scripts/b_design.R
suppressMessages({ library(MRMCaov); library(jsonlite) })
here <- "validation/studies/b-reader-study-simulation"; source(file.path(here, "scripts/b_lib.R"))
# the build under test: the frozen copies of the two calculator files, which must be the files of the freeze manifest
FREEZE <- "validation/freeze"; VERSION <- "93.370"; NMIN <- 40; NMAX <- 600; STEP <- 2
BUILDS <- c(min = file.path(FREEZE, "calculator-93.37/index.html"), src = file.path(FREEZE, "calculator-93.37/pathology-ai-sample-size-calculator.html"))
man <- read.delim(file.path(FREEZE, "manifest-v93.370.tsv"), comment.char = "#", header = FALSE, col.names = c("sha256", "bytes", "path"), stringsAsFactors = FALSE)
SHA <- setNames(unname(tools::sha256sum(BUILDS)), names(BUILDS)); stopifnot(SHA[["min"]] == man$sha256[man$path == "index.html"], SHA[["src"]] == man$sha256[man$path == "pathology-ai-sample-size-calculator.html"])
writeLines(c("# SHA-256 of the two builds of SCOPE 93.37 that this study measured: the frozen copies in freeze/calculator-93.37/, equal to freeze/manifest-v93.370.tsv", sprintf("%s  %s", SHA, basename(BUILDS))), file.path(here, "results/build-sha256.txt"))
cal <- read.csv(file.path(here, "results/calibration-components.csv"), stringsAsFactors = FALSE); JS <- c(4, 5, 6, 10)
comp <- function(sn, inf, J, hyp) { x <- cal[cal$structure == sn & cal$inference == inf & cal$hypothesis == hyp & (inf == "random" | cal$J == J), ]; stopifnot(nrow(x) == 1); x }
node <- function(script, build, inF, keep) { st <- system2("node", c(file.path(here, "scripts", script), build, inF, keep)); stopifnot(st == 0); fromJSON(keep, simplifyVector = FALSE) }
json_in <- function(rows, f = tempfile(fileext = ".json")) { writeLines(toJSON(rows, auto_unbox = TRUE, digits = NA, null = "null"), f); f }
predict <- function(rows, tag, b) { o <- node("b_scope_predict.js", BUILDS[[b]], json_in(rows), file.path(here, sprintf("results/scope-function-level-%s-%s.json", tag, b))); stopifnot(identical(o$version, VERSION), identical(o$default_method_radio, "exact"), identical(o$sha256, SHA[[b]])); o$rows }
row_of <- function(id, x, J, inf, N, delta, solve = NULL) { r <- list(id = id, J = J, sigma2_TR = if (inf == "random") x$sigma2_TR else 0, sigma2_eps = x$sigma2_eps, cov1 = x$cov1, cov2 = x$cov2, cov3 = x$cov3, c_pilot = x$c_pilot, N = N, delta = delta, inference = inf); if (!is.null(solve)) r$solve <- solve; r }
nn <- function(v) if (is.null(v)) NA else v
byid <- function(P, id) P[[which(sapply(P, function(z) z$id) == id)]]

# ---- the designs. Cells 1 to 20 keep this order: the seed of a cell is set by its position.
cells <- list()
for (inf in c("random", "fixed")) for (sn in names(structures)) for (J in JS) for (tg in c(0.80, if (J == 6) 0.50)) {
  id <- sprintf("%s-%s-J%d-p%02d", if (inf == "random") "M1" else "M2", sn, J, round(100 * tg))
  cells[[id]] <- list(id = id, model = if (inf == "random") "M1" else "M2", structure = sn, inference = inf, J = J, target = tg, sizing = if (inf == "random") "exact power (the default)" else "chi-square power (fixed readers)",
    method = "exact", x1 = comp(sn, inf, J, "alternative"), x0 = comp(sn, inf, J, "null")) }
stopifnot(identical(names(cells), c(outer(c("J4-p80", "J5-p80", "J6-p80", "J6-p50", "J10-p80"), c("M1-A-", "M1-B-", "M2-A-", "M2-B-"), function(a, b) paste0(b, a)))))

# ---- pass 1, page level: the plan of every design as the page gives it (minified build); random readers at 0.80 also with the Hillis approximation
plan_of <- function(id, k, method, target) list(id = id, J = k$J, inference = k$inference, method = method, target = target, delta = k$x1$d_true, sigma2_TR = if (k$inference == "random") k$x1$sigma2_TR else 0,
  sigma2_eps = k$x1$sigma2_eps, cov1 = k$x1$cov1, cov2 = k$x1$cov2, cov3 = k$x1$cov3, c_pilot = k$x1$c_pilot)
plans <- list(); for (k in cells) { plans[[k$id]] <- plan_of(k$id, k, "exact", k$target)
  if (k$inference == "random" && k$target == 0.80) { hid <- sub("-p80$", "-h80", k$id); plans[[hid]] <- plan_of(hid, k, "hillis", 0.80) } }
plansF <- json_in(unname(plans), file.path(here, "results/page-plans-input.json"))
pgF <- file.path(here, "results/scope-page-plans-min.json")   # B_REUSE_PAGE=1 keeps a finished reading of the page (the plans in it must be the plans asked for, the file read must be the frozen build)
pgo <- if (Sys.getenv("B_REUSE_PAGE") == "1" && file.exists(pgF)) fromJSON(pgF, simplifyVector = FALSE) else node("b_scope_page.js", BUILDS[["min"]], plansF, pgF)
stopifnot(identical(toJSON(lapply(pgo$plans, function(z) z$plan), auto_unbox = TRUE, digits = NA), toJSON(unname(plans), auto_unbox = TRUE, digits = NA)), all(sapply(pgo$plans, function(z) isTRUE(z$inputs_confirmed))), identical(pgo$sha256, SHA[["min"]]))
stopifnot(identical(pgo$opened$version, VERSION), identical(pgo$opened$readerPowerMethod_default, "exact"))
page <- function(id) { z <- byid(pgo$plans, id); a <- z$assistive; ck <- if (!is.null(a$exactCheck)) a$exactCheck else a$hillisCheck
  # the page reports its check of the count (exactCheck, or hillisCheck with the approximation selected) at the count it solved, N_solved,
  # and then lifts that count to whole cases per class (and to its minimum per class): N is the planned count, achieved the power there
  list(status = nn(z$status), N = nn(a$N_cases), N_solved = nn(a$N_cases_raw), achieved = nn(a$achievedPower), floor_binds = isTRUE(a$mrmc_floor_binds), check = if (!is.null(a$exactCheck)) "exactCheck" else if (!is.null(a$hillisCheck)) "hillisCheck" else NA,
    N_check = if (!is.null(a$exactCheck)) nn(ck$N_exact) else nn(ck$N), power_exact = if (!is.null(a$exactCheck)) nn(ck$powerExactAtN) else nn(ck$powerIntegratedAtN), power_hillis = nn(ck$powerHillisAtN), size = nn(ck$sizeAtN),
    N_hillis_solved = nn(ck$N_hillis), power_exact_below = nn(ck$powerExactBelow), alpha2 = nn(a$alphaTwoSided), selected = nn(z$radios$readerPowerMethod)) }
count_of <- function(pp) if (identical(pp$status, "ok") && is.finite(pp$N) && pp$N <= NMAX) list(N = pp$N, capped = FALSE) else list(N = NMAX, capped = TRUE)
for (id in names(cells)) { pp <- page(id); stopifnot(identical(pp$status, "ok")); cc <- count_of(pp); cells[[id]]$N <- cc$N; cells[[id]]$capped <- cc$capped; cells[[id]]$page <- pp; stopifnot(identical(pp$alpha2, 0.05)) }
# Hillis-sized cells: a count equal to the exact-plan count of the same design (as at the cap) is not simulated twice
for (sn in names(structures)) for (J in JS) { e <- cells[[sprintf("M1-%s-J%d-p80", sn, J)]]; hid <- sprintf("M1-%s-J%d-h80", sn, J); pp <- page(hid); cc <- count_of(pp); stopifnot(identical(pp$selected, "hillis"), identical(pp$status, "ok"))
  cells[[e$id]]$N_hillis_plan <- cc$N; cells[[e$id]]$N_hillis_page <- pp$N
  if (cc$N != e$N) { k <- e; k$id <- hid; k$N <- cc$N; k$capped <- cc$capped; k$sizing <- "Hillis approximation"; k$method <- "hillis"; k$page <- pp; k$N_hillis_plan <- cc$N; cells[[hid]] <- k } }

# ---- pass 2, function level (minified build): the page's solver and a scan of every even count, for the method that set the count
p1 <- predict(unname(lapply(cells, function(k) row_of(k$id, k$x1, k$J, k$inference, NMIN, k$x1$d_true, list(target = k$target, nMin = NMIN, nMax = NMAX, step = STEP)))), "solve", "min")
for (r in p1) { k <- cells[[r$id]]; h <- k$method == "hillis"
  k$N_solver <- nn(if (h) r$solver_hillis$N else r$solver_default$N); k$N_scan <- nn(if (h) r$N_scan_hillis else r$N_scan_default)
  stopifnot(identical(is.na(k$N_solver), k$capped), k$capped || k$N_solver == k$N)   # the page's solver on the grid gives the count the page plans
  cells[[r$id]] <- k }

# ---- pass 3, function level (both builds): every prediction at the fixed N: alternative and null components; one grid step below; random readers
# also from the closed-form components of Hillis (2018) at the cell's own N (pilot count = N), the sensitivity analysis of protocol section 2
rows <- list()
for (k in cells) { S <- structures[[k$structure]]
  rows[[paste0(k$id, "|alt")]] <- row_of(paste0(k$id, "|alt"), k$x1, k$J, k$inference, k$N, k$x1$d_true)
  rows[[paste0(k$id, "|below")]] <- row_of(paste0(k$id, "|below"), k$x1, k$J, k$inference, k$N - STEP, k$x1$d_true)
  rows[[paste0(k$id, "|null")]] <- row_of(paste0(k$id, "|null"), k$x0, k$J, k$inference, k$N, k$x1$d_true)   # the false-positive rate does not use delta; the power fields of this row are ignored
  if (k$inference == "random") { stopifnot(identical(k$page$N_check, k$page$N_solved)); rows[[paste0(k$id, "|solved")]] <- row_of(paste0(k$id, "|solved"), k$x1, k$J, k$inference, k$page$N_solved, k$x1$d_true) }   # the count at which the page reports its check
  if (!is.na(k$N_scan) && k$N_scan < k$N) rows[[paste0(k$id, "|scan")]] <- row_of(paste0(k$id, "|scan"), k$x1, k$J, k$inference, k$N_scan, k$x1$d_true)   # a smaller even count that already reaches the target
  if (k$inference == "random") for (hyp in c("alt", "null")) { xx <- if (hyp == "alt") k$x1 else k$x0
    an <- RMH_to_OR(n0 = k$N / 2, n1 = k$N / 2, b = 1, delta1 = xx$delta1, delta2 = xx$delta2, var_R = S$var_R, var_TR = S$var_TR, var_C = S$var_C, var_TC = S$var_TC, var_RC = S$var_RC, var_error = S$var_error)
    rows[[paste0(k$id, "|", hyp, "-analytic")]] <- list(id = paste0(k$id, "|", hyp, "-analytic"), J = k$J, sigma2_TR = an$var_TR, sigma2_eps = an$var_error, cov1 = an$cov1, cov2 = an$cov2, cov3 = an$cov3, c_pilot = k$N, N = k$N, delta = k$x1$d_true, inference = "random") } }
pm <- predict(unname(rows), "cells", "min"); ps <- predict(unname(rows), "cells", "src")
get <- function(P, id, f) nn(byid(P, id)[[f]])
num <- c("power_hillis", "power_exact", "size_exact", "scope_default", "scope_default_size", "power_fixed", "lambda", "ddf_hillis")
parity <- max(sapply(seq_along(pm), function(i) max(sapply(num, function(f) { a <- pm[[i]][[f]]; b <- ps[[i]][[f]]; if (is.null(a) || is.null(b)) 0 else abs(a - b) }))))
cat("largest difference between the minified and the readable build over all function-level predictions:", parity, "\n")
# the default power is the page's exact integral, to rounding error
for (r in pm) if (r$inference == "random") stopifnot(identical(r$scope_default_method, "exact"), abs(r$scope_default - r$power_exact) < 1e-12, abs(r$scope_default_size - r$size_exact) < 1e-12, abs(r$scope_default_power_hillis - r$power_hillis) < 1e-12)

# ---- the components must form a covariance: 1 - rho1 + (J - 1)(rho2 - rho3) >= 0 for a fully crossed design (protocol section 2)
psd <- function(x, J) 1 - x$cov1 / x$sigma2_eps + (J - 1) * (x$cov2 - x$cov3) / x$sigma2_eps
for (k in cells) stopifnot(psd(k$x1, k$J) > 0, psd(k$x0, k$J) > 0)
cat("covariance condition 1 - rho1 + (J - 1)(rho2 - rho3), smallest over all cells: alternative", min(sapply(cells, function(k) psd(k$x1, k$J))), "null", min(sapply(cells, function(k) psd(k$x0, k$J))), "\n")

# ---- the design file
out <- do.call(rbind, lapply(cells, function(k) { a <- paste0(k$id, "|alt"); n <- paste0(k$id, "|null"); rnd <- k$inference == "random"; pp <- k$page; h <- k$method == "hillis"
  pw <- if (rnd) get(pm, a, "power_exact") else get(pm, a, "power_fixed")
  # the page's values equal the function-level values: its check at the solved count, and the power it reports at the planned count
  sv <- paste0(k$id, "|solved")
  if (rnd) stopifnot(abs(pp$power_exact - get(pm, sv, "power_exact")) < 1e-9, abs(pp$power_hillis - get(pm, sv, "power_hillis")) < 1e-9, abs(pp$size - get(pm, sv, "size_exact")) < 1e-9, (pp$N - pp$N_solved) %in% c(0, 1))
  if (!k$capped) stopifnot(abs(pp$achieved - (if (!rnd) pw else if (h) get(pm, a, "power_hillis") else pw)) < 1e-9)
  data.frame(design_id = k$id, model = k$model, structure = k$structure, inference = k$inference, J = k$J, target_rule = k$target, sizing = k$sizing, N = k$N, capped_at_600 = k$capped,
    page_planned_count = pp$N, page_status = pp$status, page_minimum_binds = pp$floor_binds, page_solved_count = pp$N_solved, page_exact_power_at_solved_count = if (rnd) pp$power_exact else NA, page_hillis_at_solved_count = if (rnd) pp$power_hillis else NA,
    page_false_positive_rate_at_solved_count = if (rnd) pp$size else NA, page_power_at_planned_count = pp$achieved, N_solver_even_grid = k$N_solver, N_smallest_even_reaching_target = k$N_scan,
    N_exact_plan = if (rnd) cells[[sub("-h80$", "-p80", k$id)]]$N else NA, N_hillis_plan = if (rnd && k$target == 0.80) k$N_hillis_plan else NA,
    d_true = k$x1$d_true, c_pilot = k$x1$c_pilot, sigma2_TR = if (rnd) k$x1$sigma2_TR else NA, sigma2_eps = k$x1$sigma2_eps, cov1 = k$x1$cov1, cov2 = k$x1$cov2, cov3 = k$x1$cov3,
    scope_power = pw, scope_power_method = if (rnd) "exact power of the planned analysis" else "chi-square (fixed readers)", scope_power_hillis = if (rnd) get(pm, a, "power_hillis") else NA, scope_power_exact = if (rnd) get(pm, a, "power_exact") else NA,
    sizing_power_at_N = if (h) get(pm, a, "power_hillis") else pw, sizing_power_one_step_below = get(pm, paste0(k$id, "|below"), if (h) "power_hillis" else "scope_default"),
    sizing_power_at_smaller_count = if (!is.na(k$N_scan) && k$N_scan < k$N) get(pm, paste0(k$id, "|scan"), if (h) "power_hillis" else "scope_default") else NA, scope_ddf_hillis = if (rnd) get(pm, a, "ddf_hillis") else NA, scope_lambda = get(pm, a, "lambda"),
    scope_type1 = if (rnd) get(pm, n, "size_exact") else 0.05, scope_type1_source = if (rnd) "exact false-positive rate of the planned analysis (null components)" else "nominal level",
    sens_power_exact = if (rnd) get(pm, paste0(a, "-analytic"), "power_exact") else NA, sens_power_hillis = if (rnd) get(pm, paste0(a, "-analytic"), "power_hillis") else NA, sens_type1_exact = if (rnd) get(pm, paste0(n, "-analytic"), "size_exact") else NA,
    covariance_condition_alternative = psd(k$x1, k$J), covariance_condition_null = psd(k$x0, k$J), build_parity_max_abs_diff = parity, stringsAsFactors = FALSE) }))
rownames(out) <- NULL
write.csv(out, file.path(here, "results/design-cells.csv"), row.names = FALSE)
print(out[, c("design_id", "sizing", "N", "capped_at_600", "page_planned_count", "N_smallest_even_reaching_target", "scope_power", "scope_power_hillis", "sizing_power_one_step_below", "scope_type1", "sens_power_exact")], digits = 4)

# ---- the text of protocol section 7
f4 <- function(x) ifelse(is.na(x), "", formatC(x, format = "f", digits = 4)); e3 <- function(x) formatC(x, format = "e", digits = 3); big <- function(x) format(x, big.mark = ",", trim = TRUE)
cr <- cal[cal$inference == "random", ]; eq <- read.csv(file.path(here, "results/equivalence-with-mrmcaov.csv"))
low <- out[!out$capped_at_600 & !is.na(out$N_smallest_even_reaching_target) & out$N_smallest_even_reaching_target < out$N, ]
md <- c(sprintf("Produced on %s by `scripts/b_calibrate.R`, `scripts/b_equivalence.R` and `scripts/b_design.R`, before `scripts/b_simulate.R` was run. Both builds gave the same function-level predictions (largest difference %s).", format(Sys.Date()), format(parity, digits = 2)),
  sprintf("The equivalence check of section 4 was run first: over %d simulated studies, the direct implementation and `MRMCaov::mrmc()` differed by at most %.1e (relative) in F, %.1e (relative) in the degrees of freedom, %.1e in the random-reader p value, %.1e (relative) in X² and %.1e in the fixed-reader p value, with %d decisions differing (`results/equivalence-with-mrmcaov.csv`).%s",
    eq$datasets[1], max(eq$max_rel_diff_F), max(eq$max_rel_diff_ddf), max(eq$max_abs_diff_p_rrrc), max(eq$max_rel_diff_X2), max(eq$max_abs_diff_p_frrc), sum(eq$decisions_differing_at_0.05),
    if (max(eq$datasets_with_zero_difference) > 0) sprintf(" In %d of the %d studies the reader-averaged AUC difference was exactly zero; there the direct implementation gave F = X² = 0 and MRMCaov at most %.1e, and a relative difference is not defined (largest absolute difference over all studies: %.1e in F, %.1e in X²).", max(eq$datasets_with_zero_difference), eq$datasets[1], max(eq$largest_F_of_mrmcaov_there, na.rm = TRUE), max(eq$max_abs_diff_F), max(eq$max_abs_diff_X2)) else ""), "",
  "**Calibrated components for random readers (pilot count 200 cases; the closed-form values of Hillis 2018 in parentheses).**", "",
  "| Structure | Hypothesis | True difference d | σ²_TR | σ²_ε | Cov₁ | Cov₂ | Cov₃ |", "|---|---|---:|---:|---:|---:|---:|---:|",
  sprintf("| %s | %s | %.4f | %s (%s) | %s (%s) | %s (%s) | %s (%s) | %s (%s) |", cr$structure, cr$hypothesis, cr$d_true, e3(cr$sigma2_TR), e3(cr$analytic_sigma2_TR), e3(cr$sigma2_eps), e3(cr$analytic_sigma2_eps), e3(cr$cov1), e3(cr$analytic_cov1), e3(cr$cov2), e3(cr$analytic_cov2), e3(cr$cov3), e3(cr$analytic_cov3)), "",
  "The components of each fixed reader set are in `results/calibration-components.csv`.", "",
  "**Cells, case counts and SCOPE's values.** M1, random readers; M2, fixed readers. The cells are listed in the order that sets their seeds. \"Count the page plans\" is the count read from the page of the minified build after the inputs were typed in. \"SCOPE power\" is the value the acceptance criterion uses: the exact power of the planned analysis (random readers) or the chi-square power (fixed readers) at the cell's count. \"One step below\" is the power, by the method that set the count, at two cases fewer.", "",
  "| Cell | Structure | Readers J | Count set by | Cases N | Count the page plans | SCOPE power at N | Hillis approximation at N | Sizing power one step below | SCOPE type I value | Sensitivity: exact power from the closed-form components at N |", "|---|---|---:|---|---:|---:|---:|---:|---:|---:|---:|",
  sprintf("| %s | %s | %d | %s | %s%s | %s | %s | %s | %s | %s | %s |", out$design_id, out$structure, out$J, out$sizing, big(out$N), ifelse(out$capped_at_600, " (cap)", ""), ifelse(is.na(out$page_planned_count), paste0("none (", out$page_status, ")"), big(out$page_planned_count)),
    f4(out$scope_power), f4(out$scope_power_hillis), formatC(out$sizing_power_one_step_below, format = "f", digits = 5), f4(out$scope_type1), f4(out$sens_power_exact)), "",
  sprintf("Notes fixed with the design. %d cells are simulated under the alternative and under the paired null: %d cells x 2 hypotheses x 20,000 studies = %s simulated studies, each analyzed with both covariance estimators.", nrow(out), nrow(out), big(nrow(out) * 2 * 20000)),
  if (any(out$capped_at_600)) sprintf("Capped at 600 cases: %s (SCOPE's power there: %s). For this design the page plans %s cases with the exact power and %s with the Hillis approximation, both above the cap, so the cell stands for both counts.", paste(out$design_id[out$capped_at_600], collapse = ", "), paste(f4(out$scope_power[out$capped_at_600]), collapse = ", "),
    paste(big(out$page_planned_count[out$capped_at_600]), collapse = ", "), paste(big(sapply(out$design_id[out$capped_at_600], function(id) cells[[id]]$N_hillis_page)), collapse = ", ")),
  if (any(out$page_minimum_binds)) sprintf("At the page's minimum of 20 cases per class: %s (SCOPE's power there: %s).", paste(out$design_id[out$page_minimum_binds], collapse = ", "), paste(f4(out$scope_power[out$page_minimum_binds]), collapse = ", ")),
  if (nrow(low)) sprintf("In %s the page plans %s cases although the sizing power already reaches the target at %s cases (%s there). The cell is simulated at the count the page plans.",
    paste(low$design_id, collapse = ", "), paste(big(low$N), collapse = ", "), paste(big(low$N_smallest_even_reaching_target), collapse = ", "), paste(f4(low$sizing_power_at_smaller_count), collapse = ", ")),
  sprintf("Every model satisfies the covariance condition of section 2: 1 − ρ₁ + (J − 1)(ρ₂ − ρ₃) is at least %.3f (alternative components) and %.3f (null components).", min(out$covariance_condition_alternative), min(out$covariance_condition_null)),
  sprintf("In %s cell that is neither capped nor at the minimum, the count is the smallest even count at which the sizing power reaches the target (the column \"one step below\" is under the target; a scan of every even count from 40).", if (nrow(low)) "every other" else "every"))
ok <- out[!out$capped_at_600 & !out$page_minimum_binds & !(out$design_id %in% low$design_id), ]; stopifnot(all(ok$sizing_power_one_step_below < ok$target_rule), all(ok$sizing_power_at_N >= ok$target_rule), all(ok$N == ok$N_smallest_even_reaching_target))
writeLines(md, file.path(here, "results/design-table.md")); cat(md, sep = "\n")
