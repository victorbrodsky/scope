#!/usr/bin/env python3
"""#691: a new version everywhere, and the version it replaces kept, unchanged, as a legacy copy (optional, decided per release).

Run from the root of the development repository (not the public one). Subcommands:

  plan     --new 93.37 [--previous 93.36]
           prints the ordered steps of a release with the commands, and the questions to answer at each release.
  archive  93.36 [--ref v93.36] [--public https://github.com/victorbrodsky/scope] [--full] [--compare-live https://samplesize.org/scope/]
                 [--zenodo auto|none|RECORD] [--zenodo-zip PATH] [--force]
           copies the version AS THE PUBLIC REPOSITORY HOLDS IT at its release tag (never the private development tree) into
           legacy/scope/093.36/ and writes legacy/scope/093.36.json (source repository, tag, commit, and every file's path, size,
           SHA-256 and git blob id). By default the copy is the set of files the site serves (the calculator, its readable source,
           the release notes, the manual, the tour, llms.txt, CITATION.cff, the license files, privacy.html and terms.html), at the
           paths where the site serves them; --full copies the whole public tree. Each file is checked against the public tree's git
           blob id, read separately from GitHub's API. --compare-live compares each file with what the live site serves (before the
           new version replaces it). --zenodo auto (the default) finds the Zenodo record of the same version among the versions of
           S.C.O.P.E.'s record (concept 10.5281/zenodo.24771970) and compares every file the record's archive also holds
           (frozen-build/release/); --zenodo-zip uses a local copy of the record's zip when its MD5 equals the record's (or, when
           Zenodo cannot be reached, says so in the manifest).
  zenodo   93.36 [--zenodo auto|RECORD] [--zenodo-zip PATH]
           compares an archived copy (legacy/scope/093.36/) with the Zenodo record of the same version again and writes the result
           into its manifest (for a copy archived while Zenodo could not be reached, or once the record is published).
  card     93.36 [--icons]
           the two orange share cards of the version, og/093.36.png and og/093.36-manual.png, with the diagonal ribbon
           "EARLIER VERSION 93.36" (development-notes/site-assets/make_legacy_cards.py of the development repository, with the venv
           that has imagequant, zopfli and resvg-py; --icons also draws the orange icons of legacy/scope/icons/).
  index    [--out legacy/scope/index.html] [--present DIR] [--check]
           writes the Legacy Archive page: every version listed in legacy/scope/published.txt (or, with --present, every one whose
           folder exists under DIR/legacy/scope/, for the public repository), newest first, with relative links to its folder.
  stage    --pub <hosting public folder> [--mode wrapper|bare] [--site https://samplesize.org]
           puts every version listed in legacy/scope/published.txt into the hosting folder, each file checked against its manifest:
             wrapper (default): /legacy/scope/093.36/ is a small page with a notice bar (an earlier version, kept unchanged; the
               current version and the same plan in it; a button that hides the notice for one hour, after a confirmation), a
               first-visit dialog, its own orange share card, and the exact files in a full-window frame from /legacy/scope/093.36/app/;
               /legacy/scope/093.36/manual/ does the same for the manual; bare: the exact files at /legacy/scope/093.36/ itself;
             /legacy/scope/ is the Legacy Archive page (legacy/scope/index.html as committed: it must list exactly the published
               versions), /legacy/scope/093.36.json the manifest, /legacy/scope/icons/ the orange icons.
           The deployment adds the header rules (noindex for /legacy/**, a one-year immutable cache for the exact files) and the
           redirect of /legacy to /legacy/scope/.
  verify   --site https://samplesize.org [--mode wrapper|bare] [--browser [--shots DIR]]
           fetches every file of every published version from the site and compares its SHA-256 with the manifest; checks the
           headers, both notice pages, their cards, the icons, the archive page and /legacy; with --browser, opens them in Chromium,
           WebKit and Firefox (legacy_browser.mjs, beside this script).
  og       --set 93.37
           names the version's own share cards in the calculator and the manual (og:image, og:image:secure_url, twitter:image,
           the JSON-LD image): https://samplesize.org/scope/og/093.37.png and og/093.37-manual.png. The deployment stages the blue
           cards at those addresses while the version is current; when it becomes legacy, `card` draws the orange ones at the same
           addresses, so even a bare copy of the version previews as an earlier one. Run at every release, after the version bump,
           then rebuild index.html.

The version folder is the version with a three-digit major part (93.36 -> 093.36), so that folders sort in order past 99.99.
Nothing here pushes, publishes or deploys: the deployment runs it (mcp/deploy/deploy-gcloud.sh --with-legacy), and the owner decides
each step that publishes something.
"""
import argparse
import hashlib
import html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
PUBLIC_URL = 'https://github.com/victorbrodsky/scope'   # the public repository (its slug for the GitHub API below)
PUBLIC = PUBLIC_URL.split('github.com/', 1)[1]
SITE = 'https://samplesize.org'
ZENODO = 'https://zenodo.org'
ZENODO_CONCEPT = '24771970'          # the all-versions record of S.C.O.P.E. (10.5281/zenodo.24771970)
ORANGE, ORANGE_DARK = '#C2410C', '#9A3412'
CARD_W, CARD_H = 1200, 630
HOUR_MS = 3600000
# the files the site serves, as prepare_static.mjs stages them: (path in the public tree, path served)
SERVED_FILES = [('index.html', 'index.html'), ('pathology-ai-sample-size-calculator.html', 'pathology-ai-sample-size-calculator.html'),
                ('scope-release-notes.json', 'scope-release-notes.json'), ('llms.txt', 'llms.txt'), ('CITATION.cff', 'CITATION.cff'),
                ('LICENSE', 'LICENSE'), ('LICENSE-docs', 'LICENSE-docs'), ('NOTICE', 'NOTICE'), ('TRADEMARKS.md', 'TRADEMARKS.md'),
                ('integrations/listing/privacy-policy.html', 'privacy.html'), ('integrations/listing/terms-of-use.html', 'terms.html')]
SERVED_DIRS = ['manual', 'tour']
SKIP = re.compile(r'(^|/)\.|tour/audio-segments/generated(/|$)|(^|/)__pycache__(/|$)|\.pyc$')
LEGACY_ICONS = ['favicon.svg', 'favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'favicon-48x48.png', 'favicon-96x96.png',
                'apple-touch-icon.png']


def die(msg):
    sys.exit('release_versions: ' + msg)


def folder_of(version):
    m = re.fullmatch(r'(\d+)\.(\d\d)', version.strip())
    if not m:
        die('a version is written like 93.36 (got %r)' % version)
    return '%03d.%s' % (int(m.group(1)), m.group(2))


def sha256(data):
    return hashlib.sha256(data).hexdigest()


# #775 (scope-fix:site-icons): the deployment writes the links to the site's icon files right after the inline icon of the pages it serves
# (mcp/src/site_icons.mjs, as #690 had written them into the pages); the release's files do not carry them
SITE_ICON_TAGS = ['<link rel="icon" type="image/png" sizes="96x96" href="%sicons/favicon-96x96.png">',
                  '<link rel="icon" type="image/svg+xml" href="%sicons/favicon.svg">',
                  '<link rel="icon" type="image/x-icon" sizes="16x16 32x32 48x48" href="%sicons/favicon.ico">',
                  '<link rel="apple-touch-icon" sizes="180x180" href="%sicons/apple-touch-icon.png">',
                  '<link rel="manifest" href="%sicons/site.webmanifest">']
INLINE_ICON = re.compile(rb'<link rel="icon" type="image/svg\+xml" href="data:image/svg\+xml;utf8,<svg [^"]*">')


def without_site_icons(body, sites=(SITE + '/scope/',)):
    """A served page without the five links that the deployment writes right after its inline icon (#775); any other body as it is."""
    ends = [i for i in (body.find(b'</head>'), body.find(b'<body')) if i >= 0]
    found = list(INLINE_ICON.finditer(body, 0, min(ends) if ends else len(body)))
    if len(found) != 1:
        return body
    at = found[0].end()
    for site in sites:
        base = site if site.endswith('/') else site + '/'
        for sep in ('\n', ''):
            block = ''.join(sep + t % base for t in SITE_ICON_TAGS).encode('ascii')
            if body.startswith(block, at):
                return body[:at] + body[at + len(block):]
    return body


def git_blob(data):
    return hashlib.sha1(b'blob %d\0' % len(data) + data).hexdigest()


def fetch(url, timeout=60, tries=1, method='GET', headers=None):
    """(status, headers with lower-case names, body); an HTTP error is returned, not raised; a 5xx or a network error is tried again."""
    last = None
    for k in range(tries):
        try:
            h = {'User-Agent': 'scope-release-versions/2'}
            h.update(headers or {})
            req = urllib.request.Request(url, headers=h, method=method)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.status, {k2.lower(): v for k2, v in r.headers.items()}, r.read()
        except urllib.error.HTTPError as e:
            if e.code < 500 or k == tries - 1:
                return e.code, {k2.lower(): v for k2, v in e.headers.items()}, e.read()
            last = e
        except Exception as e:  # noqa: BLE001 (a network error: try again)
            last = e
        if k < tries - 1:
            time.sleep(min(30, 3 * (k + 1)))
    raise last


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def head_status(url):
    """(status, Location) without following a redirect."""
    req = urllib.request.Request(url, method='GET', headers={'User-Agent': 'scope-release-versions/2'})
    try:
        r = urllib.request.build_opener(NoRedirect()).open(req, timeout=30)
        return r.status, r.headers.get('Location')
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get('Location')


