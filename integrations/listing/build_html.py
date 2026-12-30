#!/usr/bin/env python3
"""Builds privacy-policy.html and terms-of-use.html from their Markdown sources in this folder (Python 3 standard library only).

The Markdown uses a small subset: '# ' and '## ' headings ('## Title {#anchor}' gives the heading an id), whole-line HTML comments
(kept as they are), paragraphs, '- ' and '1. ' lists (continuation lines indented), **bold**,
`code`, [text](url), and bare https:// addresses or {{..._URL}} placeholders, which become links ({{CONTACT_EMAIL}} becomes a mailto
link). Run it after editing either Markdown file:  python3 integrations/listing/build_html.py
Each page links back to the calculator at its top and at its foot ("./", the calculator beside the page; a page opened from a file
links "index.html", since a folder address does not open it there). The pages are the English source of their language versions
(#748, document type "privacy"): a hidden line says that a translation yields to the English version, and the language build shows
it; the site's address in the footer is marked translate="no": the English site's address (#762: no placeholder is ever
published), which a deployment with analytics replaces by its own address for the page's language (the link marked
data-scope-site-address; mcp/scripts/site_analytics.mjs).
"""
import html
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
PAGES = [('privacy-policy.md', 'privacy-policy.html', 'SCOPE Privacy Policy'), ('terms-of-use.md', 'terms-of-use.html', 'SCOPE Terms of Use')]

CSS = """:root { --bg: #ffffff; --fg: #1d1d1f; --muted: #5a5a60; --accent: #6b1e2a; --rule: #e3dcdc; --code: #f5eeee; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg: #171516; --fg: #ece8e8; --muted: #b3aaab; --accent: #e0b088; --rule: #3a3234; --code: #2a2425; } }
:root[data-theme="dark"] { --bg: #171516; --fg: #ece8e8; --muted: #b3aaab; --accent: #e0b088; --rule: #3a3234; --code: #2a2425; }
html { -webkit-text-size-adjust: 100%; }
body { margin: 0; background: var(--bg); color: var(--fg); font: 17px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
main { max-width: 720px; margin: 0 auto; padding: 32px 16px 64px; }
h1 { font-size: 1.9rem; line-height: 1.25; margin: 0 0 4px; color: var(--accent); }
h2 { font-size: 1.2rem; margin: 2rem 0 0.5rem; padding-top: 1rem; border-top: 1px solid var(--rule); }
p, li { overflow-wrap: anywhere; }
.updated { color: var(--muted); margin-top: 0; }
a { color: var(--accent); }
code { background: var(--code); padding: 0 4px; border-radius: 4px; font-size: 0.92em; }
ul, ol { padding-left: 1.4rem; }
li { margin: 0.3rem 0; }
footer { margin-top: 3rem; color: var(--muted); font-size: 0.9rem; }
.back { margin: 0 0 1.25rem; font-size: 0.95rem; }
.back-link { color: var(--accent); font-weight: 600; text-decoration: none; }
.back-link:hover, .back-link:focus-visible { text-decoration: underline; text-underline-offset: 2px; }
footer .back { margin: 0 0 0.6rem; }
.translation-note { color: var(--muted); font-style: italic; }"""
SITE = 'https://samplesize.org/scope/'   # the English site's address in the footer (#762); the deployment writes its own
BACK = '<a class="back-link" href="./" data-file-href="index.html">\u2190 S.C.O.P.E. calculator</a>'
FILE_LINKS = "<script>if(location.protocol==='file:')document.querySelectorAll('a[data-file-href]').forEach(function(a){a.setAttribute('href',a.getAttribute('data-file-href'));});</script>"


def inline(t):
    t = html.escape(t, quote=False)
    t = re.sub(r'`([^`]+)`', r'<code>\1</code>', t)
    t = re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', t)
    t = re.sub(r'\[([^\]]+)\]\(([^)\s]+)\)', lambda m: '<a href="%s">%s</a>' % (m.group(2), m.group(1)), t)
    # bare addresses and URL placeholders (not already inside an href or a link text)
    t = re.sub(r'(?<!href=")(?<![">])(https://[^\s<),;]+[^\s<),;.]|\{\{[A-Z_]*URL\}\}[^\s<),;]*[^\s<),;.]|\{\{[A-Z_]*URL\}\})',
               lambda m: '<a href="%s">%s</a>' % (m.group(1), m.group(1)), t)
    t = t.replace('{{CONTACT_EMAIL}}', '<a href="mailto:{{CONTACT_EMAIL}}">{{CONTACT_EMAIL}}</a>')
    t = re.sub(r'(?<![\w.%+:/">@-])([A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})(?![\w-])', r'<a href="mailto:\1">\1</a>', t)   # a filled address (fill_contact_details.py) is linked as the placeholder was
    return t


