# #775: the site's icon links, written at deployment only

`fix-site-icons.mjs` applies option A of #775 to a working tree of the 93.39 re-release:

```bash
node internationalization/site-icons/fix-site-icons.mjs --repo <re-release tree> --check   # a dry run: every step, nothing written
node internationalization/site-icons/fix-site-icons.mjs --repo <re-release tree>
```

It refuses the read-only release worktree (`.claude/worktrees/v9339`) and a checkout of `main`, `v93.39` or `v93.36-publication`.

What it changes (exact, counted anchors; nothing is written unless every step succeeds; a second run reports "already"):

| File | Change |
|:--|:--|
| `pathology-ai-sample-size-calculator.html`, `manual/index.html` | the five icon links of #690 and their comment become one comment (`scope-fix:site-icons`); the inline icon stays |
| `index.html` | minified again from the readable source (html-minifier-terser 7.2.0) |
| `mcp/src/site_icons.mjs` (new) | the five tags, their place right after the inline icon, the exact inverse, the check |
| `mcp/scripts/prepare_static.mjs` | after the site check: the links written into every staged page with the inline icon, then the check again with the links required; `version.json` hashes the release's files without the links |
| `mcp/scripts/site_refs.mjs` | `--require-icons` (staged and live) |
| `mcp/src/version.mjs` | the MCP server hashes its page without the links |
| `mcp/deploy/deploy-gcloud.sh` | `--require-icons` in the staged and live checks; the note on the manifest header |
| `mcp/deploy/release_versions.py` | `archive --compare-live` counts a page that differs only by the links apart |
| `mcp/deploy/README.md` | one sentence |
| `test-suite/tests/EA641_v93_37_manual_share_icons.js` | checks the file (no icon link) and the page as served (the five links) |
| `test-suite/tests/EA666_v93_39_site_icons.js`, `mcp/test/site_icons.test.mjs` (new) | the regression tests |

The new files are in `files/`, at their paths in the repository. The manual's anchor is its head's five links and their comment, so this
script and #776's (`pre-i18n-fixes/fix-manual-file-links.mjs`, the end of the manual's body) apply in either order.
`pre-i18n-fixes/markers.mjs` lists the fix as `site-icons` (the language pipeline detects it; `--applied site-icons` refuses a tree without it).

Tests and results: `internationalization/work-2026-12-18b/i775/REPORT.md`.