def release_info(notes_path):
    """(version, release date, codename) of the newest release in a release-notes file."""
    try:
        rel = json.load(open(notes_path, encoding='utf-8'))['releases'][-1]
        v = rel.get('version', '')
        m = re.match(r'(\d+)\.(\d\d)', v)
        return (('%s.%s' % (m.group(1), m.group(2))) if m else v), rel.get('released_at_utc', '')[:10], rel.get('codename', '')
    except Exception:  # noqa: BLE001
        return '', '', ''


def current_version(root):
    m = re.search(r'SCOPE_VERSION = "(\d+)\.(\d\d)\d?"', open(os.path.join(root, 'pathology-ai-sample-size-calculator.html'), encoding='utf-8').read())
    return '%s.%s' % (m.group(1), m.group(2)) if m else '?'


def published(root):
    p = os.path.join(root, 'legacy', 'scope', 'published.txt')
    if not os.path.exists(p):
        return []
    return [line.split('#')[0].strip() for line in open(p, encoding='utf-8') if line.split('#')[0].strip()]


# ---- archive -----------------------------------------------------------------------------------------------------------------------
def public_tree(slug, ref):
    """{path: git blob id} of the public repository at ref, from GitHub's API (independent of the clone)."""
    out = subprocess.run(['gh', 'api', 'repos/%s/git/trees/%s?recursive=1' % (slug, ref), '--jq',
                          '.tree[] | select(.type=="blob") | .path + "\\t" + .sha'], capture_output=True, text=True)
    if out.returncode != 0:
        die('cannot read the public tree of %s at %s: %s' % (slug, ref, out.stderr.strip()[-300:]))
    return dict(line.split('\t', 1) for line in out.stdout.splitlines() if line)


def select(tree_dir, full):
    """[(path in the public tree, path served)] for a clone of the public repository."""
    if full:
        out = []
        for d, dirs, files in os.walk(tree_dir):
            dirs[:] = [x for x in dirs if x != '.git']
            for f in files:
                rel = os.path.relpath(os.path.join(d, f), tree_dir).replace(os.sep, '/')
                if not rel.startswith('.git/'):
                    out.append((rel, rel))
        return sorted(out)
    out = [(s, d) for s, d in SERVED_FILES if os.path.exists(os.path.join(tree_dir, s))]
    for top in SERVED_DIRS:
        for d, dirs, files in os.walk(os.path.join(tree_dir, top)):
            for f in files:
                rel = os.path.relpath(os.path.join(d, f), tree_dir).replace(os.sep, '/')
                if not SKIP.search(rel):
                    out.append((rel, rel))
    return sorted(out, key=lambda x: x[1])


def zenodo_record(version, which):
    """The Zenodo record of this version: which = 'auto' (search the versions of the concept record) or a record id."""
    if which == 'auto':
        # Zenodo answers 400 to an anonymous search of more than 25 records a page (the 93.36 entry lost its DOI so): read the
        # versions 25 at a time, newest first, until the version is found or the pages end.
        hit, page = None, 1
        while hit is None and page <= 40:
            url = '%s/api/records?q=conceptrecid:%s&allversions=true&size=25&page=%d&sort=newest' % (ZENODO, ZENODO_CONCEPT, page)
            st, _, body = fetch(url, timeout=90, tries=4, headers={'Accept': 'application/json'})
            if st != 200:
                raise RuntimeError('Zenodo answered %d for the versions of record %s' % (st, ZENODO_CONCEPT))
            hits = json.loads(body)['hits']['hits']
            hit = next((h for h in hits if (h.get('metadata') or {}).get('version', '').strip() in (version, version + '0')), None)
            if len(hits) < 25:
                break
            page += 1
        if not hit:
            return None
        which = str(hit['id'])
    st, _, body = fetch('%s/api/records/%s' % (ZENODO, which), timeout=90, tries=4, headers={'Accept': 'application/json'})
    if st != 200:
        raise RuntimeError('Zenodo answered %d for record %s' % (st, which))
    rec = json.loads(body)
    files = rec.get('files')
    entries = list((files.get('entries') or {}).values()) if isinstance(files, dict) else (files or [])
    zips = [e for e in entries if str(e.get('key', '')).endswith('.zip')]
    if not zips:
        raise RuntimeError('Zenodo record %s holds no zip' % which)
    z = zips[0]
    links = z.get('links') or {}
    doi = rec.get('doi') or ((rec.get('pids') or {}).get('doi') or {}).get('identifier', '')
    return {'record': str(rec.get('id', which)), 'doi': doi, 'version': (rec.get('metadata') or {}).get('version', ''),
            'file': z.get('key'), 'size': z.get('size'), 'md5': str(z.get('checksum', '')).replace('md5:', ''),
            'url': links.get('content') or links.get('self') or '%s/records/%s/files/%s?download=1' % (ZENODO, which, z.get('key'))}


def zenodo_compare(files, zip_path):
    """Each file of the copy against the record's archive: the entry .../frozen-build/release/<path> (the release files that the
    paper's frozen build lists). Returns (identical, differs, not in the record)."""
    same, differ, absent = [], [], []
    with zipfile.ZipFile(zip_path) as z:
        names = {n.split('/frozen-build/release/', 1)[1]: n for n in z.namelist() if '/frozen-build/release/' in n and not n.endswith('/')}
        for f in files:
            n = names.get(f['path'])
            if n is None:
                absent.append(f['path'])
            elif sha256(z.read(n)) == f['sha256']:
                same.append(f['path'])
            else:
                differ.append(f['path'])
    return same, differ, absent


