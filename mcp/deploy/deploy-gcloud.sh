#!/usr/bin/env bash
# Deploys the SCOPE MCP server to Google Cloud Run and the calculator to Firebase Hosting on your own domain:
#   https://<domain><base>/       the calculator (and privacy.html, terms.html, llms.txt, the share image scope-homepage-og.png and icons/;
#                                 /llms.txt, /favicon.ico, /apple-touch-icon.png and /apple-touch-icon-precomposed.png at the site root too;
#                                 /robots.txt and /sitemap.xml at the site root, written at each deployment by scripts/site_index.mjs, #722)
#   https://<domain><base>/mcp          the MCP endpoint for Claude and every other client (Firebase Hosting rewrites it to Cloud Run)
#   https://<domain><base>/mcp/chatgpt  the same server with the view metadata ChatGPT expects (for example /scope/mcp/chatgpt)
#   https://<domain>/ and https://<domain><base>   forwarded to https://<domain><base>/; for a domain without a subdomain (such as
#   samplesize.org), https://www.<domain>/... forwarded (301, path and query kept) to https://<domain>/... (a redirect domain, set in the console)
# SCOPE's own deployment: --domain samplesize.org --base-path /scope (https://samplesize.org/scope/, https://samplesize.org/scope/mcp).
# Run it from the repository root (the folder that holds pathology-ai-sample-size-calculator.html):
#   bash mcp/deploy/deploy-gcloud.sh (--public DIR | --from-dev) [--dry-run] [--project ID] [--region R] [--domain D] [--base-path /scope] [--service scope-mcp]
#        [--create-project] [--billing instance|request] [--max-instances 1] [--min-instances 0] [--memory 2Gi] [--budget-usd N] [--yes]
#        [--allow-dirty]   (deploy files that differ from the commit; by default the hosted copy must be the committed build)
#        [--no-www]        (do not list the www.<domain> redirect domain among the console steps)
#        [--hosting-only]  (deploy only the site's files to Firebase Hosting: no Cloud Run build, no API, IAM or budget step; the
#                          rewrites still name --service and --region; for a change to the site's files alone)
#        [--with-legacy]   (also stage, deploy and verify the legacy copies listed in legacy/scope/published.txt under
#                          /legacy/scope/: each version's exact files, its notice pages and the Legacy Archive page; #691)
#        [--stage-only]    (stage everything and write firebase.json, then stop before any sign-in or deployment: preview the site
#                          with "firebase emulators:start --only hosting" in the staged hosting folder)
#        [--analytics FILE]  (#725: the site's consent banner and Google Analytics, added to the hosted pages only; FILE, kept outside
#                          the repositories, holds the ids: { "ga4": "G-...", "gtm": "GTM-..." }; without it the site has neither)
#        [--analytics-tag ga4|gtm] [--analytics-events features|design|inputs] [--analytics-audience everyone|eu-optin]
#                          (the choices of #725; defaults in mcp/deploy/site-analytics/site-config.json or FILE; inputs also records
#                          the values a person enters and the names given to table rows, through the free-text guard)
#        [--allow-contact-email]  (#725: let the privacy policy and the terms publish the e-mail address they were rendered with,
#                          render_texts.py --contact-email; without it the analytics step refuses a page that holds one)
#        [--mcp-analytics off|calls|full-claude|full-both]  (#725: the MCP server's usage events, sent to GA4 by the Measurement
#                          Protocol: off (default), tool calls (with the Study-design options of a computed plan, identifiers only,
#                          and the package named by the X-Scope-Channel header), full detail on <base>/mcp with calls only on /mcp/chatgpt,
#                          or full detail on both; full detail is the Study design, the numeric and choice inputs that differ from the
#                          defaults, and the result cards, never free text)
#        [--mcp-analytics-secret NAME]  (the Secret Manager secret that holds the Measurement Protocol API secret; default
#                          scope-ga-mp-secret; the measurement id is FILE's "mcp" value, else its "ga4" value)
#        --public DIR | --from-dev
#                          where the calculator's files come from. --public DIR (#691 Q4): the public repository's tree of this release
#                          (its clone at the release tag, for example ~/Agent/scope, or the folder make_public_repo.py build wrote),
#                          so that the site serves exactly the public files (the readable sources without comments, the release notes
#                          without build paths); the site's own share images and icons still come from this repository, which alone
#                          holds them (#691 Q5). Its index.html must equal this repository's (the same release). --from-dev serves this
#                          development tree instead (for a test deployment). One of the two is required.
# Before the deployment, every address a page names on its own site (share image, icons, manifest) must be a staged file
# (scripts/site_refs.mjs --staged); after it, each is fetched from the live site, and the script exits with status 1 if one fails.
# Every value can also come from the environment: SCOPE_PROJECT, SCOPE_REGION, SCOPE_DOMAIN, SCOPE_BASE_PATH, SCOPE_SERVICE,
# SCOPE_BILLING, SCOPE_MAX_INSTANCES, SCOPE_MIN_INSTANCES, SCOPE_MEMORY, SCOPE_BUDGET_USD. Costs and the choices: deploy/README.md.
# --dry-run prints every command (and every file it would write) without running anything.
# Works with the bash 3.2 of macOS. Sign-in is through the browser (gcloud auth login, firebase login); no key file is stored.
set -euo pipefail

DRY=0; YES=0; CREATE=0; ALLOW_DIRTY=0; NO_WWW=0; HOSTING_ONLY=0; FROM_DEV=0; PUBLIC_TREE="${SCOPE_PUBLIC_TREE:-}"; WITH_LEGACY=0; STAGE_ONLY=0
ANALYTICS="${SCOPE_ANALYTICS_CONFIG:-}"; A_TAG=""; A_EVENTS=""; A_AUDIENCE=""; A_ALLOW_EMAIL=0; MCP_ANALYTICS="${SCOPE_MCP_ANALYTICS:-off}"; MCP_SECRET="${SCOPE_MCP_ANALYTICS_SECRET:-scope-ga-mp-secret}"
PROJECT="${SCOPE_PROJECT:-}"; REGION="${SCOPE_REGION:-}"; DOMAIN="${SCOPE_DOMAIN:-}"; BASE_PATH="${SCOPE_BASE_PATH:-}"; SERVICE="${SCOPE_SERVICE:-}"
BILLING_MODE="${SCOPE_BILLING:-instance}"; MAX_INSTANCES="${SCOPE_MAX_INSTANCES:-1}"; MIN_INSTANCES="${SCOPE_MIN_INSTANCES:-0}"; BUDGET_USD="${SCOPE_BUDGET_USD:-}"
MEMORY="${SCOPE_MEMORY:-2Gi}"
REPO_ROOT="${REPO_ROOT:-$PWD}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$(cd "$HERE/.." && pwd)"

