# mcp-i18n: progress

Task: how the MCP server, its view and the Agent Skill should change so that an assistant can show SCOPE in the person's language
(#748), and a tested patch script that makes the change on working copies only. STATUS: DONE (2026-12-17). README.md has the design,
the answers with evidence, the order of scripts, the results and the open questions.

## Layout
- `patch-mcp-languages.mjs` + `files/` (edits.spec: the exact anchors; src/, scripts/, test/: the new files).
- `work/mcp`, `work/integrations`: copies of the v9339 worktree's `mcp/` (with `static/`; `node_modules` is a symlink to the main
  checkout's `mcp/node_modules`) and `integrations/`, PATCHED (final state). `tests/reset-work.sh` resets them to `orig/`.
- `orig/mcp`, `orig/integrations`: the same copies, never patched (the reference for "identical English output").
- `work/lang-test/site`: English (93.38 prototype with switcher) + Spanish (prototype) staged by the patched prepare_static
  (`tests/make-lang-site.mjs`).
- Tests: `tests/run-all.sh` (everything, about 12 minutes), `tests/compare-english.test.mjs`, `tests/make-lang-site.mjs`.
- Logs: `run-all.log`, `baseline-orig-npm-test.log`, `run-npm-test-patched.log`, `run-lang-real.log`, `run-compare-english.log`,
  `run-make-lang-site.log`, `run-patch-rerun.log` (older: `run-lang-synthetic.log` from the first iteration).

## Done
- [x] Read #748, server, integrations, 93.39 bridge, prototype switcher/build/langs/make-site.
- [x] Baseline: unpatched `npm test` 57/57 (202 s).
- [x] Design: engine stays on the English page; `language` changes only addresses; manifest `languages.json` written by staging.
- [x] Patch script + files; 67 edits + 3 new files; re-run "no change"; refusals checked; check_integrations.py passes.
- [x] Final run (run-all.sh): patched npm test 75/75; real Spanish site 18/18; compare 6/6; ALL PASSED.
- [x] Findings recorded in README (lang reset by applyTranslations('en'), legacy path, manual release-notes path, version refusal,
      English-word dependencies of the engine, stale skill ZIPs).

## If resumed
- When `internationalization/93.39/scope/` appears: `node tests/make-lang-site.mjs` (prefers it) and re-run the real-site test.

## Blockers
- none