def md5_file(p):
    h = hashlib.md5()
    with open(p, 'rb') as fh:
        for b in iter(lambda: fh.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


def check_zenodo(a, version, files, tmp):
    if a.zenodo == 'none':
        return {'checked': False, 'reason': 'not asked (--zenodo none)'}
    rec, err = None, None
    try:
        rec = zenodo_record(version, a.zenodo)
    except Exception as e:  # noqa: BLE001
        err = str(e) or e.__class__.__name__
        if a.zenodo != 'auto' and not a.zenodo_zip:
            die('the Zenodo check was asked for record %s and failed: %s' % (a.zenodo, err))
    if rec is None and not err:
        return {'checked': False, 'reason': 'Zenodo holds no record of version %s among the versions of %s' % (version, ZENODO_CONCEPT)}
    if a.zenodo_zip:
        zip_path = os.path.abspath(os.path.expanduser(a.zenodo_zip))
        m = md5_file(zip_path)
        if rec and m != rec['md5']:
            die("%s is not the record's file (MD5 %s, the record says %s)" % (zip_path, m, rec['md5']))
        source = ("a local copy whose MD5 equals the record's" if rec else
                  'a local copy (MD5 %s); Zenodo could not be reached to confirm it (%s)' % (m, err))
    elif rec:
        zip_path = os.path.join(tmp, rec['file'])
        st, _, body = fetch(rec['url'], timeout=900, tries=3)
        if st != 200:
            return {'checked': False, 'reason': "the record's file could not be downloaded (HTTP %d)" % st, 'record': rec['record']}
        open(zip_path, 'wb').write(body)
        if hashlib.md5(body).hexdigest() != rec['md5']:
            die("the downloaded %s does not match the record's MD5" % rec['file'])
        source = 'downloaded from Zenodo (MD5 checked)'
    else:
        return {'checked': False, 'reason': "Zenodo could not be reached (%s); pass --zenodo-zip with a copy of the record's zip" % err}
    same, differ, absent = zenodo_compare(files, zip_path)
    out = {'checked': True, 'source': source, 'zip_md5': md5_file(zip_path), 'identical': same, 'differs': differ,
           'not_in_record': len(absent)}
    if rec:
        out.update({'record': rec['record'], 'doi': rec['doi'], 'record_version': rec['version'], 'file': rec['file']})
    return out


def cmd_archive(a):
    a.public = a.public.split('github.com/', 1)[-1].strip('/')   # an address or a slug
    root = os.path.abspath(a.root)
    folder = folder_of(a.version)
    dest = os.path.join(root, 'legacy', 'scope', folder)
    man_p = os.path.join(root, 'legacy', 'scope', folder + '.json')
    refs = [a.ref] if a.ref else ['v' + a.version, 'v%s0' % a.version]
    tmp = tempfile.mkdtemp(prefix='legacy-')
    try:
        ref = None
        for r in refs:
            if subprocess.run(['git', 'clone', '--quiet', '--depth', '1', '--branch', r, 'https://github.com/%s.git' % a.public, os.path.join(tmp, 't')],
                              capture_output=True).returncode == 0:
                ref = r
                break
        if not ref:
            die('the public repository %s has no tag %s' % (a.public, ' or '.join(refs)))
        t = os.path.join(tmp, 't')
        commit = subprocess.run(['git', '-C', t, 'rev-parse', 'HEAD'], capture_output=True, text=True).stdout.strip()
        blobs = public_tree(a.public, ref)
        files, bad = [], []
        for src, served in select(t, a.full):
            data = open(os.path.join(t, src), 'rb').read()
            b = git_blob(data)
            if blobs.get(src) != b:
                bad.append(src)
            files.append({'path': served, 'source': src, 'size': len(data), 'sha256': sha256(data), 'git_blob': b})
        if bad:
            die('%d file(s) differ from the public tree read through the API: %s' % (len(bad), bad[:5]))
        if os.path.exists(dest):
            have = json.load(open(man_p)) if os.path.exists(man_p) else None
            if have and have.get('source', {}).get('commit') == commit and [f['sha256'] for f in have['files']] == [f['sha256'] for f in files] and not a.force:
                print('legacy/scope/%s holds this copy already (%d files); nothing to do' % (folder, len(files)))
                return
            if not a.force:
                die('legacy/scope/%s exists and differs; pass --force to replace it' % folder)
            shutil.rmtree(dest)
        for f in files:
            p = os.path.join(dest, f['path'])
            os.makedirs(os.path.dirname(p), exist_ok=True)
            shutil.copyfile(os.path.join(t, f['source']), p)
        live = None
        if a.compare_live:
            live = {'site': a.compare_live, 'identical': [], 'icon_links': [], 'differs': [], 'missing': []}
            for f in files:
                try:
                    st, _, body = fetch(a.compare_live.rstrip('/') + '/' + f['path'], tries=2)
                    if st != 200:
                        live['missing'].append(f['path'])
                    else:
                        # #775 (scope-fix:site-icons): the site's page carries the links to its icons, which the release's file does not
                        same = sha256(body) == f['sha256']
                        apart = not same and sha256(without_site_icons(body, (a.compare_live, SITE + '/scope/'))) == f['sha256']
                        (live['identical'] if same else live['icon_links'] if apart else live['differs']).append(f['path'])
                except Exception:  # noqa: BLE001
                    live['missing'].append(f['path'])
        zen = check_zenodo(a, a.version, files, tmp)
        notes = os.path.join(dest, 'scope-release-notes.json')
        _, date, codename = release_info(notes) if os.path.exists(notes) else ('', '', '')
        man = {'version': a.version, 'folder': folder, 'selection': 'full public tree' if a.full else 'the files the site serves',
               'released_utc': date, 'codename': codename,
               'source': {'repository': 'https://github.com/' + a.public, 'tag': ref, 'commit': commit},
               'archived_utc': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
               'total_bytes': sum(f['size'] for f in files), 'files': files}
        if live:
            man['compared_with_live_site'] = {'site': live['site'], 'identical': len(live['identical']),
                                              'differs': live['differs'], 'not_served': live['missing']}
            if live['icon_links']:   # #775
                man['compared_with_live_site']['identical_apart_from_site_icon_links'] = live['icon_links']
        man['compared_with_zenodo'] = zen
        os.makedirs(os.path.dirname(man_p), exist_ok=True)
        with open(man_p, 'w', encoding='utf-8') as fh:
            json.dump(man, fh, indent=2, ensure_ascii=True)
            fh.write('\n')
        print('legacy/scope/%s: %d files, %.1f MB, bit-identical to %s at %s (commit %s; every git blob id checked)'
              % (folder, len(files), man['total_bytes'] / 1e6, a.public, ref, commit[:10]))
        if live:
            print('compared with %s: %d identical, %d identical apart from the links to the site\'s icons (#775) %s, %d differ %s, %d not served there'
                  % (live['site'], len(live['identical']), len(live['icon_links']), live['icon_links'], len(live['differs']), live['differs'][:6], len(live['missing'])))
        if zen.get('checked'):
            print('compared with Zenodo%s (%s): %d identical, %d differ %s, %d not in the record'
                  % ((' record %s, DOI %s' % (zen['record'], zen['doi'])) if zen.get('record') else '', zen['source'],
                     len(zen['identical']), len(zen['differs']), zen['differs'], zen['not_in_record']))
        else:
            print('Zenodo: not compared (%s)' % zen.get('reason'))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def cmd_zenodo(a):
    root = os.path.abspath(a.root)
    folder = folder_of(a.version)
    man_p = os.path.join(root, 'legacy', 'scope', folder + '.json')
    man = check_folder(root, folder)
    tmp = tempfile.mkdtemp(prefix='legacy-zenodo-')
    try:
        zen = check_zenodo(a, a.version, man['files'], tmp)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    man['compared_with_zenodo'] = zen
    with open(man_p, 'w', encoding='utf-8') as fh:
        json.dump(man, fh, indent=2, ensure_ascii=True)
        fh.write('\n')
    if zen.get('checked'):
        print('legacy/scope/%s compared with Zenodo%s (%s): %d identical, %d differ %s, %d not in the record'
              % (folder, (' record %s, DOI %s' % (zen['record'], zen['doi'])) if zen.get('record') else '', zen['source'],
                 len(zen['identical']), len(zen['differs']), zen['differs'], zen['not_in_record']))
    else:
        print('legacy/scope/%s: Zenodo not compared (%s)' % (folder, zen.get('reason')))
    print('legacy/scope/%s.json updated; run "index" (the archive page names the record\'s DOI) and commit both' % folder)


# ---- card --------------------------------------------------------------------------------------------------------------------------
def cmd_card(a):
    py = os.path.expanduser('~/.local/scope-pub-tools/venv/bin/python')
    py = py if os.path.exists(py) else sys.executable
    script = os.path.join(os.path.abspath(a.root), 'development-notes', 'site-assets', 'make_legacy_cards.py')
    if not os.path.exists(script):
        die('development-notes/site-assets/make_legacy_cards.py is missing: run "card" from the root of the development repository')
    args = [py, script, a.version] + (['--icons'] if a.icons else [])
    sys.exit(subprocess.run(args, cwd=os.path.abspath(a.root)).returncode)


# ---- the pages ---------------------------------------------------------------------------------------------------------------------
FONTS = ('<link rel="stylesheet" href="/scope/fonts/scope-fonts.css">'   # #726: the site's own fonts (SIL OFL 1.1)
         '<link rel="stylesheet" href="/scope/fonts/scope-font-fallbacks.css">')   # and their size-matched fallbacks

# the notice bar and the dialogs, shared by the notice pages and the archive page: the calculator's theme (cream, ink, burgundy, its
# fonts) with the legacy orange of the cards
BAR_CSS = r"""
  :root { --lg-orange: %%ORANGE%%; --lg-orange-dark: %%ORANGE_DARK%%; --bg: #F5F1E8; --surface: #FFFFFF; --ink: #1C1B17; --ink-2: #4A4339;
          --accent: #6B1E2A; --border: #D4C9B3; --link: #6B3A1C; color-scheme: light;
          --sans: 'Manrope', 'scope-fallback-arial', 'scope-fallback-roboto', Arial, Roboto, system-ui, sans-serif;
          --serif: 'Cormorant Garamond', 'scope-fallback-garamond', 'scope-fallback-baskerville', 'scope-fallback-times', 'scope-fallback-notoserif', Garamond, Baskerville, 'Times New Roman', serif; --mono: 'JetBrains Mono', 'scope-fallback-menlo', 'scope-fallback-consolas', 'scope-fallback-droidmono', Menlo, 'DejaVu Sans Mono', Consolas, 'Droid Sans Mono', monospace; }
  .lg-bar { background: var(--lg-orange); color: #fff; font: 500 14px/1.4 var(--sans); display: flex; align-items: center; gap: 6px 14px;
            padding: 7px 8px 7px 16px; box-shadow: 0 1px 0 rgba(0,0,0,.18); position: relative; z-index: 2; }
  .lg-bar[hidden] { display: none; }
  .lg-msg { flex: 1 1 auto; min-width: 0; }
  .lg-msg strong { font-weight: 700; letter-spacing: .01em; }
  .lg-bar a { color: #fff; text-decoration: underline; text-underline-offset: 2px; text-decoration-thickness: 1px; }
  .lg-actions { display: flex; flex-wrap: nowrap; gap: 6px; flex: 0 0 auto; justify-content: flex-end; }
  .lg-btn { display: inline-flex; align-items: center; min-height: 32px; padding: 4px 11px; border-radius: 6px; border: 1px solid rgba(255,255,255,.85);
            background: transparent; color: #fff !important; font: 600 13px/1.2 var(--sans); text-decoration: none !important; cursor: pointer; white-space: nowrap; }
  .lg-btn:hover { background: var(--lg-orange-dark); }
  .lg-btn.lg-primary { background: #fff; color: var(--lg-orange-dark) !important; border-color: #fff; }
  .lg-btn.lg-primary:hover { background: #FFF1E8; }
  .lg-close { flex: 0 0 auto; width: 34px; height: 34px; border-radius: 6px; border: 1px solid transparent; background: transparent; color: #fff;
              font: 400 24px/1 var(--sans); cursor: pointer; display: inline-flex; align-items: center; justify-content: center; padding: 0 0 2px; }
  .lg-close:hover { background: var(--lg-orange-dark); border-color: rgba(255,255,255,.5); }
  .lg-bar :focus-visible { outline: 2px solid #fff; outline-offset: 2px; box-shadow: 0 0 0 4px var(--ink); }
  .lg-short { display: none; }
  @media (max-width: 1100px) { .lg-xwide { display: none !important; } }
  @media (max-width: 960px) { .lg-mid { display: none; } }
  @media (max-width: 760px) {
    .lg-bar { padding: 5px 4px 5px 12px; gap: 4px 8px; font-size: 13px; }
    .lg-long, .lg-wide { display: none !important; }
    .lg-short { display: inline; }
    .lg-btn { min-height: 30px; padding: 3px 9px; font-size: 12.5px; }
  }
  @media (hover: none) and (pointer: coarse) { .lg-btn, .lg-close { min-height: 40px; } .lg-close { width: 40px; } }
  dialog { max-width: min(34rem, calc(100vw - 32px)); border: 1px solid var(--border); border-top: 5px solid var(--lg-orange); border-radius: 8px;
           padding: 22px 24px 18px; background: var(--surface); color: var(--ink); font: 400 15px/1.55 var(--sans); box-shadow: 0 14px 44px rgba(28,21,20,.32); }
  dialog::backdrop { background: rgba(28,21,20,.45); }
  dialog h2 { margin: 0 0 8px; font: 600 24px/1.2 var(--serif); color: var(--accent); }
  dialog p { margin: 0 0 10px; }
  .lg-row { display: flex; gap: 10px; justify-content: flex-end; margin-top: 16px; flex-wrap: wrap; }
  .lg-dbtn { font: 600 14px/1.2 var(--sans); padding: 9px 14px; min-height: 40px; border-radius: 6px; border: 1px solid #A89A7E; background: #F5F1E8;
             color: var(--ink); text-decoration: none; cursor: pointer; display: inline-flex; align-items: center; }
  .lg-dbtn:hover { background: #EDE6D6; }
  .lg-dbtn.lg-go { background: var(--lg-orange); border-color: var(--lg-orange); color: #fff; }
  .lg-dbtn.lg-go:hover { background: var(--lg-orange-dark); }
  dialog :focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
"""

WRAPPER = r"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Earlier version %%V%% · %%TITLE%%</title>
<meta name="robots" content="noindex">
<meta name="description" content="%%DESC%%">
<link rel="canonical" href="%%URL%%">
<meta property="og:type" content="website">
<meta property="og:url" content="%%URL%%">
<meta property="og:title" content="%%OGTITLE%%">
<meta property="og:description" content="%%DESC%%">
<meta property="og:image" content="%%CARD%%">
<meta property="og:image:secure_url" content="%%CARD%%">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="%%ALT%%">
<meta property="og:locale" content="en_US">
<meta property="og:site_name" content="S.C.O.P.E.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="%%OGTITLE%%">
<meta name="twitter:description" content="%%DESC%%">
<meta name="twitter:image" content="%%CARD%%">
<meta name="twitter:image:alt" content="%%ALT%%">
<link rel="icon" href="%%SITE%%/legacy/scope/icons/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" type="image/svg+xml" href="%%SITE%%/legacy/scope/icons/favicon.svg">
<link rel="icon" type="image/png" sizes="96x96" href="%%SITE%%/legacy/scope/icons/favicon-96x96.png">
<link rel="apple-touch-icon" sizes="180x180" href="%%SITE%%/legacy/scope/icons/apple-touch-icon.png">
%%FONTS%%
<style>%%BAR_CSS%%
  html, body { height: 100%; margin: 0; }
  body { display: flex; flex-direction: column; background: var(--bg); }
  iframe { flex: 1 1 auto; width: 100%; min-height: 0; border: 0; display: block; background: var(--bg); }
  /* #706: while a guided tour runs inside, the bar is a thin orange strip and the frame gets the height back */
  body.lg-touring .lg-bar { min-height: 0; height: 6px; padding: 0; gap: 0; overflow: hidden; }
  body.lg-touring .lg-bar > * { display: none !important; }
  @media print { .lg-bar { display: none; } }
  /* #710, #712: framed by another site, or saved and opened as a file, the calculator is not loaded; this says why, with links */
  .lg-elsewhere { flex: 1 1 auto; box-sizing: border-box; width: 100%; max-width: 40rem; margin: 0 auto; padding: 28px 16px;
                  color: var(--ink); font: 400 15px/1.55 var(--sans); }
  .lg-elsewhere[hidden], .lg-elsewhere p[hidden] { display: none; }
  .lg-elsewhere h2 { margin: 0 0 10px; font: 600 22px/1.25 var(--serif); color: var(--accent); }
  .lg-elsewhere p { margin: 0 0 10px; overflow-wrap: anywhere; }
  .lg-elsewhere .lg-row { justify-content: flex-start; }
  .lg-elsewhere a:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
</style>
</head>
<body>
<header class="lg-bar" id="lg-bar" role="region" aria-label="Earlier version notice">
  <div class="lg-msg"><strong>Earlier version: %%WHAT%% %%V%%</strong><span class="lg-short">.</span><span class="lg-long">, kept unchanged
  since %%DATE%%<span class="lg-mid"> so that its numbers can be reproduced</span>. The current version is <a id="lg-cur-link" href="%%CURHREF%%">S.C.O.P.E.
  <span id="lg-cur">%%CUR%%</span></a>.</span></div>
  <nav class="lg-actions" aria-label="Versions">
    <a class="lg-btn lg-primary" id="open-current" href="%%CURHREF%%"><span class="lg-long">%%OPEN_LONG%%</span><span class="lg-short">Current version</span></a>
    <button type="button" class="lg-btn lg-wide lg-xwide" id="copy">Copy this page's link</button>
    <a class="lg-btn lg-wide" href="/legacy/scope/">All earlier versions</a>
  </nav>
  <button type="button" class="lg-close" id="lg-hide" aria-label="Hide this notice for one hour" aria-haspopup="dialog">&times;</button>
</header>
<iframe id="app" title="S.C.O.P.E. %%V%%, an earlier version%%FRAME_WHAT%%"></iframe>
<noscript><iframe title="S.C.O.P.E. %%V%%, an earlier version%%FRAME_WHAT%%" src="%%SRC%%"></iframe></noscript>
<section class="lg-elsewhere" id="lg-elsewhere" aria-labelledby="lg-elsewhere-h" hidden>
  <h2 id="lg-elsewhere-h">This earlier version, %%V%%, opens only on samplesize.org</h2>
  <p id="lg-elsewhere-p">It is kept on samplesize.org exactly as it was released, so that its numbers can be reproduced. It is not shown
  inside other sites, where it could be taken for the current version, <span class="lg-cur2">%%CUR%%</span>.</p>
  <p id="lg-saved-p" hidden>This page is samplesize.org's notice for the earlier version %%V%%, saved from a browser; it shows that version
  only on the site. To keep %%V%% on this computer, save it from its own address, <a id="lg-saved-app" href="%%URL%%">%%URL%%</a>:
  a saved copy of that page opens from its file.</p>
  <div class="lg-row"><a class="lg-dbtn" id="lg-elsewhere-self" href="%%URL%%" target="_blank" rel="noopener">Open %%V%% on samplesize.org</a>
  <a class="lg-dbtn lg-go" id="lg-elsewhere-cur" href="%%SITE%%%%CURHREF%%" target="_blank" rel="noopener">Open the current version</a></div>
</section>
<script>/* #708: the frame gets its address once (with the page's query and fragment), before it starts loading.
   #710: inside another site's frame (its top window cannot be read) the calculator is not loaded (the browser would refuse it);
   #712: nor in a copy of this page opened as a file (its frame would name a folder). The section above says why instead. */
(function () { var app = document.getElementById('app'), mode = '';
  if (location.protocol === 'file:') mode = 'saved';
  else { try { if (window.top !== window && window.top.location.host !== location.host) mode = 'elsewhere'; } catch (e) { mode = 'elsewhere'; } }
  if (!mode) { app.src = '%%SRC%%' + location.search + location.hash; return; }
  document.body.classList.add('lg-elsewhere-on'); app.hidden = true; app.style.display = 'none';
  var q = mode === 'saved' ? '' : location.search + location.hash;
  document.getElementById('lg-elsewhere-self').href = '%%URL%%' + q;
  if (mode === 'saved') {   // the bar's site-relative links name samplesize.org; Copy copies the page's address there
    document.body.classList.add('lg-saved');
    Array.prototype.forEach.call(document.querySelectorAll('a[href^="/"]'), function (x) { x.href = '%%SITE%%' + x.getAttribute('href'); });
    var own = new URL('%%SRC%%', '%%URL%%').href, a = document.getElementById('lg-saved-app');
    document.getElementById('lg-elsewhere-h').textContent = 'This saved page works only on samplesize.org';
    document.getElementById('lg-elsewhere-p').hidden = true; document.getElementById('lg-saved-p').hidden = false; a.href = own; a.textContent = own;
  }
  document.getElementById('lg-elsewhere').hidden = false; })();</script>
<dialog id="intro" aria-labelledby="intro-h" aria-describedby="intro-p">
  <h2 id="intro-h">S.C.O.P.E. %%V%% is an earlier version</h2>
  <p id="intro-p">It is kept exactly as it was released, so that the numbers it gave can be reproduced. The current version,
  <span class="lg-cur2">%%CUR%%</span>, may plan some designs differently and fixes issues found since. For a new study, use the current version.</p>
  <div class="lg-row"><a class="lg-dbtn" id="intro-current" href="%%CURHREF%%">Go to the current version</a>
  <button type="button" class="lg-dbtn lg-go" id="intro-ok">Continue with %%V%%</button></div>
</dialog>
<dialog id="hide-dlg" aria-labelledby="hide-h" aria-describedby="hide-p">
  <h2 id="hide-h">Hide the earlier-version notice?</h2>
  <p id="hide-p">Without it, S.C.O.P.E. %%V%% looks almost the same as the current version, and the two can be hard to tell apart when
  several windows or tabs are open. The notice comes back by itself after one hour. Until then, the tab keeps its orange icon and its
  title, "Earlier version %%V%%".</p>
  <div class="lg-row"><button type="button" class="lg-dbtn" id="hide-keep" autofocus>Keep the notice</button>
  <button type="button" class="lg-dbtn lg-go" id="hide-ok">Hide for one hour</button></div>
</dialog>
<script>
(function () {
  'use strict';
  var F = '%%F%%', HOUR = %%HOUR%%;
  var bar = document.getElementById('lg-bar'), app = document.getElementById('app');
  var cur = document.getElementById('open-current'), curLink = document.getElementById('lg-cur-link'), introCur = document.getElementById('intro-current');
  // the folder of this version (.../legacy/scope/093.36/), whether this page is the calculator's or the manual's
  var base = location.pathname.replace(/(manual\/)?(index\.html)?$/, '');
  // the page's own query and fragment (a plan's link, a section) go to the page inside
  // (#708: the frame's address, with the page's query and fragment, is set once right after its element)
  // The page inside writes its plan into its own address, and its manual link leaves for app/manual/: this page follows, so the
  // address bar, a bookmark and "Copy this page's link" keep the notice, and the links name the same plan or section in the current
  // version. Nothing inside is changed (same origin, read only).
  var last = null;
  function sync() {
    var l; try { l = app.contentWindow.location; } catch (e) { return; }
    if (!l || l.href === 'about:blank') return;
    var manual = /\/app\/manual\//.test(l.pathname), s = l.search + l.hash, key = manual + s;
    if (key === last) return;
    last = key;
    try { history.replaceState(null, '', base + (manual ? 'manual/' : '') + s); } catch (e) {}
    var target;
    if (manual) target = '/scope/manual/' + l.hash;
    else {
      var q = new URLSearchParams(l.search), keep = new URLSearchParams();
      ['input', 'preset'].forEach(function (k) { if (q.has(k)) keep.set(k, q.get(k)); });
      target = '/scope/' + (keep.toString() ? '?' + keep.toString() : '');
    }
    cur.href = target; introCur.href = target; curLink.href = target;
    var lbl = cur.querySelector('.lg-long'); if (lbl) lbl.textContent = manual ? 'Open the current manual' : 'Open this plan in the current version';
    document.title = 'Earlier version %%V%% · S.C.O.P.E.' + (manual ? ' User Manual' : '');
  }
  app.addEventListener('load', sync); setInterval(sync, 700);
  // #706: a guided tour inside (its start dialog or a stop, or its ?tour flag) gets the frame's full height: the bar becomes a thin
  // strip until the tour ends (the version inside is not changed: read only, same origin)
  function touring() {
    try {
      var w = app.contentWindow, d = app.contentDocument; if (!w || !d) return false;
      if (/[?&#]tour\b/.test(w.location.search + w.location.hash)) return true;
      var h = d.getElementById('scope-tour-host'), sr = h && h.shadowRoot; return !!(sr && sr.querySelector('.modal, .tip'));
    } catch (e) { return false; }
  }
  setInterval(function () { var t = touring(); if (document.body.classList.contains('lg-touring') !== t) document.body.classList.toggle('lg-touring', t); }, 300);
  document.getElementById('copy').addEventListener('click', function () {
    var b = this, done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = "Copy this page's link"; }, 1500); };
    var href = document.body.classList.contains('lg-saved') ? '%%URL%%' : location.href;   // #712: a saved copy copies the site's address
    if (navigator.clipboard) navigator.clipboard.writeText(href).then(done, function () { prompt('Copy this link:', href); });
    else prompt('Copy this link:', href);
  });
  // the current version's number, when the site can say it (the notice already names the one deployed with it)
  fetch('/scope/version.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j || !j.version) return;
    document.getElementById('lg-cur').textContent = j.version;
    Array.prototype.forEach.call(document.querySelectorAll('.lg-cur2'), function (e) { e.textContent = j.version; });
  }).catch(function () {});
  // The notice can be hidden for one hour, after a confirmation, and comes back by itself. The time is kept in this browser
  // (localStorage, one key per version), so a reload or a second tab of the same version within the hour keeps it hidden.
  var KEY = 'scope-legacy-notice-hidden-until-' + F, memUntil = 0, timer = null;
  function until() { try { return +localStorage.getItem(KEY) || 0; } catch (e) { return memUntil; } }
  function apply() {
    var u = until(), now = Date.now();
    clearTimeout(timer);
    if (u > now) { bar.hidden = true; timer = setTimeout(apply, u - now + 50); }
    else { if (u) { try { localStorage.removeItem(KEY); } catch (e) {} memUntil = 0; } bar.hidden = false; }
  }
  apply();
  setInterval(apply, 30000);                                   // a computer that slept past the hour
  document.addEventListener('visibilitychange', function () { if (!document.hidden) apply(); });
  window.addEventListener('storage', function (e) { if (e.key === KEY) apply(); });
  var hideDlg = document.getElementById('hide-dlg'), hideBtn = document.getElementById('lg-hide');
  function hideNow() {
    var u = Date.now() + HOUR;
    memUntil = u; try { localStorage.setItem(KEY, String(u)); } catch (e) {}
    apply();
  }
  hideBtn.addEventListener('click', function () {
    if (hideDlg.showModal) hideDlg.showModal(); else if (confirm(document.getElementById('hide-p').textContent)) hideNow();
  });
  document.getElementById('hide-keep').addEventListener('click', function () { hideDlg.close(); hideBtn.focus(); });
  document.getElementById('hide-ok').addEventListener('click', function () { hideDlg.close(); hideNow(); try { app.focus(); } catch (e) {} });
  // the first visit in a browser session opens the notice as a dialog
  var seen = false; try { seen = sessionStorage.getItem('scope-legacy-seen-' + F) === '1'; } catch (e) {}
  var dlg = document.getElementById('intro');
  if (!seen && dlg.showModal && !document.body.classList.contains('lg-elsewhere-on')) dlg.showModal();   // #710, #712: not where nothing loads
  document.getElementById('intro-ok').addEventListener('click', function () { try { sessionStorage.setItem('scope-legacy-seen-' + F, '1'); } catch (e) {} dlg.close(); });
})();
</script>
</body>
</html>
"""

INDEX = r"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Legacy archive · S.C.O.P.E.</title>
<meta name="robots" content="noindex">
<meta name="description" content="Earlier versions of S.C.O.P.E., the sample-size calculator for AI in pathology, each kept exactly as it was released so that its numbers can be reproduced.">
<meta property="og:type" content="website">
<meta property="og:url" content="%%SITE%%/legacy/scope/">
<meta property="og:title" content="S.C.O.P.E. legacy archive: earlier versions">
<meta property="og:description" content="Earlier versions of S.C.O.P.E., each kept exactly as it was released. For a new study, use the current version.">
<meta property="og:image" content="%%SITE%%/scope/og/legacy-archive.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="S.C.O.P.E.: the calculator's card in orange with the words earlier versions across it.">
<meta property="og:site_name" content="S.C.O.P.E.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="%%SITE%%/scope/og/legacy-archive.png">
<link rel="icon" href="%%SITE%%/legacy/scope/icons/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" type="image/svg+xml" href="%%SITE%%/legacy/scope/icons/favicon.svg">
<link rel="apple-touch-icon" sizes="180x180" href="%%SITE%%/legacy/scope/icons/apple-touch-icon.png">
%%FONTS%%
<style>%%BAR_CSS%%
  * { box-sizing: border-box; }
  html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
  body { margin: 0; background: var(--bg); color: var(--ink); font: 400 16px/1.6 var(--sans); }
  .lg-bar { padding-left: max(16px, calc((100vw - 880px) / 2 + 20px)); padding-right: max(10px, calc((100vw - 880px) / 2 + 20px)); min-height: 48px; }
  main { max-width: 880px; margin: 0 auto; padding: 30px 20px 56px; }
  .mast h1 { margin: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 14px; font-weight: 500; }
  .brand { font: italic 600 clamp(40px, 7.5vw, 56px)/1 var(--serif); color: var(--accent); letter-spacing: .01em; }
  .sub { font: italic 500 clamp(22px, 3.6vw, 28px)/1.15 var(--serif); color: var(--ink-2); }
  .eyebrow { margin: 14px 0 0; font: 500 12px/1.5 var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--accent); }
  .lede { margin: 12px 0 0; font: italic 500 20px/1.5 var(--serif); color: var(--ink-2); max-width: 46em; }
  .lede strong { font-style: normal; font-weight: 600; color: var(--ink); }
  a { color: var(--link); text-underline-offset: 2px; }
  .versions { list-style: none; margin: 30px 0 0; padding: 0; display: grid; gap: 16px; }
  .card { background: var(--surface); border: 1px solid var(--border); border-left: 5px solid var(--lg-orange); border-radius: 8px; padding: 18px 20px 16px;
          box-shadow: 0 1px 2px rgba(28,21,20,.05); }
  .card-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px; }
  .ver { font: 600 34px/1.05 var(--serif); color: var(--ink); text-decoration: none; }
  .ver:hover { color: var(--accent); text-decoration: underline; }
  .date { font: 500 12px/1.5 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--ink-2); }
  .tag { font: 600 11px/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: #fff; background: var(--lg-orange); border-radius: 4px; padding: 4px 6px; }
  .desc { margin: 6px 0 0; color: var(--ink-2); font-size: 15px; }
  .actions { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0 0; padding: 0; list-style: none; }
  .actions a { display: inline-flex; align-items: center; min-height: 36px; padding: 6px 12px; border: 1px solid #A89A7E; border-radius: 6px; background: #FBF8F1;
               color: var(--ink); text-decoration: none; font: 600 14px/1.2 var(--sans); }
  .actions a:hover { background: #EDE6D6; }
  .actions a.open { background: var(--lg-orange); border-color: var(--lg-orange); color: #fff; }
  .actions a.open:hover { background: var(--lg-orange-dark); }
  .actions a:focus-visible, .ver:focus-visible, footer a:focus-visible, .lede a:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
  .ext::after { content: " \2197"; font-size: .85em; }
  .empty { margin-top: 24px; color: var(--ink-2); }
  footer { margin-top: 34px; padding-top: 16px; border-top: 1px solid var(--border); font-size: 14px; color: var(--ink-2); }
  footer p { margin: 0 0 8px; }
  @media (max-width: 760px) { .lg-bar { padding: 6px 10px 6px 16px; } .lg-bar .lg-long { display: none !important; } }
  @media (max-width: 560px) { main { padding: 22px 16px 44px; } .card { padding: 16px 14px 14px; } .actions a { flex: 1 1 auto; justify-content: center; } }
  @media (hover: none) and (pointer: coarse) { .actions a { min-height: 44px; } }
  @media print { .lg-bar { display: none; } }
</style>
</head>
<body>
<header class="lg-bar" role="region" aria-label="Legacy archive">
  <div class="lg-msg"><strong>Legacy archive</strong><span class="lg-long">: earlier versions of S.C.O.P.E., kept unchanged</span></div>
  <nav class="lg-actions" aria-label="Current version"><a class="lg-btn lg-primary" href="%%SITE%%/scope/"><span aria-hidden="true">&larr;&nbsp;</span>Back to the current version</a></nav>
</header>
<main>
  <div class="mast">
    <h1><span class="brand">S.C.O.P.E.</span> <span class="sub">Legacy archive</span></h1>
    <p class="eyebrow">Earlier versions, each kept exactly as released</p>
    <p class="lede">Each version below is a byte-for-byte copy of its release, so that a plan made with it, and the numbers of a
    publication that cites it, can be reproduced. Earlier versions keep the issues fixed since. <strong>For a new study, use
    <a href="%%SITE%%/scope/">the current version</a>.</strong></p>
  </div>
%%LIST%%
  <footer>
    <p>Each copy is the version's release in the public repository, <a class="ext" href="https://github.com/%%PUBLIC%%">github.com/%%PUBLIC%%</a>;
    its list of files gives every file's SHA-256. The licenses are those in each version's own files.</p>
    <p>To use a copy on your own computer, download its folder from the repository. Its guided tour runs when the folder is served,
    for example with <code>python3 -m http.server</code> in it and then http://localhost:8000/; versions before 93.37 do not load the tour
    in a page opened directly as a file.</p>
    <p><a href="%%SITE%%/scope/">Back to the current version of S.C.O.P.E.</a></p>
  </footer>
</main>
</body>
</html>
"""


