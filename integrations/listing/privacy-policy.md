# SCOPE privacy policy

Last updated: December 6, 2026

This policy covers the SCOPE MCP server at https://samplesize.org/scope/mcp, which lets AI assistants (such as Claude, ChatGPT, Gemini and Grok) use the
SCOPE sample-size calculator, and the SCOPE plugins, extension and skill that connect to it. The calculator page at
https://samplesize.org/scope/ is covered in the section "The calculator page".

## In short

- There are no accounts and no sign-in. We do not ask who you are.
- The server receives the planning values that the assistant sends in a tool call, computes the answer, and returns it. It does not
  store them in a database or a file, and it does not write them to its logs.
- The server sets no cookies and uses no analytics or advertising trackers.
- SCOPE needs planning values only. Do not enter patient data, names, record numbers or other identifiers.
- A share link carries a plan's inputs in its address. When it is opened, the address can appear in the web host's request logs
  and in browser history.

## What the server receives

When your assistant calls a SCOPE tool, the server receives the tool's arguments. These are planning values for a study, for example
an anticipated sensitivity, a margin, a class mix, a budget, or a share link that encodes such values. They can also include free
text you choose to give, such as a class name or a system name.

Your connection also delivers the usual request metadata to the server and to the hosting provider that runs it: the IP address the
request comes from (often your assistant provider's, not yours), the time, the address requested, the response status and size, and
technical headers such as the user agent.

## How the server uses it

- **To compute the answer.** The server opens the SCOPE calculator in a browser on the server, applies the values, reads the result
  and returns it to your assistant. Your values are not sent to anyone else.
- **To finish long calculations.** When a planning interval takes longer than one call, the server keeps that calculation running for
  up to 3 minutes. It keeps finished results in memory for up to 10 minutes, so that the same call made again gets the finished
  result. This memory is never written to disk and is cleared when the server restarts.
- **To run and protect the service.** The server's own logs record tool names, timings, sizes and error codes, never tool arguments.
  The hosting provider records request metadata to operate and secure its platform.

We do not sell, rent or share the values you send, and we do not use them to build profiles, to train models or for advertising.

## Who else processes data

- **Your AI assistant's provider** (for example Anthropic, OpenAI, Google or xAI) processes your conversation, including what you ask
  it to send to SCOPE and what SCOPE returns, under that provider's own privacy policy.
- **The hosting provider** of the server processes request metadata as described above, under its own terms.

## Retention

- Tool arguments and results: in memory only, for the length of the call, plus up to 10 minutes for a cached result.
- Server logs (tool names, timings, sizes, error codes) and the hosting provider's request logs: kept for 30 days (the default
  retention of Google Cloud Logging, where the service runs), and used only to operate, secure and fix the service.

## The calculator page

The calculator at https://samplesize.org/scope/ is a static web page. Its calculations run in your browser, and it submits no inputs on its own.
Its fonts are part of the page, so it requests no fonts from other servers. When it is online it may load its own manual and release-notes files. The earlier versions kept in the legacy archive still load their fonts from Google Fonts (Google then receives your IP address and browser details), because they are kept exactly as they were published. The page at https://samplesize.org/scope/ and its GitHub Pages mirror also read
https://samplesize.org/scope/version.json, a small file that names the current version (the same site also answers at its hosting
provider's own addresses, https://scope-sample-size.web.app/scope/ and https://scope-sample-size.firebaseapp.com/scope/, and reads
the file there). A copy of the page opened anywhere else (a
saved file, another site) first asks whether to check for a newer version and reads that file only if you agree; an earlier version
kept in the legacy archive does not read it. The request carries no input and no cookie, nothing is stored in your browser, and it
appears in the hosting provider's request logs like any page request. The MCP server reads the same file (once at start and every six
hours) to tell an assistant whether its calculator is the published version. A share link carries the plan's inputs in its address: when you open it, those inputs are sent to the
host of the page as part of the address and can appear in its request logs and in your browser history. Anyone with a share link can
read its inputs, so keep identifiers out of plans you share.

When an assistant shows the calculator inside the chat, the page is loaded from https://samplesize.org/scope/ into your chat window. It reports
the current design, the inputs you changed and the headline result to the chat window only, so that your assistant can follow what
you do; it acts on no message.

## Your choices

- Use SCOPE without the assistant: open the calculator in a browser, or save the page and use it offline.
- Remove the SCOPE connector, plugin or extension from your assistant at any time.
- Because we keep no accounts and no saved plans, there is nothing stored about you to look up, correct or delete. If you think a
  log entry relates to you, contact us and we will help.

## Children

SCOPE is a professional study-planning tool. It is not directed to children, and we do not knowingly receive information from
children.

## Changes

We will post any change to this policy on this page and update the date at the top.

## Contact

Questions about this policy: victorbrodsky@gmail.com. Support: https://github.com/victorbrodsky/scope/issues.
