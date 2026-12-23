#!/bin/bash
# Assemble a local copy of the site with one or more language builds, the way the hosting serves them:
#   <site>/scope/index.html (English), <site>/scope/<lang>/index.html, and the shared files (tour, manual, release notes, llms.txt).
#   bash make-site.sh <site-dir> <english index.html> <repo checkout for the shared files> [<lang> <lang index.html>]...
# Then serve it: python3 -m http.server 8765 --directory <site-dir>  and open http://localhost:8765/scope/
set -euo pipefail
SITE="$1"; EN="$2"; REPO="$3"; shift 3
rm -rf "$SITE"; mkdir -p "$SITE/scope"
cp "$EN" "$SITE/scope/index.html"
for f in tour manual scope-release-notes.json llms.txt; do ln -s "$REPO/$f" "$SITE/scope/$f"; done
while [ $# -ge 2 ]; do mkdir -p "$SITE/scope/$1"; cp "$2" "$SITE/scope/$1/index.html"; shift 2; done
echo "site ready: $SITE/scope (languages: $(ls -d "$SITE"/scope/*/ | xargs -n1 basename | grep -v -E '^(tour|manual)$' | tr '\n' ' '))"
