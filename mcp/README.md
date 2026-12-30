# SCOPE MCP server

An [MCP](https://modelcontextprotocol.io) server that lets AI assistants (Claude, ChatGPT, Gemini, Grok, any MCP client) use the
S.C.O.P.E. sample-size calculator. It computes nothing itself: each tool opens the real calculator page in a headless Chromium
(Playwright), makes the changes a person would make (clicks on radio labels, typing and Tab, menu choices), and reads the page through
its read-only interface `window.SCOPE_API` (a script block of the calculator page, `pathology-ai-sample-size-calculator.html`; contract in
`docs/CONTRACT.md`). Every number an assistant reports
therefore comes from the same page a person uses.

- **Stateless.** A plan travels as `state`, the page's own share payload; every result returns the new `state`, the `shareUrl` on the
  public calculator address and `sectionUrls`. A plan made with another calculator version is opened and computed with the server's
  own version, and the result says so once (`planVersionNotice`; `scope_open_plan` lists it among `notExactReasons`).
- **14 tools** (all read-only): `scope_about`, `scope_list_study_designs`, `scope_get_inputs`, `scope_calculate`, `scope_limited_sample`,
  `scope_explain`, `scope_glossary`, `scope_references`, `scope_share_link`, `scope_export_plan`, `scope_open_plan`, `scope_release_notes`,
  `scope_manual`, `scope_show_calculator`. The usual order: list designs, get inputs, calculate, limited sample, explain, show.
- **A view** (MCP Apps, `ui://scope/calculator.html`, `text/html;profile=mcp-app`): `scope_show_calculator` shows the live calculator in
  the chat, tells the assistant what the person changes there (`ui/update-model-context`: the design, the preset last loaded and the
  plan itself as `state`, to pass to any tool; nothing while the person takes the guided tour), and falls back to a link when the host
  does not show embedded sites.
- **Languages (#748).** Where the site publishes the calculator in other languages (`languages.json` beside `index.html`, written by
  `scripts/prepare_static.mjs --languages`), every tool takes `language` (a code such as `es`; `scope_about` lists them): the share and
  section links, the manual links and the view then open that language's page (`/scope/es/`), with the same plan and the same numbers.
  The tools still compute and read on the English page, so their numbers and texts are the English reference version; a language that
  is not published answers with the English page and a note (`language.available: false`). Without a `language` argument every result
  is unchanged.
- **Two endpoints**, the same server, under the calculator's base path: `/scope/mcp` (Claude and every other client; the view's
  `_meta.ui.domain` is Claude's sandbox host derived from the server address) and `/scope/mcp/chatgpt` (the view's domain is an origin,
  also as `openai/widgetDomain`). With the calculator at the site root they are `/mcp` and `/mcp/chatgpt`.
