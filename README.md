# S.C.O.P.E.: Sample, Cadence, and Offset Parameter Estimator

A single-page calculator that plans the sample size of pathology artificial-intelligence (AI) studies: training and fine-tuning
sets, validation and local verification (FDA-style hypothesis tests and CAP-style precision targets, with an error-free or an
imperfect reference standard), reader studies of AI assistance, hybrid workflows, prognostic time-to-event models, and periodic or
continuous performance monitoring. Every result shows its formula with the current values, a 95% planning interval with the method
that produced it, and a draft sample-size justification with its references. This is SCOPE 93.37 (release 447).

## Use it

- **Calculator:** https://samplesize.org/scope/. The whole tool is one HTML page: `index.html` (the served, minified build) and its readable source
  `pathology-ai-sample-size-calculator.html`. Saved to a computer, it runs offline. GitHub Pages also serves the same build from
  this repository at https://victorbrodsky.github.io/scope/ (a mirror); cite and share https://samplesize.org/scope/.
- **Source code:** this repository, https://github.com/victorbrodsky/scope.
- **User manual:** https://samplesize.org/scope/manual/ (`manual/index.html`).
- **Guided tour:** the "Show me!" button on the page, or https://samplesize.org/scope/?tour (`tour/`). It also runs in this folder opened on your own
  computer (`index.html` opened as a file, with `tour/` beside it), from version 93.37 on; to run the tour of an earlier version
  kept in `legacy/`, serve its folder (`python3 -m http.server`, then http://localhost:8000/), because its loader skips local files.
- **Release notes:** `scope-release-notes.json`, one entry per version, also shown on the page. Sample sizes can change between
  versions: cite the version you used.
- **Earlier versions:** every release is a tag of this repository (`v93.36`, `v93.37`, ...). The files of 93.36, the first public
  release, are also here, byte for byte as the site served them, in [`legacy/scope/093.36/`](legacy/scope/093.36/) (each file's
  SHA-256 in [`legacy/scope/093.36.json`](legacy/scope/093.36.json)). The site keeps earlier versions, each marked as such, at
  https://samplesize.org/legacy/scope/ ([`legacy/scope/index.html`](legacy/scope/index.html)).
- **Saving and sharing a plan:** the page's share link (the calculator address with `?input=...`) and its JSON Download both reopen
  a plan exactly.
- **Which version you have:** the page at https://samplesize.org/scope/ is always the current release. A copy opened anywhere else (a saved file,
  another site) asks before it checks that address for a newer version, and then says whether one exists; the check reads one small
  file and sends nothing about you or your plan (`?nvc` in the address turns it off). An earlier version kept on the site says so.

## For AI assistants