usage() { awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "${BASH_SOURCE[0]}"; exit "${1:-0}"; }
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY=1 ;;
    --yes|-y) YES=1 ;;
    --create-project) CREATE=1 ;;
    --allow-dirty) ALLOW_DIRTY=1 ;;
    --no-www) NO_WWW=1 ;;
    --hosting-only) HOSTING_ONLY=1 ;;
    --public) PUBLIC_TREE="$2"; shift ;;
    --from-dev) FROM_DEV=1 ;;
    --with-legacy) WITH_LEGACY=1 ;;
    --stage-only) STAGE_ONLY=1; HOSTING_ONLY=1 ;;
    --analytics) ANALYTICS="$2"; shift ;;
    --analytics-tag) A_TAG="$2"; shift ;;
    --analytics-events) A_EVENTS="$2"; shift ;;
    --analytics-audience) A_AUDIENCE="$2"; shift ;;
    --allow-contact-email) A_ALLOW_EMAIL=1 ;;
    --mcp-analytics) MCP_ANALYTICS="$2"; shift ;;
    --mcp-analytics-secret) MCP_SECRET="$2"; shift ;;
    --billing) BILLING_MODE="$2"; shift ;;
    --max-instances) MAX_INSTANCES="$2"; shift ;;
    --min-instances) MIN_INSTANCES="$2"; shift ;;
    --budget-usd) BUDGET_USD="$2"; shift ;;
    --memory) MEMORY="$2"; shift ;;
    --project) PROJECT="$2"; shift ;;
    --region) REGION="$2"; shift ;;
    --domain) DOMAIN="$2"; shift ;;
    --base-path) BASE_PATH="$2"; shift ;;
    --service) SERVICE="$2"; shift ;;
    --repo) REPO_ROOT="$2"; shift ;;
    -h|--help) usage 0 ;;
    *) echo "Unknown option: $1" >&2; usage 1 ;;
  esac
  shift
done
case "$BILLING_MODE" in instance|request) ;; *) echo "--billing takes instance or request" >&2; exit 1 ;; esac
case "$MAX_INSTANCES" in ''|*[!0-9]*) echo "--max-instances takes a whole number" >&2; exit 1 ;; esac
case "$MIN_INSTANCES" in ''|*[!0-9]*) echo "--min-instances takes a whole number" >&2; exit 1 ;; esac
case "$BUDGET_USD" in ''|*[!0-9]*) [ -z "$BUDGET_USD" ] || { echo "--budget-usd takes a whole number of US dollars" >&2; exit 1; } ;; esac
case "$MCP_ANALYTICS" in off|calls|full-claude|full-both) ;; *) echo "--mcp-analytics takes off, calls, full-claude or full-both" >&2; exit 1 ;; esac
if [ -n "$ANALYTICS" ]; then [ -f "$ANALYTICS" ] || { echo "--analytics $ANALYTICS: no such file" >&2; exit 1; }; ANALYTICS="$(cd "$(dirname "$ANALYTICS")" && pwd)/$(basename "$ANALYTICS")"; fi
if [ -z "$ANALYTICS" ] && { [ -n "$A_TAG" ] || [ -n "$A_EVENTS" ] || [ -n "$A_AUDIENCE" ]; }; then echo "--analytics-tag, --analytics-events and --analytics-audience need --analytics FILE" >&2; exit 1; fi
if [ "$MCP_ANALYTICS" != off ] && [ -z "$ANALYTICS" ]; then echo "--mcp-analytics needs --analytics FILE (its measurement id)" >&2; exit 1; fi

say()  { printf '\n== %s\n' "$*"; }
note() { printf '   %s\n' "$*"; }
die()  { printf '\nERROR: %s\n' "$*" >&2; exit 1; }
# run CMD...: print it; run it unless --dry-run
run() {
  printf '+'; printf ' %q' "$@"; printf '\n'
  if [ "$DRY" -eq 0 ]; then "$@"; fi
}
# write_file PATH: write stdin to PATH (in --dry-run, print it instead)
write_file() {
  local p="$1" body; body="$(cat)"
  printf '+ write %s\n' "$p"
  if [ "$DRY" -eq 1 ]; then printf '%s\n' "$body" | sed 's/^/    | /'; else printf '%s\n' "$body" > "$p"; fi
}
# ask VAR "question" "default": keeps a value already given, else prompts (in --dry-run or with --yes, takes the default)
ask() {
  local var="$1" q="$2" def="${3:-}" cur ans
  eval "cur=\${$var:-}"
  if [ -n "$cur" ]; then return 0; fi
  if [ "$DRY" -eq 1 ] || [ "$YES" -eq 1 ]; then
    [ -n "$def" ] || die "$q: give it with a flag or an environment variable (see --help)"
    eval "$var=\$def"; note "$q: $def"; return 0
  fi
  if [ -n "$def" ]; then read -r -p "$q [$def]: " ans; else read -r -p "$q: " ans; fi
  ans="${ans:-$def}"; [ -n "$ans" ] || die "$q is required"
  eval "$var=\$ans"
}
confirm() {   # confirm "question" -> 0 for yes
  if [ "$DRY" -eq 1 ] || [ "$YES" -eq 1 ]; then return 0; fi
  local a; read -r -p "$1 [y/N]: " a; case "$a" in y|Y|yes|YES) return 0 ;; *) return 1 ;; esac
}

# ---- 0. the repository and the tools -----------------------------------------------------------------------------------------
say "Checking the repository and the tools"
[ -f "$REPO_ROOT/pathology-ai-sample-size-calculator.html" ] && [ -f "$REPO_ROOT/index.html" ] \
  || die "run this from the repository root (pathology-ai-sample-size-calculator.html and index.html), or pass --repo <path>"
