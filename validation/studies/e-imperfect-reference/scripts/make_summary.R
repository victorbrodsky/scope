# Validation study (e): apply the prespecified acceptance criteria (protocol.md) and write results/summary.csv in the shared schema
#   study,family,design_id,description,quantity,scope_value,simulated,mcse,n_sim,criterion_met,note
# Run from the repository root after sim_imperfect_reference.R:
#   Rscript validation/studies/e-imperfect-reference/scripts/make_summary.R
# design_id: cell, measure, class (":c<k>") and, for the Clopper-Pearson analysis of an interval design with three or more classes, ":CP".
suppressWarnings(suppressMessages(library(jsonlite)))
DIR <- "validation/studies/e-imperfect-reference"; RES <- file.path(DIR, "results")
sv <- fromJSON(file.path(RES, "scope-values.json"), simplifyVector = FALSE)$designs
main <- read.csv(file.path(RES, "sim-main.csv"), stringsAsFactors = FALSE)
sens <- read.csv(file.path(RES, "sim-sensitivity.csv"), stringsAsFactors = FALSE)
simu <- read.csv(file.path(RES, "sim-simultaneous.csv"), stringsAsFactors = FALSE)
out <- list(); put <- function(...) out[[length(out) + 1L]] <<- data.frame(study = "e", family = "imperfect reference", ..., stringsAsFactors = FALSE)
desc <- function(id) sv[[id]]$design$desc
alpha <- 0.025
# the methods paragraph (Wilson rule) states how often the true value can lie above the upper limit; criterion 7 takes the factor and the
# endpoints it names from the paragraph read on the build (protocol, amendment of 2026-11-26, item 3), the same in every interval design
up_stmt <- function(id) { m <- regmatches(sv[[id]]$methods, regexec("the true (value \\(sensitivity or specificity\\)|specificity) can lie above the upper limit up to ([0-9.]+) times as often as stated", sv[[id]]$methods))[[1]]; stopifnot(length(m) == 3); m[2:3] }
UP <- up_stmt("E9"); for (id in c("E7", "E10", "E11")) stopifnot(identical(up_stmt(id), UP))
WILSON_UPPER_FACTOR <- as.numeric(UP[2])
WILSON_UPPER_ENDPOINTS <- if (grepl("^value", UP[1])) c("Se", "Sp") else "Sp"
WILSON_UPPER_TEXT <- paste0("the true ", UP[1], " can lie above the upper limit up to ", UP[2], " times as often as stated")
WILSON_COVERAGE_GAP <- 0.003   # the methods paragraph (Wilson rule): coverage within 0.003 of the stated level
sep <- function(x) gsub("(\\d)(?=(\\d{3})+(?!\\d))", "\\1,", x, perl = TRUE)        # thousands separators in the counts of a description
main$counts <- sep(main$counts); sens$counts <- sep(sens$counts); simu$counts <- sep(simu$counts)
multi <- c("E6", "E7", "E9", "E10", "E11", "F4", "F5", "F6", "F7", "F8", "F9", "LS1", "LS2")      # cells reported per class
kcap <- c("E7", "E9", "E10", "E11")                                                              # interval designs with three or more classes
rtag <- function(cell, rule) if (cell %in% kcap && rule == "exact") ":CP" else ""
rname <- function(rule) if (rule == "exact") "Clopper-Pearson" else "Wilson"
mc <- function(p, n) sqrt(max(p * (1 - p), 0) / n)