def fill(tpl, **kw):
    out = tpl
    for k, v in kw.items():
        out = out.replace('%%' + k + '%%', str(v))
    left = re.findall(r'%%[A-Z_]+%%', out)
    if left:
        die('a template placeholder was left unfilled: %s' % sorted(set(left)))
    return out


def bar_css():
    return BAR_CSS.replace('%%ORANGE%%', ORANGE).replace('%%ORANGE_DARK%%', ORANGE_DARK)


def version_entry(folder, legacy_dir):
    """What the archive page says about a version: from its manifest and its own release notes."""
    man_p = os.path.join(legacy_dir, folder + '.json')
    man = json.load(open(man_p, encoding='utf-8')) if os.path.exists(man_p) else {}
    v = man.get('version') or '%d.%s' % (int(folder.split('.')[0]), folder.split('.')[1])
    date = man.get('released_utc', '')
    notes = os.path.join(legacy_dir, folder, 'scope-release-notes.json')
    if not date and os.path.exists(notes):
        _, date, _ = release_info(notes)
    zen = man.get('compared_with_zenodo') or {}
    return {'version': v, 'folder': folder, 'date': date, 'tag': (man.get('source') or {}).get('tag', 'v' + v),
            'files': len(man.get('files', [])), 'doi': zen.get('doi', '') if zen.get('record') else ''}


