# syntax=docker/dockerfile:1

# ---- deps: install node modules once, reused by dev and build ----
FROM node:26-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---- dev: used by docker compose (source is bind-mounted over /app) ----
FROM deps AS dev
ENV ASTRO_TELEMETRY_DISABLED=1 \
    DOCKER_DEV=1
EXPOSE 4321
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "4321"]

# ---- build: static site + pre-compressed .br/.gz copies ----
FROM deps AS build
ENV ASTRO_TELEMETRY_DISABLED=1
# Analytics settings come from the committed .env. A build arg overrides them,
# e.g. `--build-arg PUBLIC_POSTHOG_KEY=` builds the site without analytics.
ARG PUBLIC_POSTHOG_KEY
ARG PUBLIC_POSTHOG_HOST
COPY . .
RUN npm run build && npm run precompress

# ---- prod: small static server (Caddy), non-root ----
FROM caddy:2-alpine AS prod
COPY docker/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
RUN addgroup -S web && adduser -S -G web -H -D web \
    && mkdir -p /data /config \
    && chown -R web:web /data /config
USER web
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
