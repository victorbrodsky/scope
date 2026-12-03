# Contributing to S.C.O.P.E.

Thank you for helping. S.C.O.P.E. plans the sample size of studies whose results reach patients, so every change is checked against
published methods and, where one exists, independent software before it is released.

## Problems and suggestions

Open an issue at https://github.com/victorbrodsky/scope/issues.

- **A number that looks wrong, a confusing text, a bug:** include the design (the link from the calculator's Share button is enough
  when it holds no identifiers), what you expected and why (a reference or a result from other software helps most), the version
  (shown at the top of the page) and your browser.
- **A suggestion:** describe the study you are planning and what the calculator should do for it.
- **Trademark questions, permission requests and reports of misuse:** an issue whose title begins "Trademark:" (see
  [TRADEMARKS.md](TRADEMARKS.md)).

Do not post patient data: a plan needs planning values only.

## Pull requests

This repository is exported from the project's development repository, where every change is made and tested before a release. A
pull request is reviewed here; once accepted, it is applied in the development repository and reaches this repository with the next
release, and the pull request is then closed with the name of that release.

1. **Open an issue first**, so that the change can be agreed before you write it.
1. **Sign the [Contributor License Agreement](CLA.md).** When you open your first pull request, the CLA Assistant bot asks you to sign
   by posting the comment "I have read the CLA Document and I hereby sign the CLA". A pull request can be accepted only when all its
   authors have signed. Your signature is recorded publicly in the branch `cla-signatures`.
1. **Keep to how the calculator is built.** Change only `pathology-ai-sample-size-calculator.html`, the readable source;
   `index.html` is the minified build made from it (html-minifier-terser 7.2.0). Keep the function `compute_n_kernel` free of any
   access to the page, because a Web Worker re-runs it for the planning intervals, and base every method on published guidance,
   with its reference.
1. **Licensing of what you add.** Code is released under the license in `LICENSE` with the terms in [NOTICE](NOTICE), and
   documentation under Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0). A new file needs no license header: `REUSE.toml` assigns its license by its path. Add
   third-party material only with its license.
1. **AI tools** may be used. You remain responsible for the contribution, as section 6 of the CLA says.

## Why a Contributor License Agreement

The CLA is a license, not a transfer: you keep the copyright in your contribution. It lets the Owner distribute your contribution
under the project's licenses and under other licenses, including commercial ones, which can fund the project's development. In
return, every contribution included in a published release stays available to everyone under the license of that release (CLA
section 3). If your employer owns the rights to your work, you need its permission first (CLA section 5).

## Forks

You may fork and change the code and documentation under their licenses. The S.C.O.P.E. names and logos stay with the original: a
modified version, or a copy hosted for the public without written permission, needs another name and no logos
([TRADEMARKS.md](TRADEMARKS.md), [NOTICE](NOTICE)).