def render_index(entries, site=SITE):
    entries = sorted(entries, key=lambda e: [int(x) for x in e['folder'].split('.')], reverse=True)
    if not entries:
        lst = '  <p class="empty">No earlier version is published yet.</p>'
    else:
        items = []
        for e in entries:
            f, v = e['folder'], html.escape(e['version'])
            acts = ['<li><a class="open" href="./%s/">Open S.C.O.P.E. %s</a></li>' % (f, v),
                    '<li><a href="./%s/manual/">Its manual</a></li>' % f,
                    '<li><a href="./%s/#release-notes">Its release notes</a></li>' % f,
                    '<li><a href="./%s.json">Files and checksums</a></li>' % f,
                    '<li><a class="ext" href="https://github.com/%s/tree/%s">Source code (tag %s)</a></li>' % (PUBLIC, html.escape(e['tag']), html.escape(e['tag']))]
            if e['doi']:
                acts.append('<li><a class="ext" href="https://doi.org/%s">Archive on Zenodo</a></li>' % html.escape(e['doi']))
            items.append('    <li class="card" id="v%s">\n      <div class="card-head"><a class="ver" href="./%s/" aria-label="S.C.O.P.E. %s">%s</a>'
                         '<span class="date">%s</span><span class="tag">Earlier version</span></div>\n'
                         '      <p class="desc">S.C.O.P.E. %s, kept as released%s.</p>\n      <ul class="actions">\n        %s\n      </ul>\n    </li>'
                         % (f, f, v, v, ('Released ' + html.escape(e['date'])) if e['date'] else '', v,
                            (' (%d files)' % e['files']) if e['files'] else '', '\n        '.join(acts)))
        lst = '  <ul class="versions" aria-label="Earlier versions, newest first">\n%s\n  </ul>' % '\n'.join(items)
    return fill(INDEX, SITE=site, FONTS=FONTS, BAR_CSS=bar_css(), LIST=lst, PUBLIC=PUBLIC)