[ -f "$SERVER_DIR/package.json" ] && [ -f "$SERVER_DIR/Dockerfile" ] || die "the server folder ($SERVER_DIR) lacks package.json or Dockerfile"
note "repository: $REPO_ROOT"; note "server:     $SERVER_DIR"
# The hosted copy must be the committed (released) build: no uncommitted change to a file it serves.
if command -v git >/dev/null 2>&1 && git -C "$REPO_ROOT" rev-parse --git-dir >/dev/null 2>&1; then
  DIRTY="$(git -C "$REPO_ROOT" status --porcelain -- index.html pathology-ai-sample-size-calculator.html scope-release-notes.json manual tour llms.txt integrations/listing scope-homepage-og.png icons og legacy "${SERVER_DIR#$REPO_ROOT/}" 2>/dev/null || true)"
  TAGS="$(git -C "$REPO_ROOT" tag --points-at HEAD 2>/dev/null | tr '\n' ' ')"
  VER="$(grep -o 'SCOPE_VERSION = "[^"]*"' "$REPO_ROOT/pathology-ai-sample-size-calculator.html" | head -1)"
  note "commit:     $(git -C "$REPO_ROOT" rev-parse --short HEAD) ${TAGS:+(tags: $TAGS)}; $VER"
  [ -n "$TAGS" ] || note "warning: HEAD carries no release tag; deploy the released commit (git checkout v93.360 or main after the release)"
  if [ -n "$DIRTY" ]; then
    note "files that differ from the commit:"; printf '%s\n' "$DIRTY" | sed 's/^/     /'
    if [ "$ALLOW_DIRTY" -eq 1 ] || [ "$DRY" -eq 1 ]; then note "(continuing: --allow-dirty or --dry-run)"; else die "commit these files (or pass --allow-dirty): the hosted copy must be the committed build"; fi
  fi
fi
# The calculator's files: the public tree of this release (#691 Q4), or this development tree when asked for explicitly.
if [ -n "$PUBLIC_TREE" ] && [ "$FROM_DEV" -eq 1 ]; then die "pass --public DIR or --from-dev, not both"; fi
if [ -n "$PUBLIC_TREE" ]; then
  [ -f "$PUBLIC_TREE/index.html" ] && [ -f "$PUBLIC_TREE/pathology-ai-sample-size-calculator.html" ] \
    || die "--public $PUBLIC_TREE: not a public tree (it lacks index.html or pathology-ai-sample-size-calculator.html)"
  PUBLIC_TREE="$(cd "$PUBLIC_TREE" && pwd)"
  cmp -s "$PUBLIC_TREE/index.html" "$REPO_ROOT/index.html" \
    || die "the public tree's index.html differs from this repository's: it is not this release (check out the public tag of this version, or build the export)"
  if git -C "$PUBLIC_TREE" rev-parse --git-dir >/dev/null 2>&1; then
    [ -z "$(git -C "$PUBLIC_TREE" status --porcelain 2>/dev/null)" ] || die "the public tree $PUBLIC_TREE has local changes: the site serves the published files only"
    note "public tree: $PUBLIC_TREE, commit $(git -C "$PUBLIC_TREE" rev-parse --short HEAD) (tags: $(git -C "$PUBLIC_TREE" tag --points-at HEAD 2>/dev/null | tr '\n' ' '))"
  else
    note "public tree: $PUBLIC_TREE (an export folder, not a git clone)"
  fi
  CALC_SRC="$PUBLIC_TREE"
elif [ "$FROM_DEV" -eq 1 ]; then
  CALC_SRC="$REPO_ROOT"
  note "the calculator's files come from this development tree (--from-dev): the comments and build paths that the public export removes are served"
else
  die "pass --public <the public tree of this release> (the site serves the public repository's files; #691) or --from-dev (a test deployment)"
fi

missing_tool=0
if ! command -v gcloud >/dev/null 2>&1; then
  note "gcloud (Google Cloud CLI) is not installed. Install it with Homebrew:  brew install --cask google-cloud-sdk"
  note "  (or see https://cloud.google.com/sdk/docs/install), then open a new terminal and run this script again."
  missing_tool=1
fi
if ! command -v firebase >/dev/null 2>&1; then
  note "firebase (Firebase CLI) is not installed. Install it with npm:  npm install -g firebase-tools"
  missing_tool=1
fi
if ! command -v node >/dev/null 2>&1; then
  note "node (Node.js 20 or later) is not installed. Install it with Homebrew:  brew install node"
  missing_tool=1
fi
if [ "$missing_tool" -eq 1 ]; then
  if [ "$DRY" -eq 1 ]; then note "(dry run: continuing to print the commands)"; else die "install the tools above first"; fi
fi

# ---- 1. sign-in, project, billing ---------------------------------------------------------------------------------------------
if [ "$STAGE_ONLY" -eq 1 ]; then
  say "Staging only (--stage-only): no sign-in, no project, billing or cloud step"
  PROJECT="${PROJECT:-scope-stage-only}"
else
say "Google Cloud sign-in"
if [ "$DRY" -eq 1 ]; then
  run gcloud auth list --filter=status:ACTIVE --format='value(account)'
  note "(dry run: if no account is active, the script runs:)"; run gcloud auth login
else
  ACCOUNT="$(gcloud auth list --filter=status:ACTIVE --format='value(account)' 2>/dev/null | head -1 || true)"
  if [ -z "$ACCOUNT" ]; then note "No active account: a browser window opens for the sign-in."; run gcloud auth login; fi
  ACCOUNT="$(gcloud auth list --filter=status:ACTIVE --format='value(account)' 2>/dev/null | head -1 || true)"
  [ -n "$ACCOUNT" ] || die "the sign-in did not complete"
  note "signed in as $ACCOUNT"
fi

say "Project"
if [ -z "$PROJECT" ] && [ "$DRY" -eq 0 ] && [ "$YES" -eq 0 ]; then
  note "Your projects:"; gcloud projects list --format='table(projectId,name)' 2>/dev/null | sed 's/^/     /' || true
  read -r -p "Project id (an existing one, or a new id to create, 6-30 lowercase letters, digits, hyphens): " PROJECT
fi
[ -n "$PROJECT" ] || { [ "$DRY" -eq 1 ] && PROJECT="scope-mcp-example"; } || true
[ -n "$PROJECT" ] || die "a project id is required (--project)"
note "project: $PROJECT"
if [ "$DRY" -eq 1 ]; then
  run gcloud projects describe "$PROJECT" --format='value(projectId)'
  note "(dry run: if the project does not exist and you agree, the script runs:)"; run gcloud projects create "$PROJECT" --name="SCOPE MCP"
else
  if ! gcloud projects describe "$PROJECT" --format='value(projectId)' >/dev/null 2>&1; then
    if [ "$CREATE" -eq 1 ] || confirm "Project $PROJECT does not exist (or you cannot see it). Create it?"; then
      run gcloud projects create "$PROJECT" --name="SCOPE MCP"
    else die "choose an existing project or allow creating it (--create-project)"; fi
  fi
fi
run gcloud config set project "$PROJECT"
fi

if [ "$STAGE_ONLY" -eq 0 ]; then
say "Billing (Cloud Run needs a billing account; the free tiers still apply)"
if [ "$DRY" -eq 1 ]; then
  run gcloud billing projects describe "$PROJECT" --format='value(billingEnabled)'
else
  BILLING="$(gcloud billing projects describe "$PROJECT" --format='value(billingEnabled)' 2>/dev/null || true)"
  if [ "$BILLING" != "True" ]; then
    note "Billing is not enabled for $PROJECT. Your billing accounts:"
    gcloud billing accounts list --format='table(name,displayName,open)' 2>/dev/null | sed 's/^/     /' || true
    note "Link one with:  gcloud billing projects link $PROJECT --billing-account=XXXXXX-XXXXXX-XXXXXX"
    note "or in the console: https://console.cloud.google.com/billing/linkedaccount?project=$PROJECT"
    note "(a new billing account is created at https://console.cloud.google.com/billing/create)"
    ACC=""
    if [ "$YES" -eq 0 ]; then read -r -p "Billing account id to link now (blank to stop here): " ACC; fi
    [ -n "$ACC" ] || die "link a billing account, then run the script again"
    run gcloud billing projects link "$PROJECT" --billing-account="$ACC"
  else note "billing is enabled"; fi
fi
fi

# ---- 2. the choices ---------------------------------------------------------------------------------------------------------
say "Deployment choices"
ask REGION "Region (Cloud Run and the Hosting rewrite)" "us-central1"
ask DOMAIN "Domain where the calculator and its MCP endpoint will live (e.g. samplesize.org; or $PROJECT.web.app to start with Firebase's address)" "$PROJECT.web.app"
ask BASE_PATH "Base path of the calculator" "/scope"
ask SERVICE "Cloud Run service name" "scope-mcp"
DOMAIN="${DOMAIN#https://}"; DOMAIN="${DOMAIN#http://}"; DOMAIN="${DOMAIN%%/*}"
case "$BASE_PATH" in /*) ;; *) BASE_PATH="/$BASE_PATH" ;; esac
BASE_PATH="${BASE_PATH%/}"                     # "" means the site root
PUBLIC_BASE_URL="https://$DOMAIN$BASE_PATH/"
# a domain without a subdomain (one dot, such as samplesize.org) also gets www.<domain> as a redirect domain (the console steps below)
WWW=""
case "$DOMAIN" in
  *.web.app|*.firebaseapp.com|www.*) ;;
  *.*.*) ;;
  *.*) [ "$NO_WWW" -eq 1 ] || WWW="www.$DOMAIN" ;;
esac
note "calculator:    $PUBLIC_BASE_URL"
[ -z "$WWW" ] || note "www:           https://$WWW/... forwards (301, path and query kept) to https://$DOMAIN/... (a redirect domain, step 7)"
note "MCP endpoints: https://$DOMAIN$BASE_PATH/mcp (Claude and other clients), https://$DOMAIN$BASE_PATH/mcp/chatgpt (ChatGPT)"
if [ "$BILLING_MODE" = "request" ]; then
  CPU_FLAG="--cpu-throttling"
  note "billing: request-based (CPU only while a request runs): a Monte-Carlo interval longer than one call advances only during later calls"
else
  CPU_FLAG="--no-cpu-throttling"
  note "billing: instance-based (CPU for the whole life of an instance, billed for that life): a slow interval finishes in the background"
fi
note "instances: at most $MAX_INSTANCES, at least $MIN_INSTANCES$([ "$MAX_INSTANCES" -gt 1 ] && printf ' (with more than one instance, the reuse of a background result is best effort)')"
[ "$STAGE_ONLY" -eq 1 ] || confirm "Deploy with these settings?" || die "stopped"

# ---- 3. APIs ----------------------------------------------------------------------------------------------------------------
if [ "$HOSTING_ONLY" -eq 1 ]; then
  say "Hosting only (--hosting-only): no API, IAM, Cloud Run or budget step; the MCP server stays as deployed"
else
say "Enabling the APIs"
run gcloud services enable run.googleapis.com artifactregistry.googleapis.com cloudbuild.googleapis.com firebasehosting.googleapis.com --project "$PROJECT"
# A project created since 2024 builds with the Compute Engine default service account, which may lack the build permissions
# ("PERMISSION_DENIED: Build failed because the default service account is missing required IAM permissions"): grant it the Cloud
# Run Builder role (https://cloud.google.com/run/docs/configuring/services/build-service-account). Idempotent; a minute to propagate.
if [ "$DRY" -eq 1 ]; then PNUM="<project-number>"; run gcloud projects describe "$PROJECT" --format='value(projectNumber)'
else PNUM="$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')"; fi
SA_DOMAIN=developer.gserviceaccount.com   # the Compute Engine default service account is <project number>-compute at this domain
run gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$PNUM-compute@$SA_DOMAIN" \
  --role=roles/run.builder --condition=None --quiet --format='value(etag)'
fi

# ---- 4. stage the build ------------------------------------------------------------------------------------------------------
say "Staging the server image and the hosting files"
if [ "$DRY" -eq 1 ]; then STAGE="/tmp/scope-deploy.XXXXXX"; printf '+ STAGE=$(mktemp -d /tmp/scope-deploy.XXXXXX)\n'; else STAGE="$(mktemp -d /tmp/scope-deploy.XXXXXX)"; fi
IMG="$STAGE/server"; PUB="$STAGE/hosting/public"; SITE="$PUB$BASE_PATH"
run mkdir -p "$IMG" "$SITE"
for f in package.json package-lock.json Dockerfile .dockerignore; do run cp "$SERVER_DIR/$f" "$IMG/$f"; done
run cp -R "$SERVER_DIR/src" "$SERVER_DIR/scripts" "$IMG/"
# #688: the Agent Skill the server delivers with its tools (Skills over MCP), from integrations/skills/ of the commit
run mkdir -p "$IMG/skills"
run cp -R "$REPO_ROOT/integrations/skills/scope-sample-size-planning" "$IMG/skills/"
# the calculator files from the repository root; the page interface is inserted into this copy when the build lacks it
# 93.40: a page that names language versions (hreflang alternates) is deployed with them: an English-only staging would serve links to
# pages that do not exist (prepare_static.mjs lists them as not checked when it stages English only, as a fresh checkout's tests do)
if grep -q 'rel="alternate" hreflang=' "$CALC_SRC/index.html" 2>/dev/null && [ -z "${SCOPE_LANGUAGES_DIR:-}" ]; then
  die "the calculator names its language versions (hreflang), but no language tree is given: set SCOPE_LANGUAGES_DIR to the built site folder (the language build's site/scope; the public tree's own language folders lack the narration clips and the link cards)"
fi
run node "$SERVER_DIR/scripts/prepare_static.mjs" --repo "$CALC_SRC" --assets "$REPO_ROOT" --out "$IMG/static"
run cp -R "$IMG/static/." "$SITE/"
if [ "$DRY" -eq 1 ]; then
  note "(prepare_static copies, when present: llms.txt, CITATION.cff, LICENSE, LICENSE-docs, NOTICE, TRADEMARKS.md, integrations/listing/privacy-policy.html as privacy.html,"
  note " integrations/listing/terms-of-use.html as terms.html; it reports each one that is missing), the share image scope-homepage-og.png and icons/,"
  note " and stops if a page names a file of its own site that it did not stage)"
  run test -f "$CALC_SRC/llms.txt"
  note "(dry run: when it exists, llms.txt is also copied to the site root:)"; run cp "$CALC_SRC/llms.txt" "$PUB/llms.txt"
else
  if [ -f "$CALC_SRC/llms.txt" ]; then run cp "$CALC_SRC/llms.txt" "$PUB/llms.txt"; else note "warning: llms.txt is missing at the root of $CALC_SRC (not served)"; fi
  for f in privacy.html terms.html; do [ -f "$SITE/$f" ] || note "warning: $f is missing (integrations/listing/ in the repository); it will not be served"; done
fi
# the icons that browsers and apps ask for by name at the domain root (icons/ is served at the base path, by prepare_static)
for f in favicon.ico apple-touch-icon.png; do
  if [ -f "$REPO_ROOT/icons/$f" ]; then run cp "$REPO_ROOT/icons/$f" "$PUB/$f"; else note "warning: icons/$f is missing (the site-assets script of the development repository makes it)"; fi
done
if [ -f "$REPO_ROOT/icons/apple-touch-icon.png" ]; then run cp "$REPO_ROOT/icons/apple-touch-icon.png" "$PUB/apple-touch-icon-precomposed.png"; fi
# every address a staged page names on its own site must be a staged file (prepare_static checked the base path; this adds the root),
# and every page that carries the inline icon names the site's icon files, which prepare_static writes into it (#775, scope-fix:site-icons)
run node "$SERVER_DIR/scripts/site_refs.mjs" --staged "$SITE" --root "$PUB" --require-icons
# #691: the published legacy copies under /legacy/scope/: each version's exact files (checked against its manifest), which stay
# bit-identical to their public release tag, its notice pages around them, the orange cards and icons, and the Legacy Archive page
if [ "$WITH_LEGACY" -eq 1 ]; then run python3 "$HERE/release_versions.py" --root "$REPO_ROOT" stage --pub "$PUB" --site "https://$DOMAIN"; fi
# #722: robots.txt and sitemap.xml at the site root, from the domain and the staged pages. The sitemap lists each page that names
# itself as canonical (none on a mirror or a test on *.web.app). robots.txt disallows only <base>/mcp and <base>/healthz: /legacy/ stays
# crawlable, because its noindex (the header rule below and its robots meta tag) is read only on a page a search engine may fetch.
run node "$SERVER_DIR/scripts/site_index.mjs" --pub "$PUB" --site "https://$DOMAIN" --base "$BASE_PATH" --repo "$CALC_SRC"
# #725: the consent banner and Google Analytics, added to the hosted pages only (the MCP image's copy and the exact files of the legacy
# versions stay as published): two files under <base>/site/ named by their content hash, one inline snippet per served page, and, for
# the audience eu-optin, one small country file per country for Firebase Hosting's i18n rewrites
I18N_JSON=""; A_HEADERS=""
if [ -n "$ANALYTICS" ]; then
  [ -f "$SERVER_DIR/scripts/site_analytics.mjs" ] && [ -d "$SERVER_DIR/deploy/site-analytics" ] \
    || die "--analytics: the site's consent banner code (mcp/scripts/site_analytics.mjs, mcp/deploy/site-analytics/) is not in this checkout; it is kept in the development repository (#725)"
  A_ARGS=(--pub "$PUB" --base "${BASE_PATH:-/}" --config "$ANALYTICS" --assets "$REPO_ROOT" --json)
  # the privacy policy must describe the MCP level deployed with it (a hosting-only deployment leaves the server as it is)
  [ "$HOSTING_ONLY" -eq 1 ] || A_ARGS+=(--mcp "$MCP_ANALYTICS")
  [ -z "$A_TAG" ] || A_ARGS+=(--tag "$A_TAG"); [ -z "$A_EVENTS" ] || A_ARGS+=(--events "$A_EVENTS"); [ -z "$A_AUDIENCE" ] || A_ARGS+=(--audience "$A_AUDIENCE")
  [ "$A_ALLOW_EMAIL" -eq 0 ] || A_ARGS+=(--allow-contact-email)
  if [ "$DRY" -eq 1 ]; then run node "$SERVER_DIR/scripts/site_analytics.mjs" "${A_ARGS[@]}"; A_OUT='{"i18nRoot":null}'
  else printf '+ node %s' "$SERVER_DIR/scripts/site_analytics.mjs"; printf ' %q' "${A_ARGS[@]}"; printf '\n'; A_OUT="$(node "$SERVER_DIR/scripts/site_analytics.mjs" "${A_ARGS[@]}")" || die "the site analytics step failed"; fi
  I18N_ROOT="$(printf '%s' "$A_OUT" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const j=JSON.parse(s);process.stdout.write(j.i18nRoot||"")})')"
  [ -z "$I18N_ROOT" ] || I18N_JSON="\"i18n\": { \"root\": \"/$I18N_ROOT\" },"
  A_HEADERS=",
      { \"source\": \"$BASE_PATH/site/consent.*\", \"headers\": [ { \"key\": \"Cache-Control\", \"value\": \"public, max-age=31536000, immutable\" } ] },
      { \"source\": \"$BASE_PATH/site/region.json\", \"headers\": [ { \"key\": \"Cache-Control\", \"value\": \"private, no-store\" } ] }"
fi

# ---- 5. Cloud Run -----------------------------------------------------------------------------------------------------------
RUN_URL=""
if [ "$HOSTING_ONLY" -eq 0 ]; then
say "Deploying the MCP server to Cloud Run (Cloud Build builds the image; the first build takes several minutes)"
# #725: the server's usage events (Measurement Protocol): the level and the measurement id as variables, the API secret from Secret Manager
MCP_A_ENV=""; MCP_A_SECRET_ARGS=()
if [ "$MCP_ANALYTICS" != off ]; then
  MP_ID="$(node -e 'const j=require(process.argv[1]);process.stdout.write(String(j.mcp||j.ga4||""))' "$ANALYTICS")"
  case "$MP_ID" in G-*) ;; *) die "--mcp-analytics: $ANALYTICS gives no measurement id (\"mcp\" or \"ga4\": G-...)" ;; esac
  run gcloud services enable secretmanager.googleapis.com --project "$PROJECT"
  if [ "$DRY" -eq 0 ] && ! gcloud secrets describe "$MCP_SECRET" --project "$PROJECT" >/dev/null 2>&1; then
    die "the secret $MCP_SECRET does not exist: create the API secret in GA4 (Admin > Data streams > the stream > Measurement Protocol API secrets) and store it with:  printf %s 'THE-SECRET' | gcloud secrets create $MCP_SECRET --data-file=- --project $PROJECT"
  fi
  run gcloud secrets add-iam-policy-binding "$MCP_SECRET" --project "$PROJECT" --member="serviceAccount:$PNUM-compute@$SA_DOMAIN" --role=roles/secretmanager.secretAccessor --condition=None --quiet --format='value(etag)'
  MCP_A_ENV=",MCP_ANALYTICS=$MCP_ANALYTICS,GA_MP_MEASUREMENT_ID=$MP_ID"
  MCP_A_SECRET_ARGS=(--set-secrets "GA_MP_API_SECRET=$MCP_SECRET:latest")
  note "MCP analytics: $MCP_ANALYTICS, measurement id $MP_ID, API secret from Secret Manager ($MCP_SECRET)"
fi
run gcloud run deploy "$SERVICE" --source "$IMG" --region "$REGION" --project "$PROJECT" \
  --memory "$MEMORY" --cpu 2 --concurrency 4 --timeout 120 --min-instances "$MIN_INSTANCES" --max-instances "$MAX_INSTANCES" \
  --execution-environment gen2 --cpu-boost "$CPU_FLAG" --allow-unauthenticated --quiet \
  --set-env-vars "PUBLIC_BASE_URL=$PUBLIC_BASE_URL,POOL_SIZE=2,BACKGROUND_MAX_JOBS=1,CALL_TIMEOUT_MS=50000,LOG_LEVEL=info$MCP_A_ENV" ${MCP_A_SECRET_ARGS[@]+"${MCP_A_SECRET_ARGS[@]}"}
if [ "$DRY" -eq 1 ]; then RUN_URL="https://$SERVICE-<hash>-$REGION.a.run.app"; run gcloud run services describe "$SERVICE" --region "$REGION" --format='value(status.url)';
else RUN_URL="$(gcloud run services describe "$SERVICE" --region "$REGION" --project "$PROJECT" --format='value(status.url)')"; fi
note "Cloud Run address: $RUN_URL"
fi

# ---- 6. Firebase Hosting ----------------------------------------------------------------------------------------------------
if [ "$STAGE_ONLY" -eq 1 ]; then :
elif [ "$DRY" -eq 1 ]; then
  say "Firebase sign-in and project"
  run firebase login:list
  note "(dry run: if no account is signed in, the script runs:)"; run firebase login
  run firebase projects:list --json
  note "(dry run: if Firebase is not yet added to the project, the script runs:)"; run firebase projects:addfirebase "$PROJECT"
else
  say "Firebase sign-in and project"
  if firebase login:list 2>/dev/null | grep -qi 'no authorized accounts'; then run firebase login; fi
  if ! firebase projects:list --json 2>/dev/null | grep -q "\"projectId\": *\"$PROJECT\""; then run firebase projects:addfirebase "$PROJECT"; fi
fi

say "Writing the Hosting configuration"
RW="{ \"serviceId\": \"$SERVICE\", \"region\": \"$REGION\" }"
# The health check: Google's front end, in front of Firebase Hosting and Cloud Run alike, answers the exact path /healthz itself with
# Google's 404 before Hosting's redirects or rewrites are read (tested 2026-12-05 on samplesize.org and *.web.app), so the server's
# health check is reachable at <base>/healthz only (the address the documents name). With a base path, the root's /healthz rewrite is
# dropped (it never reached the server) and a /healthz redirect (Hosting matches it with or without the slash) serves /healthz/,
# which the front end lets through, with a 301 to <base>/healthz;
# without a base path the rewrite stays (a server outside Google's front end answers /healthz).
if [ -n "$BASE_PATH" ]; then HEALTH_RW="{ \"source\": \"$BASE_PATH/healthz\", \"run\": $RW },"; ROOT_HEALTH_RW=""; else HEALTH_RW=""; ROOT_HEALTH_RW="{ \"source\": \"/healthz\", \"run\": $RW },"; fi
if [ -n "$BASE_PATH" ]; then
  # Only the site root is redirected. Hosting itself answers $BASE_PATH with a 301 to $BASE_PATH/ (a folder with an index.html), and a
  # redirect whose source is $BASE_PATH also matches $BASE_PATH/ (Hosting ignores the trailing slash when it matches), which loops.
  REDIRECTS="[ { \"source\": \"/\", \"destination\": \"$BASE_PATH/\", \"type\": 302 }, { \"source\": \"/healthz\", \"destination\": \"$BASE_PATH/healthz\", \"type\": 301 } ]"
else REDIRECTS="[]"; fi
# /legacy (and /legacy/) lead to the Legacy Archive page while legacy copies are served (#691); a 302, so that the address can later
# serve something else (Hosting matches a source with or without its trailing slash; the destination is another path, so no loop)
if [ "$WITH_LEGACY" -eq 1 ]; then REDIRECTS="${REDIRECTS%]}, { \"source\": \"/legacy\", \"destination\": \"/legacy/scope/\", \"type\": 302 } ]"; REDIRECTS="${REDIRECTS/\[, /[ }"; fi
# #785 (option D): the frozen copies 093.37 to 093.39 probe the archive at the relative address <version>/legacy/scope/index.html, a 404
# on every visit; this 301 sends any address under a version folder's legacy/scope/ to the archive itself. It can never hide a real file
# (no version folder holds a legacy/ folder), and copies from 93.40 on ask the root address. RE2 named group (an empty group is not
# substituted, so the folder itself has its own rule); written single-quoted.
LEGACY_PROBE_RX='{ "regex": "^/legacy/scope/0\\d\\d\\.\\d\\d/legacy/scope/?$", "destination": "/legacy/scope/", "type": 301 }, { "regex": "^/legacy/scope/0\\d\\d\\.\\d\\d/legacy/scope/(?P<rest>.+)$", "destination": "/legacy/scope/:rest", "type": 301 }'
if [ "$WITH_LEGACY" -eq 1 ]; then REDIRECTS="${REDIRECTS%]}, $LEGACY_PROBE_RX ]"; fi
write_file "$STAGE/hosting/firebase.json" <<EOF
{
  "hosting": {
    "public": "public",
    "ignore": ["**/.*"],
    $I18N_JSON
    "redirects": $REDIRECTS,
    "rewrites": [
      { "source": "$BASE_PATH/mcp", "run": $RW },
      { "source": "$BASE_PATH/mcp/**", "run": $RW },
      $ROOT_HEALTH_RW $HEALTH_RW
      { "source": "/.well-known/openai-apps-challenge", "run": $RW }
    ],
    "headers": [
      { "source": "**/*.@(html|json|txt)", "headers": [ { "key": "Cache-Control", "value": "public, max-age=300" } ] },
      { "source": "$BASE_PATH/version.json", "headers": [ { "key": "Access-Control-Allow-Origin", "value": "*" } ] },
      { "source": "$BASE_PATH/icons/site.webmanifest", "headers": [ { "key": "Access-Control-Allow-Origin", "value": "*" } ] },
      { "source": "/legacy/**", "headers": [ { "key": "X-Robots-Tag", "value": "noindex" } ] },
      { "source": "/legacy/scope/*/app/**", "headers": [ { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" },
        { "key": "Content-Security-Policy", "value": "frame-ancestors 'self'" } ] }$A_HEADERS
    ]
  }
}
EOF
write_file "$STAGE/hosting/.firebaserc" <<EOF
{ "projects": { "default": "$PROJECT" } }
EOF
note "No X-Frame-Options header is set, so assistants can show the calculator in their chat."
note "Headers: version.json and the web-app manifest may be read from any origin (the version check of saved copies; the pages at the hosting service's own names, and copies of earlier versions, link the site's manifest, #704); /legacy/** is out of search results"
note "(X-Robots-Tag noindex), and the exact files of a legacy copy are cached for a year (they never change) and are framed only by its own"
note "notice page (Content-Security-Policy frame-ancestors 'self', #710)."
if [ "$STAGE_ONLY" -eq 1 ]; then
  say "Staged only (--stage-only): nothing deployed"
  note "Staged site: $PUB"
  note "Preview it with the Hosting emulator (its headers and redirects as deployed): cd $STAGE/hosting && firebase emulators:start --only hosting"
  exit 0
fi

say "Deploying the calculator to Firebase Hosting"
if [ "$DRY" -eq 1 ]; then printf '+ cd %q\n' "$STAGE/hosting"; run firebase deploy --only hosting --project "$PROJECT" --non-interactive;
else (cd "$STAGE/hosting" && run firebase deploy --only hosting --project "$PROJECT" --non-interactive); fi
# #728: the MCP server compares its calculator with the published version.json when it starts (mcp/src/version.mjs; again every six
# hours), and the server deployed above started while Hosting still served the previous file, so it would report "modified" (a
# re-release) or "ahead" (a new version) for hours. A new revision, started now that Hosting serves the new file, checks again. Its one
# extra variable is unused and the next deployment's --set-env-vars drops it; step 9 checks that scope_about then says "current".
if [ "$HOSTING_ONLY" -eq 0 ]; then
  say "Restarting the MCP server now that Hosting serves the new version.json, so that its version check reads it (#728)"
  run gcloud run services update "$SERVICE" --region "$REGION" --project "$PROJECT" --quiet \
    --update-env-vars "SCOPE_SITE_DEPLOYED_AT=$(date -u +%Y-%m-%dT%H:%M:%SZ)"
fi

# ---- 7. the custom domain -----------------------------------------------------------------------------------------------------
case "$DOMAIN" in
  *.web.app|*.firebaseapp.com) say "Using Firebase's own address ($DOMAIN): no DNS step is needed." ;;
  *)
    say "Connect your domain ($DOMAIN) to Firebase Hosting (once, in the console)"
    cat <<EOF
   1. Open https://console.firebase.google.com/project/$PROJECT/hosting/sites and choose the site "$PROJECT".
   2. Click "Add custom domain", enter $DOMAIN (leave "Redirect" off) and continue.
   3. At your domain registrar (the DNS settings of $DOMAIN), add exactly the records the console shows:
        - a TXT record on $DOMAIN (host "@") with the value the console shows (of the form hosting-site=$PROJECT; it proves you own the domain);
        - the A record(s) on $DOMAIN (host "@") pointing to the IP address(es) the console lists;
        - for a subdomain (for example scope.example.com) the console may ask for a CNAME instead.
      Remove any other A or AAAA records on that name, or the certificate cannot be issued.
   4. Back in the console, click "Verify". Firebase then issues the TLS certificate (minutes, at most 24 hours).
