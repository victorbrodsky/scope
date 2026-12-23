# SCOPE privacy policy

<!-- scope-site-analytics tag=ga4 events=inputs audience=everyone mcp=calls fonts=local -->
<!-- scope-site-404-analytics -->

Last updated: December 20, 2026

This policy covers the SCOPE website at https://samplesize.org/scope/ (the calculator and its user manual, in English and in the
other languages the site offers, for example https://samplesize.org/scope/es/, its release notes, and the earlier versions kept at
https://samplesize.org/legacy/scope/) and the SCOPE MCP server at https://samplesize.org/scope/mcp, which lets AI assistants use the
SCOPE sample-size calculator, together with the SCOPE plugins, extension and skill that connect to it.

## In short

- There are no accounts and no sign-in. We do not ask who you are.
- The calculator runs in your browser and is designed not to send what you type on its own. With your permission, the website's
  analytics includes what you enter: the numbers and choices, and the names you give to the rows of its tables (meant for class,
  label and stratum titles, not for information about patients), filtered before they are sent to remove e-mail and web addresses,
  dates, telephone numbers and runs of four or more digits (see "Google Analytics on the website"). Please do not type personal
  information into the calculator. A share link carries a plan only when you choose to open or send it (see "The
  website").
- With your permission, the website uses Google Analytics to count visits and to see which pages, features, study designs and input values are used, so that we know what to improve.
  Without your permission, the site is designed not to load Google Analytics or set its cookies. You can change your choice at any
  time with "Cookie settings" at the bottom of each page.
- We also count visits from our hosting provider's request logs, without cookies, as daily totals only; these counts are not shown on
  the site (see "The website").
- The MCP server receives the planning values that your assistant sends in a tool call, computes the answer and returns it. It is
  designed to keep them in memory only, for the call and a short cache (see "Retention"), and not in a database, a file or its logs.
- The MCP server sends us usage statistics through Google Analytics: which tools are called, how long they take, whether they
  succeed, which Study-design options and preset a call uses, and in which language the answer's links open. It is designed to leave
  out the numbers and text of your planning values, your IP address and anything that identifies you.
- SCOPE needs planning values only. Do not enter patient data, names, record numbers or other identifiers.

## Who is responsible

SCOPE is a free, open-source project of Victor Brodsky, MD, who decides how the data described here are used (the "controller" under
the EU and UK General Data Protection Regulation). Contact: https://github.com/victorbrodsky/scope/issues.

## The website

The calculator at https://samplesize.org/scope/ is a static web page. Its calculations run in your browser, and it is designed not
to submit inputs on its own.
Its fonts are part of the page, so it does not request fonts from other servers. When it is online it may load its own manual,
release-notes and guided-tour files. The earlier versions kept in the legacy archive still load their fonts from Google Fonts (Google
then receives your IP address and browser details), because they are kept exactly as they were published.
The page at https://samplesize.org/scope/ and its mirror also read https://samplesize.org/scope/version.json, a small
file that names the current version (the same site also answers at its hosting provider's own addresses, and reads the file there).
A copy of the page opened anywhere else (a saved file, another site) first asks whether to check for a newer version and reads that
file only if you agree; an earlier version kept in the legacy archive does not read it. That request is designed to carry no input
and no cookie.

Our hosting provider receives the usual details of each request (the IP address, the time, the address requested, the referring page
and the browser) to deliver and protect the site. We may review these request logs, including requests for addresses that do not
exist, to find broken links and to protect the site against automated probing; the copy that we can read is kept for up to 30 days.
For this review we rely on our legitimate interest in keeping the site working and secure (Article 6(1)(f) of the GDPR).

We also count visits from these request logs, without cookies and without storing anything in your browser, for every visitor
whatever the cookie choice: a script that we run reads the logs and keeps only daily totals (page views per page and language, an
estimate of the number of distinct visitors, and the share of requests from search engines, other automated clients and AI
assistants). To estimate distinct visitors it turns each request's IP address and browser details into a one-way code with a random
key that is made for that run and discarded at its end; neither the addresses nor the codes are kept. These totals are not shown on
the site. We rely on our legitimate interest in knowing how much the site is used (Article 6(1)(f) of the GDPR).

Your choice in the cookie banner is kept in this browser's local storage (not a cookie) for 24 months, so that you are not asked
again; it stays on your device. One choice applies to every page of the site, in every language: the calculator, the manual and these
pages. The page also keeps a few working details in your browser, on your device: the languages it found for its language menu
and, if you answer its language suggestion with "No, thanks", that answer, for the browser session, or for 18 months if you have
allowed analytics. On the notice of an earlier version, "Hide this notice" keeps its time in your browser for one hour.

A share link carries the plan's inputs in its address: when you open it, those inputs are sent to the host of the page as part of
the address and can appear in its request logs and in your browser history. Anyone with a share link can read its inputs, so keep
identifiers out of plans you share.
The site is designed so that Google Analytics receives neither the link nor the plan it carries; with your permission it counts only
the values you enter yourself (see below).

When an assistant shows the calculator inside the chat, the page is loaded from https://samplesize.org/scope/ into your chat window.
It is designed to report the current design, the inputs you changed and the headline result to the chat window only, so that your
assistant can follow what you do, and not to act on messages from the chat. Inside the chat the page shows no cookie banner and does
not load analytics.

## Google Analytics on the website {#site-analytics}

The site is designed to load Google's tag (from googletagmanager.com) only after you choose "Allow analytics" in the cookie banner or
in "Cookie settings". If you decline, or if your browser sends the Global Privacy Control signal and you have not chosen otherwise,
the site does not load Google Analytics or set its cookies.

What it records: the pages you view (their address without the part after "?" or "#", so that a share link's inputs are left out),
the language of each page and whether it is the calculator or the manual, when and for how long, the site that linked to you or the
campaign label of the link you followed (for example a visit through samplesize.ai), your country and language, the type of device,
browser and operating system, and which features, Study-design options and presets are used, and the numbers and choices you enter (in the input parameters, the class composition, the interval dials, the methods menus and the limited-sample section) with the values they replaced, and the names you give to table rows, shortened and with e-mail and web addresses, dates and long numbers removed.
On the page that answers an address that does not exist ("Page not found"), it also records the address that was asked for (its path only, without the part after "?" or "#", shortened to 100 characters, with any e-mail address or long number in it replaced) and whether the visitor came from a page of this site, from another site (whose address alone is recorded) or from neither.

What you enter: each number, option and switch you change in the input parameters (with the class, label, grade, bin and strata
tables), the uncertainty-interval dials, the menus of the methods section and the limited-sample section (the budget, the Available
counts and the trade-off sliders), with the value it replaced and its default; and the names you give to the rows of the class,
label, grade, bin and strata tables. These fields are meant for the titles of classes, labels, grades and strata, not for
information about individual patients, and the names are filtered before they are sent: the site is designed to replace anything
that looks like an e-mail address, a web address, a date, a telephone number or a run of four or more digits, and to shorten a
name to 100 characters. The
free-text fields of the methods section (the system's description, the reference standard and a custom feasibility statement) are
not included. Google's terms do not allow us to send Google information that identifies a person, so please do not type any into
the calculator. We use these values to learn what the calculator is used for (which designs, assumptions and table rows people plan
with), so that we can improve its defaults, presets and features, and never to identify anyone.

How: Google Analytics sets two cookies, `_ga` and `_ga_<id>`, which tell your browser's visits apart. The site sets their lifetime
to 24 months at most; your browser may delete them sooner. Google Analytics uses your IP address to estimate your country; Google
states that it does not log or store the IP addresses of users in the EU.

Our settings: we have turned off advertising features, Google signals, ad personalization and the sharing of our data with Google
for its own products, and we have set Google Analytics to keep event-level data for 14 months; after that, only aggregated reports
remain.

Legal basis: your consent (Article 6(1)(a) of the GDPR and the rules on cookies of the ePrivacy Directive and the UK's PECR). You
can withdraw it at any time, as easily as you gave it; that does not affect the measurement made before.

Google processes these data for us as our processor, under its data processing terms. How Google uses information from the sites and
apps that use its services: [How Google uses data when you use our partners' sites or apps](https://policies.google.com/technologies/partner-sites).

The cookie banner and its settings are shown in the language of the page you are reading, and they summarize this policy. This
policy is written in English; where a translation and the English text differ, the English text applies.

Your choice: change it at any time with "Cookie settings" at the bottom of each page. Google also offers a browser add-on that blocks
Google Analytics on every site: https://tools.google.com/dlpage/gaoptout.

## What the MCP server receives

When your assistant calls a SCOPE tool, the server receives the tool's arguments. These are planning values for a study, for example
an anticipated sensitivity, a margin, a class mix, a budget, or a share link that encodes such values. They can also include free
text you choose to give, such as a class name or a system name.

Your connection also delivers the usual request metadata to the server and to the hosting provider that runs it: the IP address the
request comes from (often your assistant provider's, not yours), the time, the address requested, the response status and size, and
technical headers such as the user agent.

## How the MCP server uses it

- **To compute the answer.** The server opens the SCOPE calculator in a browser on the server, applies the values, reads the result
  and returns it to your assistant.
- **To finish long calculations.** When a planning interval takes longer than one call, the server keeps that calculation running
  for up to 3 minutes. It keeps finished results in memory for up to 10 minutes, so that the same call made again gets the finished
  result. It is designed to keep this memory off disk; a restart of the server clears it.
- **To run and protect the service.** The server's own logs are designed to record tool names, timings, sizes and error codes, and
  not tool arguments. The hosting provider records request metadata to operate and secure its platform.
- **To learn how SCOPE is used.** For each call the server sends Google Analytics the tool's name, the address used (the general one
  or ChatGPT's), the kind of client (for example "claude" or "chatgpt", from the user agent, which is not sent itself), the package
  the connection came from when a SCOPE plugin or extension names it (for example "claude-plugin"), whether the call succeeded and
  how long it took, the calculator's version, and the language of the calculator page that the answer links to and the language
  your assistant asked for (each as a language code, such as "es"). For a call that computes a plan it also sends the plan's
  Study-design options and the preset's identifier (for example "autonomous" or "validation"), and the plan's status; never its
  numbers or text. These statistics are marked as coming from the MCP server, so that they are counted apart from visits to the
  website. To use the server without them, add it with the address https://samplesize.org/scope/mcp?analytics=off (for ChatGPT,
  https://samplesize.org/scope/mcp/chatgpt?analytics=off); a connection that sends the header `X-Scope-Analytics: off`, `Sec-GPC: 1`
  or `DNT: 1` is not counted either.

These usage statistics are designed to leave out free text (class, label or stratum names, system names, units), share links, your
IP address, the user agent and anything else that identifies you or your conversation: each call is recorded under a new random
number, so that the statistics do not link calls to each other or to a person. We have set Google Analytics to keep them for 14 months
as event-level data; after that, only aggregated reports remain. We rely on our legitimate interest in improving a free tool; to the
extent the statistics could relate to a person, you can object by contacting us. Google processes them for us as our processor, as
described above. We do not sell or rent the values you send, and we do not use them to build profiles, to train models or for
advertising.

## Who else processes data

- Your AI assistant's provider (for example Anthropic, OpenAI, Google or xAI) processes your conversation, including what you ask it
  to send to SCOPE and what SCOPE returns, under that provider's own privacy policy.
- Our hosting provider processes request metadata, as described above, under its own terms.
- Google, as our processor for Google Analytics, processes the website's analytics data and the MCP server's usage statistics, as
  described above.

## Transfers outside Europe

Our hosting provider and Google may process these data in the United States and in other countries. Google LLC is listed as a
participant in the EU-US Data Privacy Framework, its UK Extension and the Swiss-US Data Privacy Framework
(https://www.dataprivacyframework.gov), and Google's data processing terms describe the safeguards it applies to such transfers. If
that changes, we will update this section.

## Retention

- Tool arguments and results: by design, in memory only, for the length of the call, plus up to 10 minutes for a cached result.
- The visit counts made from the request logs: daily totals only, which describe no person, for as long as they are useful.
- The server's own logs (tool names, timings, sizes, error codes): 30 days, the default retention of the logging service it uses. The
  hosting provider keeps its own request logs under its retention rules; the copy of the website's request logs that we can read and
  review: up to 30 days.
- Google Analytics: event-level data for 14 months (our setting); aggregated reports for as long as the analytics property exists.
- Your cookie choice: in your browser, for 24 months. The page's working details: for the browser session, and a "No, thanks" to the
  language suggestion for 18 months if you have allowed analytics.

## Your rights and choices

- Under the EU and UK GDPR and the Swiss data protection act you may ask us to give you, correct or delete personal data about you,
  to restrict or object to its use, and to receive it in a portable form. You may withdraw your consent to analytics at any time;
  that does not affect what was done before. You may also complain to a data protection authority (in the EU, the authority of your
  country; in the United Kingdom, the ICO; in Switzerland, the FDPIC).
- Because we keep no accounts and no saved plans, we usually cannot tell which data are yours. If you send us the value of your
  `_ga` cookie, we will use Google Analytics' deletion tool for the data linked to it. If you think a log entry relates to you,
  contact us and we will look into it. For a request you prefer not to make in public, open an issue without personal details and
  say how you would like us to reach you: you may name a contact method of your choice that need not reveal who you are, and we will
  answer through it.
- Providing these data is not required to use SCOPE, and no decision is made about you by automated means.
- Use SCOPE without analytics: decline in the cookie banner, or save the page and use it offline (a saved copy is designed not to load
  analytics).
- Use SCOPE without the assistant: open the calculator in a browser. Remove the SCOPE connector, plugin or extension from your
  assistant at any time.

## Children

SCOPE is a professional study-planning tool. It is not directed to children, and we do not knowingly receive information from
children.

## Changes

We will post any change to this policy on this page and update the date at the top. When a change affects what the cookie question
asks, the site asks again.

## Contact

Questions about this policy and support: https://github.com/victorbrodsky/scope/issues.