def cmd_index(a):
    root = os.path.abspath(a.root)
    legacy = os.path.join(root, 'legacy', 'scope')
    if a.present:
        pres = os.path.join(os.path.abspath(a.present), 'legacy', 'scope')
        folders = sorted(d for d in os.listdir(pres) if re.fullmatch(r'\d{3}\.\d\d', d) and os.path.isdir(os.path.join(pres, d))) if os.path.isdir(pres) else []
    else:
        folders = published(root)
    page = render_index([version_entry(f, legacy) for f in folders], a.site)
    out = os.path.abspath(a.out or os.path.join(legacy, 'index.html'))
    old = open(out, encoding='utf-8').read() if os.path.exists(out) else None
    if a.check:
        ok = old == page
        print('%s: %s' % (out, 'up to date' if ok else 'differs from the published list: run "index" and commit'))
        sys.exit(0 if ok else 1)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, 'w', encoding='utf-8').write(page)
    print('%s: the Legacy Archive page, %d version(s): %s%s' % (out, len(folders), ', '.join(folders) or 'none', '' if old != page else ' (unchanged)'))


# ---- stage -------------------------------------------------------------------------------------------------------------------------
def check_folder(root, folder):
    man_p = os.path.join(root, 'legacy', 'scope', folder + '.json')
    if not os.path.exists(man_p):
        die('legacy/scope/%s.json is missing: run "archive" first' % folder)
    man = json.load(open(man_p))
    bad = []
    for f in man['files']:
        p = os.path.join(root, 'legacy', 'scope', folder, f['path'])
        if not os.path.exists(p) or sha256(open(p, 'rb').read()) != f['sha256']:
            bad.append(f['path'])
    have = set()
    for d, _, fs in os.walk(os.path.join(root, 'legacy', 'scope', folder)):
        for f in fs:
            have.add(os.path.relpath(os.path.join(d, f), os.path.join(root, 'legacy', 'scope', folder)).replace(os.sep, '/'))
    extra = sorted(have - {f['path'] for f in man['files']})
    if bad or extra:
        die('legacy/scope/%s differs from its manifest: %s' % (folder, (bad + ['extra file ' + x for x in extra])[:5]))
    return man


