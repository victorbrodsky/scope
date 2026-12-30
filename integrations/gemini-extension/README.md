# SCOPE Sample Size: Gemini CLI extension

This extension adds the SCOPE MCP server (https://samplesize.org/scope/mcp, Streamable HTTP, no sign-in) to Gemini CLI, a short context file
(`GEMINI.md`) with the rules and the workflow, and the full planning skill (`skills/scope-sample-size-planning/`).

Its manifest follows the Gemini CLI extension reference
(https://github.com/google-gemini/gemini-cli/blob/main/docs/extensions/reference.md): `gemini-extension.json` at the root, the server
under `mcpServers` with `httpUrl` (the Streamable HTTP transport), and `contextFileName`.

## Privacy

The server computes each answer and returns it; it keeps no accounts or saved plans and does not log tool arguments. It sends
usage statistics to Google Analytics: which tools are called, whether they succeed and how long they take, and the Study-design options of a computed plan, never its numbers or any text; the extension names itself to the server (the header X-Scope-Channel in
`gemini-extension.json`), so that its calls are counted apart; adding the header X-Scope-Analytics: off there turns the
statistics off. Privacy policy: https://samplesize.org/scope/privacy.html.

## Install

Gemini CLI expects the extension's folder name to match its `name`, `scope-sample-size`. From a copy of this folder under that name:

```bash
cp -R integrations/gemini-extension ./scope-sample-size
gemini extensions install ./scope-sample-size
```

Restart Gemini CLI, then check with `/extensions list` and `/mcp`. Update after a change with `gemini extensions update scope-sample-size`.

## Without the extension

Add only the server (no context file or skill):

```bash
gemini mcp add --transport http scope https://samplesize.org/scope/mcp
```

## What works

Every tool works. Gemini CLI documents no interactive MCP App views, so use the link that `scope_show_calculator` returns (the
calculator opened on the plan at the chosen section) in a browser.
