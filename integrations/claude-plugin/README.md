# SCOPE Sample Size (Claude plugin)

![SCOPE icon](assets/scope-icon.png)

SCOPE (S.C.O.P.E., Sample, Cadence, and Offset Parameter Estimator) is an open-source calculator that plans the sample size of
pathology artificial-intelligence (AI) studies: training sets, validation and local verification (FDA-style tests against a performance goal
and CAP-style confidence-interval precision, with an error-free or an imperfect reference standard), reader studies of AI
assistance, hybrid workflows, prognostic time-to-event models, and periodic or continuous performance monitoring.

This plugin lets Claude use the calculator. It contains two things:

1. **A connection to the SCOPE MCP server** at https://samplesize.org/scope/mcp (remote, Streamable HTTP, no sign-in), declared in the plugin's MCP
   configuration file. The server offers 14 read-only tools: it opens the calculator, makes the choices you ask for the way a person
   would, and returns what the page shows (the Results with their intervals, the methods paragraph, the Limited-sample scenario,
   the formulas, glossary entries, references, share links and the JSON Download).
2. **The skill "scope-sample-size-planning"**: the workflow Claude follows. It confirms the Study design with you, asks for the
   inputs that drive the size and keeps SCOPE's defaults for the rest (and says so), presents every result with its interval and the
   methods paragraph verbatim, explores a smaller sample, explains the formulas and references, and opens, reviews or saves a plan.

The calculator itself is free to use in a browser at https://samplesize.org/scope/, with its manual at https://samplesize.org/scope/manual/.

## What the plugin runs, sends and fetches

- It runs no program on your computer. It has no hooks, no scripts and no local server.
- When Claude calls a SCOPE tool, the tool's arguments (your planning values, such as anticipated sensitivity, a margin, a class
  mix or a share link) are sent to the SCOPE server at https://samplesize.org/scope/mcp to compute the answer. The server keeps no accounts and no saved
  plans and does not log tool arguments. It sends usage statistics to Google Analytics: which tools are called, whether they succeed and how long they take, and the Study-design options of a computed plan, never its numbers or any text; this plugin's
  connector names the plugin to the server (the header X-Scope-Channel in `.mcp.json`), so that its calls are counted apart;
  adding the header X-Scope-Analytics: off there turns the statistics off.
  See the privacy policy: https://samplesize.org/scope/privacy.html.
- Results contain links to the public calculator at https://samplesize.org/scope/. Opening one loads the calculator in your browser.
- Do not enter patient data or identifiers. SCOPE needs planning values only.

## Install

- **Claude Code**: install it from the marketplace file in the parent folder (`integrations/.claude-plugin/marketplace.json`):
  `claude plugin marketplace add ./integrations`, then `claude plugin install scope-sample-size@scope-tools`. Or load this folder for
  one session with `claude --plugin-dir ./integrations/claude-plugin`. To use only the server without the skill:
  `claude mcp add --transport http scope https://samplesize.org/scope/mcp`.
- **Claude (web, desktop)**: add the server as a custom connector (Customize, Connectors, "+ Add", "Add custom connector", the
  address https://samplesize.org/scope/mcp, Authentication "No sign in"). The full guide for every host: https://github.com/victorbrodsky/scope/blob/main/integrations/README.md.

## Use

Ask, for example: "How many slides do I need to validate a two-class HER2 classifier against pathologist consensus?" or "I only have
200 cases. What can my study still show?" Every number Claude reports comes from the calculator. SCOPE plans studies; it is not
medical or regulatory advice. Have a biostatistician review a plan before the protocol is final.

## Support and terms

Questions and support: https://github.com/victorbrodsky/scope/issues. Terms of use: https://samplesize.org/scope/terms.html.

## License

This plugin (the skill and these documents) is released under the Creative Commons Attribution-ShareAlike 4.0 International license
(CC BY-SA 4.0; full text in the LICENSE file). Its names and icon are trademarks of Victor Brodsky that the licenses do not cover
(TRADEMARKS.md in the SCOPE repository). The SCOPE calculator and its MCP server are released under the
GNU Affero General Public License, version 3 (AGPL-3.0). A software license is not a regulatory clearance.