EOF
    if [ -n "$WWW" ]; then
      cat <<EOF
   5. The www address as a second custom domain that forwards to $DOMAIN: click "Add custom domain" again, enter $WWW,
      check the box that redirects it to another domain and choose $DOMAIN, then continue. Add at the registrar the record(s)
      the console shows for $WWW (usually a CNAME on host "www", or A records), remove any other A, AAAA or CNAME record on
      "www", and click "Verify". Firebase then answers https://$WWW/<path>?<query> with a 301 (Moved Permanently) to
      https://$DOMAIN/<path>?<query>, on its own certificate for $WWW.
EOF
    fi
    cat <<EOF
   The site root https://$DOMAIN/ forwards to $PUBLIC_BASE_URL (firebase.json "redirects"); /llms.txt stays at the root.
   Until the domain is connected, use https://$PROJECT.web.app$BASE_PATH/ (and https://$PROJECT.web.app$BASE_PATH/mcp); the server's
   PUBLIC_BASE_URL is $PUBLIC_BASE_URL, so the share links it returns open once the domain is connected.
EOF
    ;;
esac

# ---- 8. a budget alert --------------------------------------------------------------------------------------------------------
say "Budget alert (recommended)"
if [ "$HOSTING_ONLY" -eq 1 ]; then
  note "(--hosting-only: skipped)"
