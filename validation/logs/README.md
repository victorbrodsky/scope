# Logs

The scripts write their run logs here when they are re-run (for example `scripts/imrmc653.R` writes the console output of the iMRMC
harness). The logs of the original runs are in the archive (see `../README.md`).

`reproduction-<version>.md` and the folder of the same name, where present, record what was run again on a later release
with the locked scripts, seeds and design files: every run, its result and the comparison with the earlier values (`../README.md` says
which simulations were not repeated). They are copied as written, so the commands and paths they show are those that were run in the development repository,
where the validation package of a release is `development-notes/publication-<version>/`; here that package is `validation/`, and
the archive named in `../../README.md` holds it whole.

The protocols of the comparisons and of the simulations as registered, byte for byte: `simulation-protocol.md` (see `../README.md`).
