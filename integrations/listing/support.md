# SCOPE support

## Get help

- Questions, bugs and requests: https://github.com/victorbrodsky/scope/issues
- Email: victorbrodsky@gmail.com
- Connection guide for every assistant: https://github.com/victorbrodsky/scope/blob/main/integrations/README.md
- The calculator: https://samplesize.org/scope/; its manual: https://samplesize.org/scope/manual/

When you report a problem, include:

1. the assistant and app you used (for example Claude on the web, ChatGPT, Gemini CLI);
2. what you asked and which SCOPE tool failed, with the error message;
3. the SCOPE version (ask the assistant to call `scope_about`, or see the calculator's release notes);
4. a share link to the plan, if the plan contains no identifiers. Never send patient data.

## Check the service

- Health: the address of the MCP endpoint with `/mcp` replaced by `/healthz` (for https://samplesize.org/scope/mcp, https://samplesize.org/scope/healthz)
  answers with a short JSON status.
- The MCP endpoint itself answers POST requests only. Opening https://samplesize.org/scope/mcp in a browser shows "Method not allowed", which is expected.

## Common problems

| Problem | What to do |
|:---|:---|
| The assistant does not use SCOPE | Make sure the connector, plugin or extension is enabled for the conversation, then name it ("Use SCOPE to ..."). |
| "Connection failed" when adding the server | Use the full address with its path, https://samplesize.org/scope/mcp, and choose no authentication. |
| A result says the interval is still computing | Wait the seconds it states and ask again with the same request; the server finishes the simulation in the background. |
| A field is refused as "not shown for the current Study design" | The field does not apply to that design. Ask the assistant to list the inputs for the design. |
| The calculator does not appear inside the chat | Not every app shows embedded views. Open the link the assistant gives instead. |
| The numbers differ from an older plan | SCOPE versions can change sample sizes; the release notes list each change. Open the old plan's link or JSON file: SCOPE migrates older plans and adds a note where an input did not exist then. |
| A share link is too long | Ask for the JSON Download instead. |

## Scope of support

SCOPE plans studies. We cannot review individual protocols, give medical or regulatory advice, or analyze study data.
