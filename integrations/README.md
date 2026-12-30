# Using SCOPE from an AI assistant

SCOPE (S.C.O.P.E., Sample, Cadence, and Offset Parameter Estimator) plans the sample size of pathology AI studies. Its MCP server
lets an AI assistant use the calculator itself: the server opens the SCOPE page, makes the choices the way a person would, and returns
what the page shows. This folder holds everything an assistant needs besides the server.

- **MCP server:** https://samplesize.org/scope/mcp (Streamable HTTP, no sign-in, 14 read-only tools).
- **Calculator:** https://samplesize.org/scope/ (manual: https://samplesize.org/scope/manual/).
- **Privacy policy:** https://samplesize.org/scope/privacy.html. **Terms:** https://samplesize.org/scope/terms.html. **Support:** https://github.com/victorbrodsky/scope/issues.

The server receives only the planning values the assistant sends in a tool call, computes the answer and returns it; it keeps no
accounts or saved plans and does not log tool arguments; it sends usage statistics to Google Analytics (which tools are called, whether they succeed and how long they take, and the Study-design options of a computed plan, never its numbers or any text; see
the privacy policy; to turn them off, add the server as https://samplesize.org/scope/mcp?analytics=off). Never enter patient data. SCOPE plans studies; it is not medical or
regulatory advice.

## Add SCOPE in one or two clicks

The same links as the "Add to my AI" panel of the calculator and its manual (make_install_links.py writes them).

| Assistant | Action | Note |
|:---|:---|:---|
| Claude | [Add the connector](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=SCOPE&connectorUrl=https%3A%2F%2Fsamplesize.org%2Fscope%2Fmcp)<br>[or download the plugin](https://samplesize.org/scope/scope-sample-size-plugin.zip)<br>[and upload it](https://claude.ai/customize/plugins) | The connector form opens filled in: select Add. It brings SCOPE's skill too where Claude loads skills from connectors (beta; Pro, Max and Ultra plans). Or upload the plugin, which brings the connector and the skill together: Add, Upload plugin. |
| Microsoft 365 Copilot (Cowork) | [Download the plugin](https://samplesize.org/scope/scope-sample-size-plugin.zip) | In Cowork: Customize, Plugins, Upload plugin (work accounts with a Microsoft 365 Copilot license; your administrator may need to allow it). |
| ChatGPT | open [chatgpt.com/plugins](https://chatgpt.com/plugins), paste `https://samplesize.org/scope/mcp/chatgpt` | Select +, Add custom MCP server, paste the address, No authentication (plans that allow custom servers). |
| Gemini | open [gemini.google.com/apps](https://gemini.google.com/apps), paste `https://samplesize.org/scope/mcp` | Settings, Connected apps, Add a custom app, paste the address (where Google offers custom apps). |
| Grok | open [grok.com/connectors](https://grok.com/connectors), paste `https://samplesize.org/scope/mcp` | New Connector, Custom, paste the address. |
| Perplexity | open [www.perplexity.ai/plugins](https://www.perplexity.ai/plugins), paste `https://samplesize.org/scope/mcp` | Add custom, Add MCP connector, paste the address, authentication None. |
| Le Chat (Mistral) | open [chat.mistral.ai/connectors](https://chat.mistral.ai/connectors), paste `https://samplesize.org/scope/mcp` | Add Connector, Custom MCP Connector, paste the address, No authentication. |
| GitHub Copilot (VS Code) | [Install in VS Code](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522scope%2522%252C%2522type%2522%253A%2522http%2522%252C%2522url%2522%253A%2522https%253A%252F%252Fsamplesize.org%252Fscope%252Fmcp%2522%257D) | VS Code opens the server page: select Install. |
| Grok Build (formerly Cursor) | Add to Grok Build: `cursor://anysphere.cursor-deeplink/mcp/install?name=scope&config=eyJ1cmwiOiJodHRwczovL3NhbXBsZXNpemUub3JnL3Njb3BlL21jcCJ9` | The app opens the server page: select Install. |
| The skill alone (any assistant that loads Agent Skills) | [Download the skill](https://samplesize.org/scope/scope-sample-size-planning.zip) | Claude: Customize, Skills, Upload a skill. Copilot Cowork: Skills, Upload skill. It needs the connector to compute anything. |
| VS Code Insiders | Install in VS Code Insiders: `vscode-insiders:mcp/install?%7B%22name%22%3A%22scope%22%2C%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fsamplesize.org%2Fscope%2Fmcp%22%7D` |  |
| LM Studio | Add to LM Studio: `lmstudio://add_mcp?name=scope&config=eyJ1cmwiOiJodHRwczovL3NhbXBsZXNpemUub3JnL3Njb3BlL21jcCJ9` |  |
| Goose | Add to Goose: `goose://extension?url=https%3A%2F%2Fsamplesize.org%2Fscope%2Fmcp&type=streamable_http&id=scope&name=SCOPE&description=Sample-size%20planning%20for%20pathology%20AI%20studies` |  |
| Kiro | [Add to Kiro](https://kiro.dev/launch/mcp/add?name=scope&config=%7B%22url%22%3A%22https%3A%2F%2Fsamplesize.org%2Fscope%2Fmcp%22%2C%22disabled%22%3Afalse%2C%22autoApprove%22%3A%5B%5D%7D) |  |
| Claude Code | `claude mcp add --transport http --scope user scope https://samplesize.org/scope/mcp` | The server's skill comes with it (Claude Code 2.1.331 or later): /scope:scope-sample-size-planning. |
| Codex | `codex mcp add scope --url https://samplesize.org/scope/mcp` |  |
| Gemini CLI | `gemini mcp add --transport http --scope user scope https://samplesize.org/scope/mcp` |  |
| Any other MCP client | `https://samplesize.org/scope/mcp` | Streamable HTTP, no sign-in. |

A link that opens the calculator with this list shown, to send to a person: https://samplesize.org/scope/?add-skill

## What is in this folder

| Folder or file | What it is | Used by |
|:---|:---|:---|
| `skills/scope-sample-size-planning/` | The Agent Skill: the workflow an assistant follows (`SKILL.md`) and its references (design guide, inputs, presenting results, limited sample, reviewing a plan, glossary, tool reference). Agent Skills format (https://agentskills.io/specification). | Any host that loads skills; copied into each package below. |
| `claude-plugin/` | Claude plugin: `.claude-plugin/plugin.json`, `.mcp.json` (the server), the skill, README, license, icon. | Claude Code; the Claude plugin directory. |
| `.claude-plugin/marketplace.json` | A one-plugin marketplace whose root is this folder. | Claude Code (`claude plugin marketplace add`). |
| `chatgpt-plugin/` | ChatGPT plugin in the portable Agent Plugins format: `plugin.json` (listing, onboarding skill, review cases), `mcp.json`, the skill, icons. How to ZIP and submit: `chatgpt-plugin/README.md`. | ChatGPT and Codex; the ChatGPT plugin directory. |
| `gemini-extension/` | Gemini CLI extension: `gemini-extension.json` (the server), `GEMINI.md` (the workflow, condensed), the skill. | Gemini CLI. |
| `listing/` | Privacy policy and terms (Markdown and HTML), support page, and `build_html.py` (rebuilds the HTML pages from the Markdown). The directory-submission drafts (listing text, demo-recording script, review test cases) are kept in the development repository. | Directory submissions; the website. |
| `assets/` | The calculator's own icon (an H&E-stained cell) as SVG and square PNGs of 512, 256, 128, 64 and 48 pixels. | Listings, plugins. |

Maintainers check every file of this folder (JSON, the skill's frontmatter, the copies of the skill, placeholders, icon sizes, writing style) with a script kept in the development repository.

The placeholders in double braces (addresses, version, contact) are filled by `apply_mcp_integration.py` when the integration is
applied. Keep the skill in `skills/` as the only original: copy it into the three packages after every change (the checker reports a
copy that differs).

## What works where

| Host | How to connect | Tools | Live calculator in the chat | Skill |
|:---|:---|:---|:---|:---|
| Claude (web, desktop) | Custom connector by URL | All 14 | Where embedded sites are available: for a custom connector, after the person allows the calculator's origin (offered to some organizations); for a directory listing, only under a Verified listing that allows it. Otherwise the link. | Delivered by the connector where Claude loads skills from connectors (Skills over MCP, beta: Pro, Max, Ultra); or upload the skill or the plugin |
| Claude mobile apps | Connectors added on the web or desktop | All 14 | Not documented; the link always works | Through the account |
| Claude Code | `claude mcp add`, or the plugin | All 14 | No (text and links) | Delivered by the server (Claude Code 2.1.331 or later), or in the plugin |
| ChatGPT (web, desktop) | Custom MCP server, or the published plugin | All 14 | Yes, as an MCP App view, when the view's CSP lists the calculator's origin in `frameDomains` (the plugin review checks the iframe) | In the plugin |
| Gemini CLI | The extension, or `gemini mcp add` | All 14 | No (text and links) | In the extension |
| Gemini app | Developer Mode, custom MCP app | All 14 | Not documented | No |
| Grok (grok.com) | Custom MCP connector | All 14 | Not documented | No |
| Grok API, other MCP clients | The server URL as a remote MCP tool | All 14 | Depends on the client | Give the client `SKILL.md` as instructions |

Without a view, `scope_show_calculator` returns the link to the calculator opened on the plan at the chosen section, and every
result carries a share link. Where the calculator is published in the person's language, the assistant passes its code (`language`)
to the tools, and the view and every link open that language's page, with the same plan and the same numbers.

## Claude

### Claude on the web and in the desktop app (Free, Pro, Max, Ultra)

1. Open **Customize > Connectors** (https://claude.ai/customize/connectors).
2. Select **+ Add**, then **Add custom connector**.
3. Name: `SCOPE`. Remote MCP server URL: `https://samplesize.org/scope/mcp` (with its path). Select **Continue**.
4. Authentication: **No sign in**. Select **Add**.
5. In a chat, select **+**, then **Connectors**, and turn SCOPE on for the conversation.

The Free plan allows one custom connector. To add the workflow as a skill, zip the skill folder from its parent folder (the ZIP must
contain `scope-sample-size-planning/SKILL.md`, not `SKILL.md` at its root):

```bash
cd integrations/skills && zip -r scope-sample-size-planning.zip scope-sample-size-planning -x '*/.*'
```

then upload the ZIP under **Customize > Skills** (https://claude.ai/customize/skills) and turn it on.

### Claude Team and Enterprise

An Owner (or, on Enterprise, a member whose role manages the organization's libraries) adds the connector once: **Organization
settings > Connectors**, **Add**, **Custom**, **Web**, then the name, the URL `https://samplesize.org/scope/mcp` and **No sign in**. Members then find the
connector labeled Custom under **Customize > Connectors** and select **Connect**.

### Claude mobile apps

Add the connector on the web or in the desktop app first. Claude's help center lists the mobile apps among the clients whose
connector traffic comes from Anthropic's cloud, but gives no separate steps for them; where the app offers it, turn SCOPE on in the
chat's connector menu.

### Claude Code

Server only:

```bash
claude mcp add --transport http scope https://samplesize.org/scope/mcp
```

Server and skill, as a plugin. For one session from a copy of this folder:

```bash
claude --plugin-dir ./integrations/claude-plugin
```

or install it from the marketplace in this folder:

```bash
claude plugin marketplace add ./integrations
claude plugin install scope-sample-size@scope-tools
```

Check the files with `claude plugin validate ./integrations/claude-plugin`. In a session, `/mcp` shows the server and its tools.

## ChatGPT

1. Open ChatGPT Plugins (https://chatgpt.com/plugins), select the plus button, then **Add custom MCP server**.
2. Name: `SCOPE Sample Size`; description: "Plan the sample size of pathology AI studies".
3. Connection: the MCP server URL with its path, `https://samplesize.org/scope/mcp/chatgpt`; authentication: none. This is the ChatGPT endpoint of the
   same server: Claude and ChatGPT ask for different formats of the view's sandbox domain, so each has its own address.
4. Review the risk warning, select **I understand and want to continue**, then **Create as a plugin**.
5. In a new conversation, type `@` and choose the plugin.

After a server update, open the connection at chatgpt.com/plugins and select **Refresh**. Account and workspace policies decide
whether custom MCP servers can be added. The published plugin (with the skill) is packaged and submitted as described in
`chatgpt-plugin/README.md`.

## Gemini

### Gemini CLI

With the extension (server, context file and skill), from a copy of `gemini-extension/` named after the extension:

```bash
cp -R integrations/gemini-extension ./scope-sample-size
gemini extensions install ./scope-sample-size
```

Server only:

```bash
gemini mcp add --transport http scope https://samplesize.org/scope/mcp
```

Restart Gemini CLI and check with `/mcp`.

### Gemini app

Google documents connecting a custom MCP server in Gemini Apps Developer Mode
(https://developers.google.com/connected-apps/mcp/dev-mode/usage): in Gemini on the web, open **Settings > Gemini Apps Developer
Mode** (or gemini.google.com/devmode), select **+ Create new** in **Choose an app**, enter `https://samplesize.org/scope/mcp` as the **MCP Server URL**,
accept the security confirmation, select **Connect**, name the app and **Connect** again. Google does not state which accounts and
regions have Developer Mode, or whether connected apps show interactive views.

## Grok

### grok.com

Open https://grok.com/connectors, select **New Connector**, then **Custom**, and enter `https://samplesize.org/scope/mcp` (no authentication). On Grok
Business and Enterprise, an admin first provisions the connector for the organization.

### xAI API

The xAI API takes a remote MCP server as a tool (https://docs.x.ai/developers/tools/remote-mcp; Streamable HTTP and SSE are supported,
and the server must be reachable from the internet). Use a current Grok model name:

```bash
curl https://api.x.ai/v1/responses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $XAI_API_KEY" \
  -d '{
    "model": "grok-4.7",
    "input": [
      { "role": "system", "content": "Use the SCOPE tools for every number. Report each card with its interval and quote the methods paragraph verbatim." },
      { "role": "user", "content": "How many cases does an FDA-style validation of a two-class pathology AI classifier need at Se = Sp = 0.95 and a margin of 0.05?" }
    ],
    "tools": [{
      "type": "mcp",
      "server_url": "https://samplesize.org/scope/mcp",
      "server_label": "scope",
      "server_description": "SCOPE sample-size calculator for pathology AI studies"
    }]
  }'
```

For the full workflow, use the body of `skills/scope-sample-size-planning/SKILL.md` as the system message.

## Any other MCP client

Add a remote server with the Streamable HTTP transport (often called `http` or `streamable-http`) at `https://samplesize.org/scope/mcp`, with no
authentication. A common configuration shape is:

```json
{ "mcpServers": { "scope": { "type": "http", "url": "https://samplesize.org/scope/mcp" } } }
```

To inspect the tools by hand, run the MCP Inspector (`npx @modelcontextprotocol/inspector`), choose Streamable HTTP and enter the URL.

## Troubleshooting

| Problem | What to do |
|:---|:---|
| The connector does not connect | Use the full URL with `/mcp`. Choose no authentication. Check the health page: the connector's address with `/mcp` replaced by `/healthz` (for https://samplesize.org/scope/mcp, https://samplesize.org/scope/healthz) returns `{"ok": true, ...}`. |
| The browser shows "Method not allowed" at the MCP URL | Expected: the endpoint accepts POST requests from MCP clients only. |
| The assistant answers without SCOPE | Turn the connector on for the conversation and name it: "Use SCOPE to ...". |
| A result says the interval is still computing | The Monte-Carlo planning interval takes longer than one call. Ask again with the same request after the wait it states; the server finishes it in the background. |
| "Not shown for the current Study design" | The field does not apply to that design; ask the assistant to list the inputs for the design. |
| The calculator view stays empty | The app has not allowed the embedded calculator (see "What works where"). Use the link in the reply. |
| The share link is too long | Ask for the JSON Download (`scope_export_plan`) instead. |
| Results differ from an older plan | Sample sizes can change between versions; the release notes list each change. Open the old link or JSON file to see it as saved. |

Report anything else at https://github.com/victorbrodsky/scope/issues with the assistant you used, the tool, the error and (if it holds no identifiers) the plan's
share link.

## Licenses

The skill, the listing pages and these documents: CC BY-SA 4.0. The calculator and the MCP server: AGPL-3.0-only,
with the additional terms in NOTICE. The S.C.O.P.E. names and logos are trademarks that these licenses do not cover (TRADEMARKS.md):
a connector that serves another server, or a modified one, must use another name and no S.C.O.P.E. icon. A software license is not a
regulatory clearance.
