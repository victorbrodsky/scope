# SCOPE Sample Size: Gemini CLI extension

This extension adds the SCOPE MCP server (https://samplesize.org/scope/mcp, Streamable HTTP, no sign-in) to Gemini CLI, a short context file
(`GEMINI.md`) with the rules and the workflow, and the full planning skill (`skills/scope-sample-size-planning/`).

Its manifest follows the Gemini CLI extension reference
(https://github.com/google-gemini/gemini-cli/blob/main/docs/extensions/reference.md): `gemini-extension.json` at the root, the server
under `mcpServers` with `httpUrl` (the Streamable HTTP transport), and `contextFileName`.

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
