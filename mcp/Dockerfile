# SCOPE MCP server image. The Playwright base image matches the playwright npm package (1.63.0) and ships its browsers in
# /ms-playwright, Node.js 24 and the non-root user pwuser. Build context: a staged folder holding this Dockerfile, package.json,
# package-lock.json, src/, scripts/, static/ (the calculator files with window.SCOPE_API) and skills/ (the Agent Skill the server delivers,
# a copy of integrations/skills/; #688); deploy/deploy-gcloud.sh stages it.
#   docker build -t scope-mcp .   then   docker run -p 8080:8080 -e PUBLIC_BASE_URL=https://example.com/scope/ scope-mcp
FROM mcr.microsoft.com/playwright:v1.63.0-noble

ENV NODE_ENV=production \
    PORT=8080 \
    STATIC_DIR=/app/static \
    CATALOG_DIR=/app/catalog \
    PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 \
    LOG_LEVEL=info

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force

COPY src ./src
COPY scripts ./scripts
COPY skills ./skills
COPY static ./static

# Refuse a build without the page interface, then build the catalog once (glossary, references, manual, release notes) so that
# the server starts without opening a page.
RUN grep -q 'SCOPE_API' static/index.html || { echo 'static/index.html has no window.SCOPE_API: patch the build first (mcp/page/patch_page.py)'; exit 1; } \
 && node scripts/build_catalog.mjs --static /app/static --out /app/catalog \
 && chown -R pwuser:pwuser /app/catalog

USER pwuser
EXPOSE 8080
CMD ["node", "src/http.mjs"]
