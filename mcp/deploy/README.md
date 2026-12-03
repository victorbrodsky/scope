# Deploying the SCOPE MCP server

Two ways: Google Cloud Run behind Firebase Hosting on your own domain (`deploy-gcloud.sh`, recommended: no machine to keep), or a small
virtual machine with Docker and Caddy (`docker-compose.yml` + `Caddyfile`).

What ends up where (domain `example.com`, base path `/scope`; SCOPE's own deployment uses `--domain samplesize.org --base-path /scope`, so
the calculator is at https://samplesize.org/scope/ and its MCP endpoint at https://samplesize.org/scope/mcp):

| Address | What | Served by |
|:---|:---|:---|
| `https://example.com/scope/` | the calculator (with `manual/`, `tour/`, `scope-release-notes.json`, `privacy.html`, `terms.html`, `llms.txt`) | Firebase Hosting (static files) |
| `https://example.com/llms.txt` | the same `llms.txt` at the site root | Firebase Hosting |
| `https://example.com/`, `https://example.com/scope` | forwarded to `https://example.com/scope/` (302 for the root, a `redirects` rule of `firebase.json`; 301 without the slash, added by Hosting itself for a folder with an `index.html`) | Firebase Hosting |
| `https://www.example.com/...` | forwarded with a 301 to `https://example.com/...`, path and query kept | Firebase Hosting (a redirect domain, added in the console) |
| `https://example.com/scope/mcp` | the MCP endpoint for Claude and every other client (under the calculator's base path, so one address names both) | Cloud Run (Hosting rewrite) |
| `https://example.com/scope/mcp/chatgpt` | the same server, with the view metadata ChatGPT expects | Cloud Run (Hosting rewrite of `/scope/mcp/**`) |
| `https://example.com/healthz`, `/.well-known/openai-apps-challenge` | health; the ChatGPT domain challenge (env `OPENAI_APPS_CHALLENGE`) | Cloud Run |

The calculator files are taken from the repository root at deploy time (`scripts/prepare_static.mjs`); `privacy.html` and `terms.html` come
from `integrations/listing/privacy-policy.html` and `integrations/listing/terms-of-use.html`, and `llms.txt` from the repository root (a
missing one is reported and not served). The calculator of 93.36 and later carries `window.SCOPE_API`; for an older
build, `prepare_static.mjs` patches the staged copy when it is given a page patcher (`--patcher`). No `X-Frame-Options` header and no `frame-ancestors` policy is set anywhere, so assistants can show the
calculator in their chat. The catalog (glossary, references, manual, release notes) is built inside the image by the Dockerfile
(`node scripts/build_catalog.mjs`), not by the staging step.

## Cloud Run + Firebase Hosting (`deploy-gcloud.sh`)

Needs the Google Cloud CLI (`brew install --cask google-cloud-sdk`), the Firebase CLI (`npm install -g firebase-tools`) and Node.js 20 or
later. Sign-in is through the browser (`gcloud auth login`, `firebase login`); no key file is stored. Run it from the repository root:

```bash
bash mcp/deploy/deploy-gcloud.sh --dry-run --project my-scope --domain example.com     # prints every command, runs none
bash mcp/deploy/deploy-gcloud.sh --project my-scope --domain example.com --budget-usd 10
```

Run it on the released commit (for example `git checkout v93.360`): it prints the commit and its release tags, and it stops when a file
it would serve (the calculator, the manual, the tour, the release notes, `llms.txt`, the listing pages, the server) differs from the
commit, so the hosted copy is always the committed build (`--allow-dirty` overrides this).

It asks for what you do not pass: project id (it offers to create one), billing (it says how to link a billing account when there is
none), region (`us-central1`), domain, base path (`/scope`), service name (`scope-mcp`). It enables the Cloud Run, Artifact Registry,
Cloud Build and Firebase Hosting APIs, grants the Compute Engine default service account the Cloud Run Builder role (a project created since 2024 builds with that account, which may lack the build permissions), stages the image and the hosting files, runs `gcloud run deploy --source` (Cloud Build builds the
Dockerfile), adds Firebase to the project, writes `firebase.json` (rewrites `/scope/mcp`, `/scope/mcp/**`, `/healthz`, `/scope/healthz` and the challenge to the
service; redirects the site root to `/scope/`; no rule for `/scope` itself, because Hosting matches a source without regard to its trailing slash, so such a rule would also catch `/scope/` and loop), runs `firebase deploy --only hosting`, prints the console steps and DNS
records for the custom domain (and, for a domain without a subdomain, for `www.<domain>` as a redirect domain; `--no-www` leaves it out),
and checks the result with curl (`/healthz` and an MCP `initialize` on both endpoints, the root and `www` forwarding, `/llms.txt`).

| Option | Default | Meaning |
|:---|:---|:---|
| `--billing instance\|request` | `instance` | Cloud Run billing mode: `instance` = `--no-cpu-throttling` (CPU for the whole life of an instance), `request` = `--cpu-throttling` |
| `--max-instances N` | `1` | with 1, every retry reaches the instance that holds its background job; with more, that reuse is best effort |
| `--min-instances N` | `0` | 0 scales to zero (a first call after a pause also waits for the container to start; not measured here); 1 removes cold starts but bills around the clock |
| `--memory 2Gi` | `2Gi` | one page uses about 0.9 GB and two about 1.5 GB (resident memory of the server and Chromium); use `4Gi` if the logs show "Memory limit exceeded" |
| `--budget-usd N` | none | creates a monthly budget alert (50, 90 and 100 %) for the project |

Fixed settings: 2 vCPU, `--concurrency 4` (the server's own pool of two pages queues the rest within the call budget), `--timeout 120`,
`--cpu-boost`, second-generation execution environment, `POOL_SIZE=2`, `BACKGROUND_MAX_JOBS=1`, `CALL_TIMEOUT_MS=50000`. The service is
public (`--allow-unauthenticated`), as the MCP endpoint needs no sign-in; an organization policy that forbids `allUsers` must allow it.

### The 60-second limit, and why a slow interval still finishes

Firebase Hosting gives a request it forwards to Cloud Run 60 seconds and then answers 504
([Firebase docs](https://firebase.google.com/docs/hosting/cloud-run)). So each tool call has a budget of 50 s (`CALL_TIMEOUT_MS`). When the
Total's Monte-Carlo planning interval is not final by then, the call returns everything that is final, says that the interval is still
being computed, and keeps that page running (at most `BACKGROUND_CAP_MS` = 180 s from the call's start). The same tool called again with
exactly the same arguments attaches to the running page, or, within 10 minutes after it finished, gets the finished result from a small
in-memory cache. A retry made while the first call is still running also attaches to it instead of opening a second page. Nothing is
persisted and no argument is logged.

This needs CPU between calls and the same instance for the retry:

- **Instance-based billing** (the default). With request-based billing Cloud Run gives CPU only while a request is processed, so the
  background page stalls between calls and advances only during the next call. Instance-based billing allocates CPU for the whole life
  of the instance and bills that whole life ([billing settings](https://cloud.google.com/run/docs/configuring/billing-settings)); an
  instance never stays idle more than 15 minutes after its last request, longer than the 180-second cap.
- **One instance** (`--max-instances 1`). Cloud Run may route a retry to any instance; with several, a retry that lands on another
  instance starts the calculation again.

The direct Cloud Run address (`https://<service>-<hash>-<region>.a.run.app/scope/mcp`) has no 60-second limit (the service timeout is 120 s);
point a client there only if you also set `CLAUDE_MCP_URL` to that exact address (Claude derives the view's sandbox domain from it).

### Costs

Cloud Run ([pricing](https://cloud.google.com/run/pricing), Tier 1 regions such as us-central1; the free tier is per billing account and
month):

| Billing | Free each month | Beyond the free tier | For this service (2 vCPU, 2 GiB) |
|:---|:---|:---|:---|
| instance-based (default) | 240,000 vCPU-seconds, 450,000 GiB-seconds | $0.000018 per vCPU-second, $0.000002 per GiB-second | about 33 free hours of instance lifetime (240,000 / 2 vCPU = 120,000 s; memory allows 62.5 h), then about **$0.144 per hour** (2 x 0.000018 + 2 x 0.000002 = $0.00004 per second) |
| request-based | 180,000 vCPU-seconds, 360,000 GiB-seconds, 2 million requests | $0.000024 per vCPU-second, $0.0000025 per GiB-second (active time) | about 25 free hours of request time (about 18,000 calls of 5 s), then about $0.19 per hour of request time |

With `--min-instances 0` an instance lives while it serves calls and at most 15 minutes after the last one, so an afternoon of use
costs a few instance-hours, usually inside the free tier. With `--min-instances 1` an instance lives all month: about 730 hours,
roughly $100 a month beyond the free 33 hours. Other items:

- **Artifact Registry** stores the image: 0.5 GiB-month free, then about $0.10 per GiB-month ($0.000136986 per GiB-hour). The image is
  about 1 GB (the Playwright base image alone is 0.96 GB compressed); layers shared between versions are stored once. Delete old images
  or set a cleanup policy in the console (Artifact Registry > the `cloud-run-source-deploy` repository).
- **Cloud Build** builds the image at each deploy (a few minutes); see its free allowance on <https://cloud.google.com/build/pricing>.
- **Firebase Hosting** ([pricing](https://firebase.google.com/pricing)): 10 GB stored and 360 MB transferred a day free, then $0.026 per GB
  stored and $0.15 per GB transferred. The staged site is about 40 MB (mostly the tour's audio); the calculator page is 5.2 MB, 1.4 MB
  compressed, so about 250 first visits a day fit the free transfer. A billing account is required for the Cloud Run rewrite (Firebase
  moves the project to its Blaze plan when one is linked).

**Set a budget alert.** `--budget-usd 10` creates one (`gcloud billing budgets create --billing-account=<ACCOUNT> --display-name="SCOPE MCP"
--budget-amount=10USD --filter-projects=projects/<PROJECT> --threshold-rule=percent=0.5 --threshold-rule=percent=0.9
--threshold-rule=percent=1.0`); or in the console: Billing > Budgets & alerts > Create budget. An alert e-mails the billing
administrators; it does not stop the service. `--max-instances 1` caps the spend rate at one instance (about $0.144 an hour).

### The custom domain

The script prints the steps: Firebase console > Hosting > Add custom domain, then at the registrar a TXT record (ownership) and the A
record(s) the console lists (a subdomain may get a CNAME instead), then Verify; the certificate follows within minutes to 24 hours. For a
domain without a subdomain (such as `samplesize.org`) it adds a second step: Add custom domain again with `www.<domain>`, with the box
that redirects it to another domain checked and `<domain>` chosen, and the record(s) the console shows for `www`; Firebase then answers
`https://www.<domain>/<path>?<query>` with a 301 to `https://<domain>/<path>?<query>`. The site root forwards to the calculator
(`firebase.json` `redirects`), while `/llms.txt` stays at the root. Until then the site answers at `https://<project>.web.app/`. `PUBLIC_BASE_URL` must be the address people will use (the share links and the
view's allowed frame origin derive from it); deploy with `--domain <project>.web.app` first if you want to test before the domain is
connected, then deploy again with the domain.

### Updating and removing

Run the script again to deploy a new calculator build or server version. To remove: `gcloud run services delete scope-mcp --region
us-central1`, `firebase hosting:disable --project <project>`, and delete the images in Artifact Registry.

## A virtual machine with Docker and Caddy

`docker-compose.yml` runs the server (built from the Dockerfile) and Caddy (automatic TLS). From the server folder (`mcp/`):

```bash
node scripts/prepare_static.mjs --repo .. --out static          # the calculator files, patched when needed
cd deploy && SCOPE_DOMAIN=example.com docker compose up -d --build
```

Point the domain's A (and AAAA) record at the machine and open ports 80 and 443. Caddy serves the calculator under `/scope/` and
`/llms.txt`, and forwards `/scope/mcp`, `/scope/mcp/*`, `/healthz`, `/scope/healthz` and the challenge to the server. There is no 60-second proxy limit here, so
`CALL_TIMEOUT_MS` may be raised; a machine with 2 vCPU and 4 GB of memory is comfortable. Costs are those of the machine.