def convert(md):
    out, para, lst = [], [], None

    def flush_para():
        if para:
            out.append('<p>%s</p>' % inline(' '.join(para)))
            para.clear()

    def close_list():
        nonlocal lst
        if lst:
            out.append('<li>%s</li>' % inline(' '.join(lst['item'])))
            out.append('</%s>' % lst['tag'])
            lst = None

    title = None
    for raw in md.splitlines():
        line = raw.rstrip()
        if not line.strip():
            flush_para()
            close_list()
            continue
        m_ul, m_ol = re.match(r'^- (.*)$', line), re.match(r'^\d+\. (.*)$', line)
        if re.match(r'^<!--.*-->$', line.strip()):   # #725: a comment (the analytics choices the policy describes), kept as it is
            flush_para(); close_list(); out.append(line.strip())
        elif line.startswith('# '):
            flush_para(); close_list(); title = line[2:].strip(); out.append('<h1>%s</h1>' % inline(title))
        elif line.startswith('## '):
            flush_para(); close_list()
            hm = re.match(r'^(.*?)\s*\{#([A-Za-z][\w-]*)\}$', line[3:].strip())   # "## Title {#anchor}" (#725)
            out.append('<h2 id="%s">%s</h2>' % (hm.group(2), inline(hm.group(1))) if hm else '<h2>%s</h2>' % inline(line[3:].strip()))
        elif m_ul or m_ol:
            flush_para()
            tag = 'ul' if m_ul else 'ol'
            if lst and lst['tag'] != tag:
                close_list()
            if not lst:
                lst = {'tag': tag, 'item': []}
                out.append('<%s>' % tag)
            elif lst['item']:
                out.append('<li>%s</li>' % inline(' '.join(lst['item'])))
            lst['item'] = [(m_ul or m_ol).group(1)]
        elif lst and raw.startswith('  '):
            lst['item'].append(line.strip())
        elif line.startswith('Last updated:'):
            flush_para(); close_list(); out.append('<p class="updated">%s</p>' % inline(line))
        else:
            close_list(); para.append(line.strip())
    flush_para()
    close_list()
    return title, '\n'.join(out)


def body_with_note(dst):
    """The page's body, with the line a language version shows (hidden here): it yields to this English page."""
    note = ('<p class="translation-note" hidden>This page is a translation of the <a href="../%s">English version</a>. Where they '
            'differ, the English version applies.</p>' % ('privacy.html' if dst.startswith('privacy') else 'terms.html'))
    lines = body.split('\n')
    at = next((i + 1 for i, l in enumerate(lines) if l.startswith('<p class="updated">')), 1)   # after "Last updated"
    return '\n'.join(lines[:at] + [note] + lines[at:]).replace('%', '%%')


for src, dst, title in PAGES:
    with open(os.path.join(HERE, src), encoding='utf-8') as f:
        h1, body = convert(f.read())
    page = ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
            '<title>%s</title>\n<meta name="description" content="%s for the SCOPE MCP server and its assistant integrations.">\n'
            '<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;utf8,%s">\n'
            '<style>\n%s\n</style>\n</head>\n<body>\n<main>\n<nav class="back" aria-label="SCOPE">' + BACK + '</nav>\n'
            + body_with_note(dst) +
            '\n<footer><p class="back">' + BACK + '</p><span translate="no">SCOPE: <a href="' + SITE + '" data-scope-site-address>' + SITE + '</a>.</span> '
            '<span>This page is released under CC BY-SA 4.0.</span></footer>\n</main>\n' + FILE_LINKS + '\n</body>\n</html>\n') % (
        html.escape(title), html.escape(h1 or title),
        "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='15.5' fill='%236B1E2A'/%3E"
        "%3Cellipse cx='14.5' cy='15.5' rx='9.2' ry='8.4' fill='%23F5E0E5' transform='rotate(-12 14.5 15.5)'/%3E"
        "%3Cellipse cx='12.5' cy='14' rx='4.5' ry='3.9' fill='%234A1820' transform='rotate(-12 12.5 14)'/%3E"
        "%3Ccircle cx='11.5' cy='13.2' r='1.3' fill='%23D9A77A'/%3E%3C/svg%3E",
        CSS)
    with open(os.path.join(HERE, dst), 'w', encoding='utf-8') as f:
        f.write(page)
    print('wrote', dst)