def wrapper_page(kind, v, folder, cur, date, site):
    url = '%s/legacy/scope/%s/%s' % (site, folder, 'manual/' if kind == 'manual' else '')
    common = dict(V=html.escape(v), F=folder, CUR=html.escape(cur), DATE=html.escape(date or 'its release'), URL=url, SITE=site,
                  FONTS=FONTS, BAR_CSS=bar_css(), HOUR=HOUR_MS)
    if kind == 'manual':
        return fill(WRAPPER, TITLE='S.C.O.P.E. User Manual', OGTITLE='S.C.O.P.E. %s User Manual (earlier version)' % html.escape(v),
                    DESC=html.escape('The user manual of S.C.O.P.E. %s, an earlier version of the sample-size calculator for AI in pathology, '
                                     'kept unchanged for reference. The current version is %s.' % (v, cur), quote=True),
                    CARD='%s/scope/og/%s-manual.png' % (site, folder),
                    ALT=html.escape("S.C.O.P.E. %s user manual, an earlier version: the manual's card in orange with the words earlier version %s across it." % (v, v), quote=True),
                    WHAT='the S.C.O.P.E. manual', FRAME_WHAT=' (its manual)', SRC='../app/manual/', CURHREF='/scope/manual/',
                    OPEN_LONG='Open the current manual', **common)
    return fill(WRAPPER, TITLE='S.C.O.P.E.', OGTITLE='S.C.O.P.E. %s (earlier version)' % html.escape(v),
                DESC=html.escape('S.C.O.P.E. %s, an earlier version of the sample-size calculator for AI in pathology, kept unchanged for '
                                 'reference. The current version is %s.' % (v, cur), quote=True),
                CARD='%s/scope/og/%s.png' % (site, folder),
                ALT=html.escape("S.C.O.P.E. %s, an earlier version: the calculator's card in orange with the words earlier version %s across it." % (v, v), quote=True),
                WHAT='S.C.O.P.E.', FRAME_WHAT='', SRC='app/', CURHREF='/scope/', OPEN_LONG='Open this plan in the current version', **common)


def cmd_stage(a):
    root, pub = os.path.abspath(a.root), os.path.abspath(a.pub)
    cur = current_version(root)
    legacy = os.path.join(root, 'legacy', 'scope')
    folders, staged = published(root), []
    if not folders:
        print('legacy: nothing listed in legacy/scope/published.txt; nothing staged')
        return
    out_legacy = os.path.join(pub, 'legacy', 'scope')
    for folder in folders:
        man = check_folder(root, folder)
        v = man['version']
        base = os.path.join(out_legacy, folder)
        files_dir = os.path.join(base, 'app') if a.mode == 'wrapper' else base
        for f in man['files']:
            dst = os.path.join(files_dir, f['path'])
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copyfile(os.path.join(legacy, folder, f['path']), dst)
        shutil.copyfile(os.path.join(legacy, folder + '.json'), os.path.join(out_legacy, folder + '.json'))
        # 93.40: a copy with the language selector reads <its root>/languages.json; an archived copy is English only, so it gets an
        # empty manifest instead of a 404 on every visit (the selector reads 404 the same way, but the browser logs it)
        calc = os.path.join(files_dir, 'pathology-ai-sample-size-calculator.html')
        if os.path.exists(calc) and "languages.json'" in open(calc, encoding='utf-8', errors='replace').read():
            open(os.path.join(files_dir, 'languages.json'), 'w', encoding='utf-8').write('{"schema": 1, "languages": []}\n')
        if a.mode == 'wrapper':
            for suffix in ('', '-manual'):
                if not os.path.exists(os.path.join(root, 'og', folder + suffix + '.png')):
                    die('og/%s%s.png is missing: run "card %s" first' % (folder, suffix, v))
            date = man.get('released_utc') or release_info(os.path.join(legacy, folder, 'scope-release-notes.json'))[1]
            open(os.path.join(base, 'index.html'), 'w', encoding='utf-8').write(wrapper_page('calc', v, folder, cur, date, a.site))
            os.makedirs(os.path.join(base, 'manual'), exist_ok=True)
            open(os.path.join(base, 'manual', 'index.html'), 'w', encoding='utf-8').write(wrapper_page('manual', v, folder, cur, date, a.site))
        staged.append('%s (%d files)' % (folder, len(man['files'])))
    # the archive page as committed: it must list exactly the published versions
    idx = os.path.join(legacy, 'index.html')
    want = render_index([version_entry(f, legacy) for f in folders], a.site)
    if not os.path.exists(idx) or open(idx, encoding='utf-8').read() != want:
        die('legacy/scope/index.html does not list exactly the published versions (%s): run "index" and commit it' % ', '.join(folders))
    shutil.copyfile(idx, os.path.join(out_legacy, 'index.html'))
    icons = os.path.join(legacy, 'icons')
    miss = [i for i in LEGACY_ICONS if not os.path.exists(os.path.join(icons, i))]
    if miss:
        die('legacy/scope/icons/ lacks %s: run make_legacy_cards.py --icons' % ', '.join(miss))
    shutil.copytree(icons, os.path.join(out_legacy, 'icons'), dirs_exist_ok=True)
    print('legacy staged (%s): %s; /legacy/scope/ is the archive page; the current version is %s' % (a.mode, ', '.join(staged), cur))


# ---- verify ------------------------------------------------------------------------------------------------------------------------
def png_size(data):
    return (int.from_bytes(data[16:20], 'big'), int.from_bytes(data[20:24], 'big')) if data[:8] == b'\x89PNG\r\n\x1a\n' else None


def cmd_verify(a):
    root = os.path.abspath(a.root)
    site = a.site.rstrip('/')
    problems, lines = [], []
    folders = published(root)
    for folder in folders:
        man = check_folder(root, folder)
        base = '%s/legacy/scope/%s/' % (site, folder)
        files_base = base + ('app/' if a.mode == 'wrapper' else '')
        ok = 0
        for f in man['files']:
            try:
                st, hd, body = fetch(files_base + f['path'], tries=2)
            except Exception as e:  # noqa: BLE001
                problems.append('%s%s: %s' % (files_base, f['path'], e))
                continue
            if st != 200 or sha256(body) != f['sha256']:
                problems.append('%s%s: %s' % (files_base, f['path'], 'HTTP %d' % st if st != 200 else 'served bytes differ from the manifest'))
                continue
            ok += 1
        lines.append('%s: %d of %d files served bit-identical to the manifest' % (folder, ok, len(man['files'])))
        st, hd, _ = fetch(files_base + 'index.html')
        if 'noindex' not in hd.get('x-robots-tag', ''):
            problems.append('%sindex.html: no X-Robots-Tag noindex' % files_base)
        if a.mode == 'wrapper' and 'immutable' not in hd.get('cache-control', ''):
            problems.append('%sindex.html: Cache-Control %r (expected the one-year immutable cache)' % (files_base, hd.get('cache-control')))
        st, hd, body = fetch(site + '/legacy/scope/%s.json' % folder)
        if st != 200 or json.loads(body).get('files') != man['files']:
            problems.append('/legacy/scope/%s.json: not the manifest' % folder)
        if a.mode == 'wrapper':
            for page, card in ((base, '%s/scope/og/%s.png' % (SITE, folder)), (base + 'manual/', '%s/scope/og/%s-manual.png' % (SITE, folder))):
                st, hd2, body = fetch(page)
                t = body.decode('utf-8', 'replace')
                for need in ('Earlier version: ', man['version'], 'noindex', 'og:image" content="%s"' % card, 'id="lg-hide"', 'id="hide-dlg"',
                             'legacy/scope/icons/favicon.svg'):
                    if need not in t:
                        problems.append('%s: the notice page lacks %r' % (page, need))
                if 'noindex' not in hd2.get('x-robots-tag', ''):
                    problems.append('%s: no X-Robots-Tag noindex' % page)
                st, _, img = fetch(card.replace(SITE, site))
                if st != 200 or png_size(img) != (CARD_W, CARD_H):
                    problems.append('%s: not the 1200 x 630 card' % card.replace(SITE, site))
            lines.append('%s: both notice pages (calculator and manual), their orange cards and the manifest are served' % folder)
    st, hd, idx = fetch(site + '/legacy/scope/')
    t = idx.decode('utf-8', 'replace')
    if st != 200 or not all(('href="./%s/"' % f) in t for f in folders) or len(re.findall(r'class="card"', t)) != len(folders):
        problems.append('/legacy/scope/: the archive page does not list exactly the published versions')
    else:
        lines.append('/legacy/scope/: the Legacy Archive page lists %d version(s)' % len(folders))
    if 'noindex' not in hd.get('x-robots-tag', ''):
        problems.append('/legacy/scope/: no X-Robots-Tag noindex')
    for i in LEGACY_ICONS:
        st, _, _ = fetch(site + '/legacy/scope/icons/' + i)
        if st != 200:
            problems.append('/legacy/scope/icons/%s: HTTP %d' % (i, st))
    for p in ('/legacy', '/legacy/'):
        st, loc = head_status(site + p)
        if st not in (301, 302) or not (loc or '').rstrip('/').endswith('/legacy/scope'):
            problems.append('%s: HTTP %s, Location %r (expected a redirect to /legacy/scope/)' % (p, st, loc))
    lines.append('/legacy and /legacy/ redirect to /legacy/scope/; the orange icons are served')
    if a.browser:
        env = dict(os.environ, NODE_PATH=os.path.join(root, 'test-suite', 'node_modules'))
        js = os.path.join(HERE, 'legacy_browser.mjs')
        r = subprocess.run(['node', js, site, a.mode] + (['--shots', a.shots] if a.shots else []) + folders,
                           capture_output=True, text=True, env=env, cwd=root)
        lines += [ln for ln in r.stdout.splitlines() if ln.strip()]
        if r.returncode != 0:
            problems.append('the browser check failed (above)' + ('' if r.stdout.strip() else ': ' + r.stderr[-400:]))
    for ln in lines:
        print(ln)
    for p in problems:
        print('PROBLEM: ' + p)
    print('verify: %s' % ('every check passed' if not problems else '%d problem(s)' % len(problems)))
    sys.exit(1 if problems else 0)


