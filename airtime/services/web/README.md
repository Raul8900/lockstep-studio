# Airtime web

The owner's dashboard: Overview, Trends & Opportunities, Productions (Brief, Live engine log,
Script, Components, Revisions, Publish, Upload log), Channel and video detail, Playbook &
calibration, Settings & connections. Vite + React + TypeScript + Tailwind + TanStack Query +
Recharts. It talks only to control's `/api` (contract I in `airtime/contracts/control-api.schema.json`).

```sh
pnpm i
pnpm dev                 # proxies /api to $CONTROL_URL (default http://127.0.0.1:8000)
pnpm dev:mock            # VITE_MOCK=1: MSW serves fixture data (src/mocks), no control needed
pnpm test                # vitest: helpers, and pages against the MSW mock
pnpm build               # production bundle in dist/ (no mocks)
pnpm e2e                 # mock build + Playwright: every page and tab at 1440×900 and 390×844,
                         # fails on console errors or horizontal scroll; screenshots in e2e/screenshots/
```

## Image

`docker build -t airtime/web:local .` builds with pnpm and serves `dist/` with nginx as a non-root
user (uid 101). At start `nginx/default.conf.template` is rendered with:

- `WEB_PORT` (default `8080`): nginx listens on `127.0.0.1:$WEB_PORT` (compose uses the host network);
- `CONTROL_URL` (default `http://127.0.0.1:8000`, no trailing slash): where `/api/` is proxied, with
  buffering off and a one-hour read timeout so the SSE streams and Range requests pass through.

`GET /healthz` answers `ok` from nginx itself.

## Endpoints used beyond contract I

- `POST /api/learning/run` — the learning step's manual button.
- `POST /api/youtube/calibrate` — the calibration dry run (addendum G), returns `{steps:[{name, selector, ok, screenshot}]}`.
- `POST /api/claude/accounts/{id}/refresh` — re-checks one Claude account (addendum B, via brain).
- `POST /api/productions/{id}/mark-uploaded {video_url}` — addendum F.
