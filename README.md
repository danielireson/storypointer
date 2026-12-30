# Storypointer

Play planning poker together over a video call. Share a 3D table, vote privately from a phone or browser tab and reveal everyone's estimates together.

## Local setup

The [v1 architecture](AGENTS.md#stack-and-boundaries) uses one pnpm workspace and one Fastify process serving a React client and live Socket.IO sessions. The host loads the 3D table. Private controllers stay entirely 2D.

Use Node 26.15.1 (see `.nvmrc`) and pnpm 12.30.1. Run from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://127.0.0.1:5187/ for development. Vite proxies the API and live connections to Fastify on port 3000. Override these ports with `WEB_PORT` and `PORT`. For production run `pnpm build` then `pnpm start` and open http://127.0.0.1:3000/.

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
E2E_DEV=1 pnpm test:e2e
```

Use `pnpm format` to apply formatting. Playwright uses installed Google Chrome on macOS when available. Otherwise install Chromium with `pnpm exec playwright install chromium` on a supported system or set `PLAYWRIGHT_CHANNEL`. Set `E2E_URL` to test an already running local build.

Use the [freehand smoke test](docs/DEPLOYMENT.md#freehand-smoke-test) for the first playable build. The [full release checks](docs/DEPLOYMENT.md#smoke-test) also cover issues, agreed estimates and summary export.

## Guides

- [Product](docs/PRODUCT.md) covers the user journey, voting rules and v1 scope.
- [Design](docs/DESIGN.md) covers the table, hand, references and visual checks.
- [Working conventions](AGENTS.md) define engineering boundaries and autonomous sessions.
- [Roadmap](docs/TASKS.md) tracks priorities and verification.
- [Deployment](docs/DEPLOYMENT.md) describes local preflight, Dokku releases and recovery.

## Room limits

A display name accepts 1–40 trimmed characters. Commands accept up to 64 KiB per WebSocket message. Each source address can create 30 rooms and make 600 entry requests (lookup, join or resume) per minute. These process-local limits use the immediate peer address. Recheck shared proxy behaviour before public release. Each identity retains the latest 256 command receipts for retry handling.