## main cells ---------------------------------------------------------------------------------------------------------
for (i in seq_len(nrow(main))) {
  r <- main[i, ]; g <- sv[[r$cell]]; per_class <- r$cell %in% multi; cls <- if (per_class) paste0(", class ", r$class) else ""; ctag <- if (per_class) paste0(":c", r$class) else ""
  rt <- rtag(r$cell, r$rule); rlab <- if (r$cell %in% kcap) paste0(" (", rname(r$rule), " limits)") else ""
  anchor <- if (grepl("anchor", r$scenario)) "gold-reference anchor (reference error 0)" else ""
  if (!is.na(r$coverage)) {
    put(design_id = paste0(r$cell, ":", r$endpoint, ctag, rt), description = paste0(desc(r$cell), "; coverage of the true ", r$endpoint, cls, " by the ", sprintf("%.1f", 100 * r$level), "% interval", rlab, " (", r$counts, " evaluable cases)"),
        quantity = "coverage", scope_value = round(r$level, 6), simulated = r$coverage, mcse = r$coverage_mcse, n_sim = r$n_sim,
        criterion_met = as.character(r$coverage >= r$level - 3 * r$coverage_mcse - 0.010),
        note = paste0(anchor, if (nzchar(anchor)) "; " else "", sprintf("interval wholly below the true value in %.4f of studies, wholly above it in %.4f", r$miss_below, r$miss_above)))
    if (r$n_classes >= 3) {
      nom <- (1 - r$level) / 2; ex <- r$rule == "exact"
      # criterion 7: the statements of the methods paragraph on coverage and on each side of the interval
      cov_floor <- if (ex) r$level else r$level - WILSON_COVERAGE_GAP
      put(design_id = paste0(r$cell, ":", r$endpoint, ctag, rt, ":stated"), description = paste0(desc(r$cell), "; coverage of the true ", r$endpoint, cls, rlab, " against the methods paragraph (", r$counts, " evaluable cases)"),
          quantity = "coverage_statement", scope_value = round(cov_floor, 6), simulated = r$coverage, mcse = r$coverage_mcse, n_sim = r$n_sim,
          criterion_met = as.character(r$coverage >= cov_floor - 3 * r$coverage_mcse),
          note = if (ex) "scope_value = the stated level (the methods paragraph: the exact rule keeps its stated coverage)" else "scope_value = the stated level minus 0.003 (the methods paragraph: the Wilson limits cover within 0.003 of the stated level)")
      m_lo <- mc(nom, r$n_sim)
      put(design_id = paste0(r$cell, ":", r$endpoint, ctag, rt, ":tail_lower"), description = paste0(desc(r$cell), "; share of studies whose ", r$endpoint, cls, " interval", rlab, " lies wholly above the true value (lower limit too high; ", r$counts, " evaluable cases)"),
          quantity = "tail_lower_limit", scope_value = round(nom, 6), simulated = r$miss_above, mcse = mc(r$miss_above, r$n_sim), n_sim = r$n_sim,
          criterion_met = as.character(r$miss_above <= nom + 3 * m_lo),
          note = "scope_value = the nominal rate on one side, (1 - level)/2; criterion: at most that rate + 3 Monte Carlo SE of it (the methods paragraph: the lower limit keeps its stated rate)")
      # the upper limit: the exact rule keeps its rate; with the Wilson rule the paragraph bounds the side of each endpoint it names at
      # WILSON_UPPER_FACTOR times the rate (an endpoint it does not name is reported without a criterion)
      up_lim <- if (ex) nom else if (r$endpoint %in% WILSON_UPPER_ENDPOINTS) WILSON_UPPER_FACTOR * nom else NA_real_
      put(design_id = paste0(r$cell, ":", r$endpoint, ctag, rt, ":tail_upper"), description = paste0(desc(r$cell), "; share of studies whose ", r$endpoint, cls, " interval", rlab, " lies wholly below the true value (upper limit too low; ", r$counts, " evaluable cases)"),
          quantity = "tail_upper_limit", scope_value = round(nom, 6), simulated = r$miss_below, mcse = mc(r$miss_below, r$n_sim), n_sim = r$n_sim,
          criterion_met = if (is.na(up_lim)) NA_character_ else as.character(r$miss_below <= up_lim + 3 * mc(up_lim, r$n_sim)),
          note = if (ex) "scope_value = the nominal rate on one side; criterion: at most that rate + 3 Monte Carlo SE of it (the methods paragraph: the exact rule keeps the rate on each side)"
                 else if (r$endpoint %in% WILSON_UPPER_ENDPOINTS) paste0("scope_value = the nominal rate on one side; criterion: at most ", WILSON_UPPER_FACTOR, " times that rate + 3 Monte Carlo SE of it (the methods paragraph: ", WILSON_UPPER_TEXT, ")")
                 else "scope_value = the nominal rate on one side; reported without a criterion (the methods paragraph states the coverage of this interval and the rate of its lower limit only)")
      if (!ex) {
        bm <- r$sd_estimate / sqrt(r$n_sim)
        put(design_id = paste0(r$cell, ":", r$endpoint, ctag, ":bias"), description = paste0(desc(r$cell), "; mean of the corrected ", r$endpoint, cls, " against the true value (", r$counts, " evaluable cases)"),
            quantity = "bias", scope_value = r$truth, simulated = r$mean_estimate, mcse = bm, n_sim = r$n_sim,
            criterion_met = as.character(abs(r$mean_estimate - r$truth) <= 3 * bm + 0.001), note = "scope_value = the true value; simulated = the mean corrected estimate; mcse = SD of the estimate / sqrt(n_sim)")
      }
    }
    if (r$endpoint == "Se" && r$rule == "wilson") {
      wa <- g$widthAssurance; sc <- if (!is.null(wa$perRow) && length(wa$perRow) >= r$class) wa$perRow[[r$class]]$a else wa$value
      ok <- abs(r$width_met_both - sc) <= 3 * r$width_met_both_mcse + 0.010
      if (r$cell == "E8") ok <- ok && (r$width_met_both >= 0.80 - 3 * r$width_met_both_mcse - 0.010)
      put(design_id = paste0(r$cell, ":both", ctag), description = paste0(desc(r$cell), "; probability that both half-widths", cls, " are at most W = 0.05 (", r$counts, " evaluable cases)"),
          quantity = "width_attainment", scope_value = sc, simulated = r$width_met_both, mcse = r$width_met_both_mcse, n_sim = r$n_sim, criterion_met = as.character(ok),
          note = paste0(anchor, if (nzchar(anchor)) "; " else "", "scope_value = the interval-width assurance SCOPE states for this class", if (r$cell == "E8") " (objective: at least 0.80)" else " (expected-width plan: the width is met on average, not in every study)"))
    }
  } else {
    fin <- if (!is.null(g$limited)) g$limited$rows[[r$class]] else g$seSpDesign$final$rows[[r$class]]; side <- if (r$endpoint == "Se") fin$pos else fin$neg
    a_claim <- if (r$n_classes >= 3) alpha / r$n_classes else alpha        # per-claim level: alpha for two classes, alpha / K for K classes (Bonferroni)
    is_alt <- grepl("alternative", r$scenario); own_null <- grepl(paste0("null for ", r$endpoint), r$scenario)
    what <- if (!is.null(g$limited)) "the row evaluation of the Limited-sample scenario at these counts" else "the committed design"
    if (is_alt) {
      put(design_id = paste0(r$cell, ":", r$endpoint, ctag, ":power"), description = paste0(desc(r$cell), "; power of the ", r$endpoint, " test", cls, " at the anticipated values (", r$counts, " evaluable cases)"),
          quantity = "power", scope_value = side$power, simulated = r$reject, mcse = r$reject_mcse, n_sim = r$n_sim,
          criterion_met = as.character(abs(r$reject - side$power) <= 3 * r$reject_mcse + 0.010), note = paste0(anchor, if (nzchar(anchor)) "; " else "", "scope_value = the power of ", what))
    } else if (own_null) {
      put(design_id = paste0(r$cell, ":", r$endpoint, ctag, ":type1"), description = paste0(desc(r$cell), "; type I error of the ", r$endpoint, " test", cls, " (true ", r$endpoint, " = ", signif(r$p0, 6), "; ", r$counts, " evaluable cases)"),
          quantity = "type1", scope_value = side$size, simulated = r$reject, mcse = r$reject_mcse, n_sim = r$n_sim,
          criterion_met = as.character(r$reject <= a_claim + 3 * r$reject_mcse + 0.12 * a_claim),
          note = paste0(anchor, if (nzchar(anchor)) "; " else "", sprintf("nominal one-sided level %.6g per claim; scope_value = the attained null rejection probability of %s", a_claim, what)))
    }
  }
}
code_of <- function(sc) {   # a short, unique code per sensitivity scenario
  if (grepl("truly errs at 0.08", sc)) "S1a" else if (grepl("truly errs at 0.02", sc)) "S1b" else if (grepl("50% of the maximum", sc)) "S2a" else if (grepl("25% of the maximum", sc)) "S2b"
  else if (grepl("at the corrected count", sc)) "S3a" else if (grepl("gold-reference count", sc)) "S3b" else if (grepl("truly 0.10", sc)) "S4a" else if (grepl("truly 0.30", sc)) "S4b"
  else if (grepl("Se 0.90, Sp 0.85", sc)) "S5a" else if (grepl("Se 0.90, Sp 0.99", sc)) "S5b" else if (grepl("Se 0.85, Sp 0.90", sc)) "S5c" else if (grepl("Se 0.99, Sp 0.90", sc)) "S5d"
  else if (grepl("^S6", sc)) "S6" else if (grepl("^S7", sc)) "S7" else if (grepl("^S8", sc)) "S8" else if (grepl("^L:", sc)) paste0("L", sub("^L: ([0-9]+).*$", "\\1", sc)) else "S"
}
## simultaneous coverage of the K intervals of one measure (three or more classes) ----------------------------------------
for (i in seq_len(nrow(simu))) {
  r <- simu[i, ]; is_main <- r$set == "main"; rt <- rtag(r$cell, r$rule)
  for (m in list(list("Se", "sensitivity", r$all_Se_cover, r$all_Se_cover_mcse), list("Sp", "specificity", r$all_Sp_cover, r$all_Sp_cover_mcse))) {
    put(design_id = paste0(r$cell, ":", m[[1]], ":all", rt, if (is_main) "" else paste0(":", code_of(r$scenario))),
        description = paste0(desc(r$cell), "; share of studies in which the ", m[[2]], " intervals (", rname(r$rule), " limits) of all ", r$n_classes, " classes contain their true values (", r$counts, ")"),
        quantity = "simultaneous_coverage", scope_value = round(r$family_level, 6), simulated = m[[3]], mcse = m[[4]], n_sim = r$n_sim,
        criterion_met = if (is_main) as.character(m[[3]] >= r$family_level - 3 * m[[4]] - 0.010) else NA_character_,
        note = if (is_main) "scope_value = the family level of the Bonferroni adjustment across classes" else paste0("sensitivity (descriptive, no criterion): ", r$scenario))
  }
}
## sensitivity cells (descriptive) ------------------------------------------------------------------------------------
f1 <- sv[["F1"]]$seSpDesign$final$rows[[1]]
for (i in seq_len(nrow(sens))) {
  r <- sens[i, ]; code <- code_of(r$scenario); nt <- paste0("sensitivity (descriptive, no criterion): ", sub("; (alternative|null for S[ep])$", "", r$scenario))
  if (!is.na(r$coverage)) {
    cls <- if (r$n_classes >= 3) paste0(", class ", r$class) else ""; rt <- rtag(r$cell, r$rule); rlab <- if (r$cell %in% kcap) paste0(" (", rname(r$rule), " limits)") else ""
    put(design_id = paste0(r$cell, ":", r$endpoint, if (nzchar(cls)) paste0(":c", r$class) else "", rt, ":", code), description = paste0(desc(r$cell), "; coverage of the true ", r$endpoint, cls, rlab, " (", r$counts, " evaluable cases; true value ", sprintf("%.4f", r$truth), ", mean estimate ", sprintf("%.4f", r$mean_estimate), ")"),
        quantity = "coverage", scope_value = round(r$level, 6), simulated = r$coverage, mcse = r$coverage_mcse, n_sim = r$n_sim, criterion_met = NA_character_,
        note = paste0(nt, sprintf("; interval wholly below the true value in %.4f of studies, wholly above it in %.4f", r$miss_below, r$miss_above)))
  } else {
    side <- if (r$endpoint == "Se") f1$pos else f1$neg
    own_null <- grepl(paste0("null for ", r$endpoint), r$scenario) || (grepl("S5", r$scenario) && abs(r$truth - r$p0) < 1e-9)
    is_alt <- grepl("alternative", r$scenario)
    if (!(own_null || is_alt)) next                      # one type I error row (the endpoint's own null) and one power row (both at the anticipated values) per scenario
    put(design_id = paste0(r$cell, ":", r$endpoint, if (own_null) ":type1:" else ":power:", code), description = paste0(desc(r$cell), "; ", if (own_null) "type I error" else "power", " of the ", r$endpoint, " test (", r$counts, " evaluable cases; true ", r$endpoint, " = ", r$truth, ")"),
        quantity = if (own_null) "type1" else "power", scope_value = if (own_null) side$size else side$power, simulated = r$reject, mcse = r$reject_mcse, n_sim = r$n_sim, criterion_met = NA_character_, note = nt)
  }
}
S <- do.call(rbind, out)
stopifnot(!anyDuplicated(S$design_id))
write.csv(S, file.path(RES, "summary.csv"), row.names = FALSE, na = "NA")
m <- S[!is.na(S$criterion_met), ]
cat(sprintf("main rows %d: criterion met %d, missed %d\n", nrow(m), sum(m$criterion_met == "TRUE"), sum(m$criterion_met == "FALSE")))
print(table(m$quantity, m$criterion_met))
if (any(m$criterion_met == "FALSE")) print(m[m$criterion_met == "FALSE", c("design_id", "quantity", "scope_value", "simulated", "mcse")], row.names = FALSE)