# ---- og ----------------------------------------------------------------------------------------------------------------------------
CARD_RE = r'https://samplesize\.org/scope/(?:scope-homepage-og\.png|og/\d{3}\.\d\d\.png)'
MANUAL_CARD_RE = r'https://samplesize\.org/scope/(?:manual/scope-manual-og\.png|og/\d{3}\.\d\d-manual\.png)'


def cmd_og(a):
    root = os.path.abspath(a.root)
    folder = folder_of(a.set)
    if current_version(root) != a.set:
        die('the calculator is %s, not %s: bump the version first' % (current_version(root), a.set))
    done = []
    for rel, rx, new in (('pathology-ai-sample-size-calculator.html', CARD_RE, '%s/scope/og/%s.png' % (SITE, folder)),
                         (os.path.join('manual', 'index.html'), MANUAL_CARD_RE, '%s/scope/og/%s-manual.png' % (SITE, folder))):
        p = os.path.join(root, rel)
        s = open(p, encoding='utf-8').read()
        n = len(re.findall(rx, s))
        if n < 4:
            die('%s names its card %d time(s); expected og:image, og:image:secure_url, twitter:image and the JSON-LD image%s'
                % (rel, n, ' (apply #690 first)' if rel.startswith('manual') else ''))
        s2 = re.sub(rx, new, s)
        if s2 != s:
            open(p, 'w', encoding='utf-8').write(s2)
        done.append('%s: %d address(es) -> %s%s' % (rel, n, new, '' if s2 != s else ' (already)'))
    for d in done:
        print(d)
    print('now rebuild index.html (html-minifier-terser 7.2.0); the deployment stages the blue cards at these addresses')


# ---- plan --------------------------------------------------------------------------------------------------------------------------
PLAN = """The release of {NEW} (the version it replaces: {PREV}). Each step names its command; the owner decides the steps marked (decide).
S = mcp/deploy/release_versions.py (the tool of #691, installed with the deployment)

 0. The release itself, in the development repository (PROJECT_CONTEXT.md Section 9): tickets, both builds, suites, release notes, feature list,
    hand-off, documents. Before the suites: python3 $S og --set {NEW}  (the version's own share cards), then rebuild index.html.
    Merge to main; tags v{NEW} and v{NEWP} (tag-release.yml makes the development repository's GitHub release).
 1. (decide) Keep {PREV} as a legacy copy? Do it BEFORE step 3 moves the public repository on, from {PREV}'s own public tag:
      python3 $S archive {PREV} --compare-live https://samplesize.org/scope/          (and the Zenodo record of {PREV}, when one exists)
      python3 $S card {PREV}                                                         (og/{PREVF}.png and og/{PREVF}-manual.png, orange)
    Review legacy/scope/{PREVF}.json (source tag and commit, every file's SHA-256, the live site and Zenodo comparisons) and the
    cards; commit them to the development repository.
 2. (decide) Serve {PREV} at samplesize.org/legacy/scope/{PREVF}/? Add the line {PREVF} to legacy/scope/published.txt, then
      python3 $S index                                                               (legacy/scope/index.html, the archive page)
    and commit both. (The archive page is exported to the public repository too; 93.36's folder also, by the owner's decision.)
 3. (decide) Publish {NEW} in the public repository (development-notes/hand-off-93-36-materials/664/make_public_repo.py):
      build, verify, publish (the owner confirms), then tag v{NEW} and v{NEWP} there; site-check --pages.
    The allowlist keeps the share images and icons out (they are named at samplesize.org); tag every published version, because
    step 1 of the next release copies from that tag.
 4. Deploy samplesize.org from the public tree (the current version, and the published legacy copies):
      bash mcp/deploy/deploy-gcloud.sh --public ~/Agent/scope --with-legacy --yes --project scope-sample-size --region us-central1 \\
        --domain samplesize.org --base-path /scope --service scope-mcp        (add --hosting-only when the MCP server did not change)
    It stages (the calculator's files from the public tree; the site's own cards, the current ones at og/{NEWF}.png and
    og/{NEWF}-manual.png, the icons and /scope/version.json), checks before deploying (site_refs.mjs, the legacy manifests and the
    archive page), deploys, and checks after: site_refs.mjs --live, site_hosts.mjs (the calculator at the domain and at the hosting
    site's own names scope-sample-size.web.app and .firebaseapp.com, with no version-check dialog, #727), and
    python3 $S verify --site https://samplesize.org --browser
 5. After the deploy: Facebook's Sharing Debugger and LinkedIn's Post Inspector for https://samplesize.org/scope/, /scope/manual/
    and the legacy pages, if published; the Zenodo record's new version (#179, #688) when the release is archived there.
 6. Record what was archived and published: the release-log entry, the hand-off, and legacy/scope/published.txt in the commit.
"""


def cmd_plan(a):
    prev = a.previous
    if not prev:
        m = re.match(r'(\d+)\.(\d\d)', a.new)
        prev = '%s.%02d' % (m.group(1), int(m.group(2)) - 1) if m and int(m.group(2)) > 0 else '?'
    print(PLAN.format(NEW=a.new, NEWP=a.new + '0', NEWF=folder_of(a.new), PREV=prev, PREVF=folder_of(prev) if prev != '?' else '?'))


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--root', default=os.getcwd())
    sub = ap.add_subparsers(dest='cmd', required=True)
    p = sub.add_parser('plan'); p.add_argument('--new', required=True); p.add_argument('--previous')
    p = sub.add_parser('archive'); p.add_argument('version'); p.add_argument('--ref'); p.add_argument('--public', default=PUBLIC_URL)
    p.add_argument('--full', action='store_true'); p.add_argument('--compare-live'); p.add_argument('--force', action='store_true')
    p.add_argument('--zenodo', default='auto'); p.add_argument('--zenodo-zip')
    p = sub.add_parser('zenodo'); p.add_argument('version'); p.add_argument('--zenodo', default='auto'); p.add_argument('--zenodo-zip')
    p = sub.add_parser('card'); p.add_argument('version'); p.add_argument('--icons', action='store_true')
    p = sub.add_parser('index'); p.add_argument('--out'); p.add_argument('--present'); p.add_argument('--site', default=SITE)
    p.add_argument('--check', action='store_true')
    p = sub.add_parser('stage'); p.add_argument('--pub', required=True); p.add_argument('--mode', choices=['wrapper', 'bare'], default='wrapper')
    p.add_argument('--site', default=SITE)
    p = sub.add_parser('verify'); p.add_argument('--site', default=SITE); p.add_argument('--mode', choices=['wrapper', 'bare'], default='wrapper')
    p.add_argument('--browser', action='store_true'); p.add_argument('--shots')
    p = sub.add_parser('og'); p.add_argument('--set', required=True)
    a = ap.parse_args()
    {'plan': cmd_plan, 'archive': cmd_archive, 'zenodo': cmd_zenodo, 'card': cmd_card, 'index': cmd_index, 'stage': cmd_stage, 'verify': cmd_verify,
     'og': cmd_og}[a.cmd](a)


if __name__ == '__main__':
    main()