elif [ -n "$BUDGET_USD" ]; then
  if [ "$DRY" -eq 1 ]; then BA="billingAccounts/XXXXXX-XXXXXX-XXXXXX"; run gcloud billing projects describe "$PROJECT" --format='value(billingAccountName)';
  else BA="$(gcloud billing projects describe "$PROJECT" --format='value(billingAccountName)')"; fi
  run gcloud services enable billingbudgets.googleapis.com --project "$PROJECT"
  run gcloud billing budgets create --billing-account="${BA#billingAccounts/}" --display-name="SCOPE MCP ($PROJECT)" \
    --budget-amount="${BUDGET_USD}USD" --filter-projects="projects/$PROJECT" \
    --threshold-rule=percent=0.5 --threshold-rule=percent=0.9 --threshold-rule=percent=1.0
  note "E-mails go to the billing account's administrators at 50%, 90% and 100% of \$$BUDGET_USD a month (an alert does not stop the service)."
else
  note "Not created (pass --budget-usd 10 to create one). In the console: Billing > Budgets & alerts > Create budget"
  note "  (https://console.cloud.google.com/billing/budgets), scope it to project $PROJECT, set an amount and the 50/90/100% thresholds."
fi

# ---- 9. checks --------------------------------------------------------------------------------------------------------------
say "Checks (run them again once the domain is connected)"
INIT='{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"curl","version":"1.0"}}}'
for H in ${RUN_URL:+"$RUN_URL"} "https://$DOMAIN"; do
  # <base>/healthz: Cloud Run's front end reserves /healthz itself (and some other paths that end in z) and answers it with Google's 404
  run curl -sS --max-time 60 "$H$BASE_PATH/healthz"
  run curl -sS --max-time 60 -X POST "$H$BASE_PATH/mcp" -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -d "$INIT"
  run curl -sS --max-time 60 -X POST "$H$BASE_PATH/mcp/chatgpt" -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -d "$INIT"
