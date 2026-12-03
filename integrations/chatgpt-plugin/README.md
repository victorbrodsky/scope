# SCOPE Sample Size: the ChatGPT plugin package

This folder is the plugin package for ChatGPT (and Codex) in the portable Agent Plugins format, with the OpenAI settings under
`extensions.com.openai` in `plugin.json`. It holds:

| Path | What it is |
|:---|:---|
| `plugin.json` | The manifest: identity, listing text, links, icons, the onboarding skill, the five positive and three negative review cases, release notes. |
| `mcp.json` | One remote MCP server, `scope`, at https://samplesize.org/scope/mcp/chatgpt (Streamable HTTP; the ChatGPT endpoint of the server, whose view metadata carries the origin ChatGPT asks for). It declares no authentication block: the published Agent Plugins schema allows only `type`, `url` and `headers` on a Streamable HTTP server, and OpenAI's complete example omits it too. Choose "no authentication" when you connect the server in the portal. |
| `skills/scope-sample-size-planning/` | The planning skill (`SKILL.md` and its `references/`). It is also the onboarding skill. |
| `assets/icon.png`, `assets/logo.png` | The composer icon (256 by 256) and the listing logo (512 by 512), square PNGs of the calculator's own icon. |

The schema follows the OpenAI documentation of 2026-11-28: [Package your plugin](https://developers.openai.com/plugins/build/plugins)
and [Upload and submit your plugin](https://developers.openai.com/plugins/deploy/submission) (field reference and limits).

## 1. Try the server in ChatGPT first (no package needed)

1. Go to [ChatGPT Plugins](https://chatgpt.com/plugins).
2. Select the plus button, then **Add custom MCP server**.
3. Enter a name ("SCOPE Sample Size") and a description ("Plan the sample size of pathology AI studies").
4. Under **Connection**, enter the MCP server URL with its path: https://samplesize.org/scope/mcp/chatgpt. Choose no authentication.
5. Review the risk warning and select **I understand and want to continue**.
6. Select **Create as a plugin**, then review the 14 tools it discovered.
7. In a new conversation, type `@` and pick the plugin, then try the prompts in `plugin.json` (`review.test_cases`).

After a server change, open the connection at chatgpt.com/plugins and select **Refresh**. Account and workspace policies decide
whether custom MCP servers can be added.

## 2. Make the ZIP

The placeholders in these files are filled by `apply_mcp_integration.py`. Check that none is left, then zip the package with
`plugin.json` at the root of the archive (no enclosing folder, no hidden files, no README):

```bash
cd integrations/chatgpt-plugin
if grep -rnE '\{\{[A-Z_]+\}\}' plugin.json mcp.json skills; then
  echo "fill the placeholders above first"
else
  zip -r -X ../scope-sample-size-chatgpt.zip plugin.json mcp.json skills assets -x '.*' -x '*/.*'
  unzip -l ../scope-sample-size-chatgpt.zip
fi
```

The package contains no `.app.json` and no hooks: packages with either cannot be submitted.

## 3. Upload and submit

1. Complete individual or business verification under the organization settings of platform.openai.com. The directory shows the name
   of the verified identity.
2. Open [platform.openai.com/plugins](https://platform.openai.com/plugins) and select **Upload new or existing plugin**; choose the
   developer identity; select **Upload plugin** and choose the ZIP.
3. **Metadata & Skills**: wait for the checks and the skill scan (up to two hours); fix any finding in the package and upload again.
4. **MCPs**: select the `scope` server, then **Connect**. Complete the domain verification (section 4), connect, and wait for the
   tool scan. Every tool must declare `readOnlyHint`, `destructiveHint` and `openWorldHint` explicitly (the SCOPE tools declare true,
   false, false).
5. **Review information**: the eight test cases and the release notes are imported from `plugin.json`. Add the demo-recording URL
   (`review.demo_recording_url`, required for review; its script is kept in the development repository) either in `plugin.json` before
   zipping or in the dashboard. No reviewer credentials are needed: the server has no sign-in.
6. The calculator view embeds the calculator page in an iframe. Give the iframe justification when you submit: "The view shows the
   SCOPE calculator itself, served from https://samplesize.org, the same registrable domain as the MCP server, so the person can see and
   adjust the plan the tools computed. The page only reports its state to the view and acts on no message; apart from optional
   Google Fonts it loads nothing from third parties."
7. Select **Submit for review** and complete the policy attestations. After approval, select **Publish plugin**.

Later server changes are scanned daily (or on **Rescan**). Changes to the listing text, icons or the skill need a new ZIP with a
higher `version`.

## 4. Domain verification

The portal shows a challenge token. The challenge URL is `https://<host>/.well-known/openai-apps-challenge`, on the MCP host or an
eligible parent domain, served over HTTPS as plain text containing only the token (not JSON). The SCOPE server serves it when its
environment variable `OPENAI_APPS_CHALLENGE` holds the token: set it on the deployment, redeploy, check with
`curl https://<host>/.well-known/openai-apps-challenge`, then select **Verify** in the portal.

## 5. Before you submit

- The four listing URLs (website, support, privacy policy, terms) must be public HTTPS pages of the same publisher:
  https://samplesize.org/scope/, https://github.com/victorbrodsky/scope/issues, https://samplesize.org/scope/privacy.html, https://samplesize.org/scope/terms.html. The privacy policy and terms are in `../listing/`.
- The MCP view resource needs `_meta.ui.domain` (a dedicated origin, unique to this plugin) for a plugin with UI, and its CSP must
  declare the calculator's origin in `frameDomains`.
- Run every review case against the production server and keep the results.