- **A call budget** (`CALL_TIMEOUT_MS`, 50 s, under Firebase Hosting's 60-second limit). A Monte-Carlo interval that takes longer keeps
  computing in the background; the same call made again returns it (an in-memory cache of 10 minutes; nothing persisted, no arguments
  logged).

## Files

| Path | What |
|:---|:---|
| `src/engine.mjs` | the Playwright engine: one Chromium, a pool of fresh contexts, person-like changes with clear errors, the budget, the background jobs and the cache |
| `src/tools.mjs` | the 14 tools: Zod input schemas, model-facing descriptions, text summaries (`content`) and data (`structuredContent`) |
| `src/server.mjs` | the MCP server (tools and the view resource, per endpoint flavor) |
| `src/skills.mjs` | Skills over MCP (the extension `io.modelcontextprotocol/skills`): SCOPE's Agent Skill as `skill://` resources, `skills/list` and `skills/get` with each file's SHA-256 and size, the capability, a strict frontmatter parser |
| `src/http.mjs` | Streamable HTTP (stateless JSON responses), CORS, `/healthz`, `/llms.txt`, the OpenAI challenge, the calculator files with `SERVE_STATIC=1` |
| `src/stdio.mjs` | the same server over stdio, for local clients |
| `src/view.html` | the MCP Apps view (self-contained, inline script and style only) |
| `src/catalog.mjs`, `scripts/build_catalog.mjs` | the catalog for the tools that need no page (glossary, references, default Study design, release notes, manual sections), built from the calculator build into `catalog/` (git-ignored) |
| `scripts/prepare_static.mjs` | copies the calculator files from the repository root into a folder and inserts the page interface when the build lacks it |
| `src/languages.mjs`, `scripts/stage_languages.mjs` | the languages (#748): the manifest `languages.json` that the staging writes after checking each language build (its `<html lang>`, the English page's calculator version, its canonical address, its links, its manual's anchors, its tour files), and the server's reading of it: the `language` argument, its resolution (code, language tag, name), the links on the language's page, the note for a language that is not published |
| `test/` | `node:test` suites (tools over HTTP, background reuse, stdio, the view and its fallback, the view metadata) |
| `Dockerfile`, `deploy/` | the image and the deployment (Cloud Run with Firebase Hosting, or a VM with Caddy): see `deploy/README.md` |

## Run locally

Node.js 20 or later. The server needs a calculator build that has `window.SCOPE_API` (the page patcher inserts it; once
`apply_mcp_integration.py` has run, the repository root build has it).

```bash
npm ci
npx playwright install chromium                                 # once per machine (the Docker image has it)
node scripts/prepare_static.mjs --repo .. --out static          # or point STATIC_DIR at a patched build, e.g. the repository root
SERVE_STATIC=1 node src/http.mjs                                # http://127.0.0.1:8080/scope/mcp and the calculator at /scope/
```

The catalog is built at start when it is missing or was built from another calculator build (one log line says why); `npm run
build:catalog` builds it ahead (`STATIC_DIR` selects the build).

Language builds (#748) are staged with the English one: `node scripts/prepare_static.mjs --repo .. --out static --languages <folder>`,
where the folder holds `languages.json` (`{ "schema": 1, "languages": [{ "code": "es", "name": "Español", "englishName": "Spanish",
"htmlLang": "es", "hreflang": "es", "dir": "ltr", "manual": true, "tour": true, "view": { ... } }] }`), each `<code>/index.html` (and its
readable copy), `<code>/manual/` and `tour/scope-tour.<code>.json`, `.js` and `tour/<code>/`. A deployment passes the folder with
`SCOPE_LANGUAGES_DIR=<folder>`. The server offers a language only when the staged `languages.json` lists it and its page is staged with
the declared `<html lang>` and the English page's calculator version. The public repository holds the finished
language folders beside `index.html`, so `--repo ..` alone stages them there.

## Connect a client

- **Claude (custom connector)**, **ChatGPT (developer mode / apps)** and other remote clients: the HTTPS address of the endpoint, for
  example `https://samplesize.org/scope/mcp` (ChatGPT: `https://samplesize.org/scope/mcp/chatgpt`). No sign-in.
- **Claude Desktop, Claude Code or another local client over stdio:**

  ```json
  { "mcpServers": { "scope": { "command": "node", "args": ["/path/to/mcp/src/stdio.mjs"],
      "env": { "STATIC_DIR": "/path/to/patched/calculator", "PUBLIC_BASE_URL": "https://samplesize.org/scope/" } } } }
  ```

  (`claude mcp add scope -- node /path/to/mcp/src/stdio.mjs` with the same environment works for Claude Code.)
- **MCP Inspector:** `npx @modelcontextprotocol/inspector --cli -e STATIC_DIR=/path/to/patched/calculator node src/stdio.mjs --method tools/list`
  (the Inspector passes the server only the variables given with `-e`).

## Configuration (environment)

| Variable | Default | Meaning |
|:---|:---|:---|
| `PUBLIC_BASE_URL` | `http://127.0.0.1:<PORT>/scope/` | the public calculator address: share links, the view's embed address and its allowed frame origin derive from it |
| `PORT`, `HOST` | `8080`, `0.0.0.0` | HTTP listener |
| `STATIC_DIR` | `./static` | the patched calculator build (index.html, manual/, tour/, scope-release-notes.json; llms.txt, privacy.html, terms.html when served) |
| `SERVE_STATIC` | off | `1`: serve `STATIC_DIR` under the base path of `PUBLIC_BASE_URL` (local runs, tests, a VM without Caddy) |
| `POOL_SIZE` | `2` | pages computed at the same time (one Chromium; a fresh context per call) |
| `CALL_TIMEOUT_MS` | `50000` | the budget of one call |
| `BACKGROUND_CAP_MS`, `BACKGROUND_MAX_JOBS` | `180000`, `POOL_SIZE` | how long and how many pages may keep computing an interval after their call returned |
| `RESULT_CACHE_TTL_MS`, `RESULT_CACHE_MAX` | `600000`, `32` | the in-memory cache of finished results |
| `CATALOG_DIR` | `./catalog` | where the catalog is built and read |
| `SKILLS_DIR` | `./skills` (the image), else `../integrations/skills` (a checkout) | the Agent Skills the server delivers; `""` turns the extension off |
| `CLAUDE_MCP_URL` | `PUBLIC_BASE_URL` followed by `mcp` | the exact address Claude connects to (its view sandbox domain is derived from it) |
| `OPENAI_WIDGET_DOMAIN` | the origin of `PUBLIC_BASE_URL` | the view's dedicated origin for ChatGPT |
| `OPENAI_APPS_CHALLENGE` | none | the token answered at `/.well-known/openai-apps-challenge` |
| `LOG_LEVEL` | `info` | `error`, `warn`, `info`, `debug`; logs carry tool names, times and error codes, never arguments |
| `SCOPE_VERSION_CHECK` | on | `0` (or `false`, `no`, `off`) turns off the version check: once at start (up to 3 attempts, a minute apart) and every 6 hours, the server reads https://samplesize.org/scope/version.json (one request for a small file; nothing else is sent) and compares it with its calculator's version and file. `scope_about` reports the result (`versionCheck`); every other tool's result carries a `versionNotice` only when the calculator is behind the published version, ahead of it (a preview), modified, or cannot be compared with it (`unknown`: the file could not be reached or read), so that the assistant tells the person |
| `SCOPE_VERSION_URL`, `SCOPE_VERSION_CHECK_GAP_MS`, `SCOPE_VERSION_CHECK_TIMEOUT_MS`, `SCOPE_VERSION_CHECK_EVERY_MS` | the address above, `60000`, `10000`, `21600000` | the file, the wait between attempts, each attempt's time limit and the interval of the checks (`0`: once) |
| `MCP_ANALYTICS` | `off` | #725: usage events to Google Analytics 4 by the Measurement Protocol (`src/analytics.mjs`): `calls` (each tool call's name, endpoint, client family, status, duration and, for a computed plan, its Study-design options and preset as identifiers, never its numbers; every event carries `traffic_source` `mcp`, or `skill` when the connection's `X-Scope-Channel` header names a SCOPE package (`claude-plugin`, `chatgpt-plugin`, `gemini-extension`, `skill`), and `mcp_channel`), `full-claude` (also, on `/mcp`, the Study design, the numbers, options and switches that differ from the defaults, and the result cards; `/mcp/chatgpt` sends calls only) or `full-both`; never free text, a share link, an IP address or a user agent; a random client id per call; sent after the answer, in batches of at most 25 |
| `GA_MP_MEASUREMENT_ID`, `GA_MP_API_SECRET` | none | the GA4 data stream and its Measurement Protocol API secret (the deployment reads the secret from Secret Manager); without both, analytics stays off |
| `GA_MP_ENDPOINT`, `GA_MP_DEBUG` | `https://www.google-analytics.com/mp/collect`, off | the collection address (`https://region1.google-analytics.com/mp/collect` keeps it in the EU); `GA_MP_DEBUG=1` sends to Google's validation server instead and logs its messages |

## Tests

```bash
STATIC_DIR=/path/to/patched/calculator npm test
```

`npm test` uses the patched build named by `STATIC_DIR` (or `./static`); it stops with instructions when that build has no
`window.SCOPE_API`. The suites start the server on a random local port with `SERVE_STATIC=1` and check every tool's numbers against the
calculator page itself (opened in a separate browser at the returned share link), the share-link and JSON round trips, the errors, the
background completion of a slow interval and the reuse of an in-flight call, the stdio transport, the view (a fake MCP Apps host on
another origin) and its fallback, the view metadata of both endpoints, and the skills (the capability, `skills/list`, `skills/get`, every
file byte for byte against its digest, both endpoints, and the extension off with `SKILLS_DIR=""`). At most two browsers run at a time; the whole run takes about
two minutes.

## Deploy

`deploy/deploy-gcloud.sh` (Cloud Run + Firebase Hosting on your domain, with `--dry-run`) or `deploy/docker-compose.yml` with
`deploy/Caddyfile` (a VM). Costs, the 60-second limit and the choices: `deploy/README.md`.
