# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

FROM base AS web
COPY --chmod=644 package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
# Files can arrive readable only by their owner; the app runs as another user.
COPY --chmod=u=rwX,go=rX . .
RUN NEXT_DIST_DIR=.next-prod npx next build && chown -R 10001:10001 .next-prod
ENV NODE_ENV=production NEXT_DIST_DIR=.next-prod
USER 10001:10001
CMD ["node", "node_modules/next/dist/bin/next", "start", "-p", "3110", "-H", "127.0.0.1"]

FROM base AS gateway
COPY --chmod=644 gateway/package.json gateway/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY --chmod=u=rwX,go=rX gateway/src ./src
ENV NODE_ENV=production
USER 10001:10001
CMD ["node", "--env-file=.env", "src/server.js"]
