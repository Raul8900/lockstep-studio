# Airtime web: the dashboard built with pnpm, served by nginx (non-root) with /api proxied to control.
FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

# nginx-unprivileged runs as uid 101 and renders /etc/nginx/templates/*.template with envsubst at start.
FROM nginxinc/nginx-unprivileged:1.27-alpine
ENV WEB_PORT=8080 \
    CONTROL_URL=http://127.0.0.1:8000
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
USER 101
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -q -O /dev/null "http://127.0.0.1:${WEB_PORT}/healthz" || exit 1