- [`llms.txt`](llms.txt): a description of SCOPE for AI assistants (also at https://samplesize.org/scope/llms.txt).
- [`mcp/`](mcp/): the Model Context Protocol (MCP) server through which an AI assistant uses the calculator itself; every number it
  reports comes from the page. The hosted server is https://samplesize.org/scope/mcp (no sign-in); the page's "Add to my AI assistant" control lists
  the ways to add it to Claude, ChatGPT, Gemini, Grok, Copilot and other assistants, and the server's README explains how to run it
  yourself. A plan made with another version, or a saved copy of the page given to an assistant, is reported as such.
- [`integrations/`](integrations/): the Agent Skill, the Claude and ChatGPT plugins and the Gemini extension that connect an
  assistant to the server, with the connection guide ([`integrations/README.md`](integrations/README.md)), the privacy policy and
  the terms of use.

## Validation

[`validation/`](validation/) holds the scripts and data of SCOPE's validation: the comparisons of SCOPE's values with other software
(R packages, the iMRMC program of the US Food and Drug Administration, pROC) and with values published in the papers and manuals
that introduced the methods, and the simulation and pathway studies (`validation/studies/`), each with its results. Its README says
what each part checks, how to re-run it and where each published value comes from. On the page, every method is cited beside the
formula it supports.

The studies were registered and run on release 93.36, the release described in a manuscript submitted for peer review.
Release 93.37 changes no number the calculator computes: every value of the validation was measured again on 93.37 with the
registered scripts and equals the value that the frozen 93.36 release gives.
[`validation/logs/reproduction-93.37.md`](validation/logs/reproduction-93.37.md) records each run and its result. It also names
the few values of the 93.36 package that had been read on an intermediate build of 93.36, before its final fixes,
and that were measured again: one design of the submitted supplement (study q, design q2b: 381 cases per bin there, 377 in the
frozen release, the smallest count whose exact power reaches 0.80, as an independent exact computation confirms) and 50 of the
8,988 rows of the pathway census (FDA-style periodic AUROC checks). No census statistic reported in the manuscript changes.

The frozen release, the validation protocols as registered (with their SHA-256 values and the registration tag), the worked examples
and the full validation package are archived at https://doi.org/10.5281/zenodo.24771970.

## How to cite

[`CITATION.cff`](CITATION.cff) (GitHub's "Cite this repository"). Cite the version you used.

## Licensing

Copyright © 2026 Victor Brodsky, MD.

- **Code** (the calculator, the guided tour's program, the MCP server and every script, those of `validation/` included):
  GNU Affero General Public License, version 3 (AGPL-3.0); SPDX identifier `AGPL-3.0-only`, with additional terms under its
  section 7 (attribution, marking of modified versions, no trademark rights) in [`NOTICE`](NOTICE). Full text: [`LICENSE`](LICENSE).
- **Documentation** (the user manual, the release notes in `scope-release-notes.json`, the guided tour's narration text and audio,
  the texts of the AI-assistant integrations and the README files): Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0). Full text: [`LICENSE-docs`](LICENSE-docs),
  with copies in [`manual/LICENSE.txt`](manual/LICENSE.txt) and [`tour/audio-segments/LICENSE.txt`](tour/audio-segments/LICENSE.txt).
- **Trademarks and brand assets:** the names S.C.O.P.E., SCOPE and "Sample, Cadence, and Offset Parameter Estimator" and the
  S.C.O.P.E. logos (the masthead logotype, the favicon, the share image and the connector icons) are trademarks of Victor Brodsky,
  reserved under [`TRADEMARKS.md`](TRADEMARKS.md). The licenses above apply to copyright only: they grant no rights to the product
  name, its domain or its logos. A modified version, or a copy hosted for the public without written permission, must use another
  name.
- **Fonts:** Cormorant Garamond, Manrope and JetBrains Mono, in `fonts/` and embedded in the calculator, are under the SIL Open
  Font License 1.1 (`fonts/OFL.txt`), with their authors' copyright.
- **Third-party material** keeps its own license. The values in `validation/` that come from published papers and manuals are
  cited there to their sources; the names of the compared programs belong to their owners.
- **Every file:** [`REUSE.toml`](REUSE.toml) states the license of each file in machine-readable form
  ([REUSE](https://reuse.software/) 3.3), with the license texts in [`LICENSES/`](LICENSES/); a check runs on every push.

## Problems, suggestions and contributions

Report a problem or a suggestion as an issue of this repository: https://github.com/victorbrodsky/scope/issues. Say which version you used and, if it holds
no identifiers, give the plan's share link.

Pull requests are accepted once their authors have signed the [Contributor License Agreement](CLA.md): you keep the copyright in
your contribution, and the project can also offer its work under other licenses. See [`CONTRIBUTING.md`](CONTRIBUTING.md); questions
about the name and the logos go to an issue whose title begins "Trademark:".

## Safety

SCOPE plans studies. It is not medical, statistical or regulatory advice, it does not analyze collected data, and it is not intended
for the diagnosis or care of any patient (see the Safety notice at the end of the page). A software license is not a regulatory
clearance. Have a biostatistician review a plan before a protocol is final. Do not enter patient data: SCOPE needs planning values
only.