done
run curl -sSI --max-time 30 "$PUBLIC_BASE_URL"
if [ -n "$BASE_PATH" ]; then run curl -sSI --max-time 30 "https://$DOMAIN/"; fi            # 302, Location: $BASE_PATH/
run curl -sS --max-time 30 -o /dev/null -w '%{http_code}\n' "https://$DOMAIN/llms.txt"   # 200
if [ -n "$BASE_PATH" ]; then run curl -sS --max-time 30 -o /dev/null -w '%{http_code} -> %{redirect_url}\n' "https://$DOMAIN/healthz/"; fi   # 301 -> <base>/healthz
if [ -n "$WWW" ]; then run curl -sSI --max-time 30 "https://$WWW$BASE_PATH/?check=1"; fi   # 301, Location: $PUBLIC_BASE_URL?check=1
# every address the page names on its own site, fetched as a browser and as a link-preview crawler (status, type, size), the icons at
# the domain root, and the addresses people type, followed redirect by redirect to the page with its share image
SITE_CHECK=0
if ! run node "$SERVER_DIR/scripts/site_refs.mjs" --live "$PUBLIC_BASE_URL" --root-icons --require-icons --entry "https://$DOMAIN/" --entry "http://$DOMAIN/" \
  ${BASE_PATH:+--entry "https://$DOMAIN$BASE_PATH"} ${WWW:+--entry "https://$WWW/"}; then SITE_CHECK=1; fi
