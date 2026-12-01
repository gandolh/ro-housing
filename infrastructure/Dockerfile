FROM node:24.22.1-bookworm-slim AS deps
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 make g++ ca-certificates \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app/api
COPY api/package.json api/package-lock.json api/.npmrc ./
RUN npm ci --omit=dev --ignore-scripts \
 && npm rebuild better-sqlite3 \
 && npm cache clean --force

FROM node:24.22.1-bookworm-slim AS build
WORKDIR /app/api
COPY api/package.json api/package-lock.json api/.npmrc ./
RUN npm ci --ignore-scripts
COPY api/tsconfig.json api/tsconfig.build.json ./
COPY api/vendor ./vendor
COPY api/src ./src
RUN npm run build

FROM node:24.22.1-bookworm-slim AS prod
RUN PLAYWRIGHT_BROWSERS_PATH=/ms-playwright npx -y playwright@1.60.0 install --with-deps --only-shell chromium \
 && rm -rf /var/lib/apt/lists/* /root/.npm
LABEL org.opencontainers.image.title="ro-housing" \
      org.opencontainers.image.description="ro-housing API: listings from nine sites and a feed, a shortlist, sign-in"
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
WORKDIR /app/api
COPY --from=deps /app/api/node_modules ./node_modules
RUN node -e "require('playwright').chromium.launch().then((b) => b.close())"
COPY api/package.json ./
COPY api/vendor ./vendor
COPY --from=build /app/api/dist ./dist
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8809 \
    RO_HOUSING_DB=/data/ro-housing.db \
    RO_HOUSING_ISSUES_DIR=/data/issues \
    CHROMIUM_DISABLE_DEV_SHM=1 \
    MALLOC_ARENA_MAX=2
VOLUME /data
EXPOSE 8809
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "dist/server.js"]