# robots.txt and sitemap.xml as staged, each sitemap address an indexable page that names itself as canonical, /legacy/ noindex (#722)
if ! run node "$SERVER_DIR/scripts/site_index.mjs" --live "https://$DOMAIN" --pub "$PUB"; then SITE_CHECK=1; fi
# the calculator at every name of the hosting site (the domain and Firebase's own <project>.web.app and <project>.firebaseapp.com),
# opened as a visitor's browser opens it: where the page counts the domain as its own, it counts the other two as well, with no
# "Check for a newer version?" dialog and its version file read from the same host (#727)
if ! run node "$HERE/site_hosts.mjs" "$PUBLIC_BASE_URL" "https://$PROJECT.web.app$BASE_PATH/" "https://$PROJECT.firebaseapp.com$BASE_PATH/" \
  $([ "$WITH_LEGACY" -eq 1 ] && echo --legacy); then SITE_CHECK=1; fi
# #725: each served page is the public file plus the consent snippet, nothing else; the two files are served and cached for a year
if [ -n "$ANALYTICS" ]; then
  if ! run node "$SERVER_DIR/scripts/site_analytics.mjs" --check-live "https://$DOMAIN" --public "$CALC_SRC" --staged "$STAGE/hosting/public$BASE_PATH" --base "$BASE_PATH"; then SITE_CHECK=1; fi
fi
# the legacy copies, file by file against their manifests, the notice pages, the cards, the archive page, and in three browsers
if [ "$WITH_LEGACY" -eq 1 ]; then
  if ! run python3 "$HERE/release_versions.py" --root "$REPO_ROOT" verify --site "https://$DOMAIN" --browser; then SITE_CHECK=1; fi
fi
# #728: the restarted server's version check must say "current" (its calculator is the published one). The first answer after a start
# can still be "pending", so it is asked up to 12 times, 10 s apart, at the Cloud Run address.
if [ "$HOSTING_ONLY" -eq 0 ]; then
  ABOUT='{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"scope_about","arguments":{}}}'
  if [ "$DRY" -eq 1 ]; then
    run curl -sS --max-time 60 -X POST "$RUN_URL$BASE_PATH/mcp" -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -d "$ABOUT"
    note "(dry run: the deployment asks up to 12 times, 10 s apart, until versionCheck.status is \"current\")"
  else
    VC=""
    for TRY in 1 2 3 4 5 6 7 8 9 10 11 12; do
      VC="$(curl -sS --max-time 60 -X POST "$RUN_URL$BASE_PATH/mcp" -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -d "$ABOUT" 2>/dev/null \
        | python3 -c 'import json,sys
try: print((((json.load(sys.stdin).get("result") or {}).get("structuredContent") or {}).get("versionCheck") or {}).get("status", ""))
except Exception: print("")' 2>/dev/null)" || VC=""   # set -e: an unreachable server is a failed try, not the end of the script
      [ "$VC" = "current" ] && break
      sleep 10
    done
    if [ "$VC" = "current" ]; then note "The MCP server's version check: current (scope_about, try $TRY)"
    else note "THE MCP SERVER'S VERSION CHECK SAYS \"${VC:-no answer}\" after 12 tries, not \"current\" (#728): scope_about at $RUN_URL$BASE_PATH/mcp"; SITE_CHECK=1; fi
  fi
fi
say "Done. MCP endpoints: https://$DOMAIN$BASE_PATH/mcp and https://$DOMAIN$BASE_PATH/mcp/chatgpt   Calculator: $PUBLIC_BASE_URL"
note "Staged files: $STAGE (delete when no longer needed)"
if [ "$SITE_CHECK" -ne 0 ]; then
  note "A CHECK FAILED (above): a file that a page names is missing or wrong on the live site, a host or a legacy copy failed its check, or"
  note "  the MCP server's version check did not say current (#728). Before the domain is connected, run"
  note "  node $SERVER_DIR/scripts/site_refs.mjs --live $PUBLIC_BASE_URL --root-icons --require-icons  again once it is)"
  exit 1
fi
