# Storypointer

Play planning poker together over a video call. Share a 3D table, vote privately from a phone or browser tab and reveal everyone's estimates together.

## Local setup

The [v1 architecture](AGENTS.md#stack-and-boundaries) uses one pnpm workspace and one Fastify process serving a React client and live Socket.IO sessions. The host loads the 3D table. Private controllers stay entirely 2D.

Use Node 26.15.1 (see `.nvmrc`) and pnpm 12.30.1. Run from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://127.0.0.1:5187/ for development. Vite proxies the API and live connections to Fastify on port 3187. Override these ports with `WEB_PORT` and `PORT`. For production run `pnpm build` then `pnpm start` and open http://127.0.0.1:3000/.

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

Build before either browser suite. Some tests start a separate loopback server with a controlled clock and load the built client even when testing Vite. The production suite uses port 32180. The development suite uses 5188 and 32181.

### Troubleshooting

- If a port is occupied, choose unused ports for both services, for example `PORT=3100 WEB_PORT=5190 pnpm dev`. Check `/api/health` on the web origin once both processes are ready. Expect `{"ok":true}` and the `X-Storypointer-Revision` header. Check that **Create session** becomes active without changing the defaults.
- If the page loads but a room stays disconnected, check that the proxy allows WebSocket upgrades at `/socket.io/`. The application uses WebSocket transport exclusively.
- Use a current browser. WebGL 2 enables the 3D host. If it is unavailable, the HTML table keeps the same room and controls. A blocked clipboard shows a selectable copy fallback. Allow local storage to recover the same identity on refresh.
- A loopback join link points back to the device opening it. For a phone test, open the host using a reachable address on a trusted LAN and follow the [local test instructions](docs/DEPLOYMENT.md#smoke-test).

## Play locally

Open http://127.0.0.1:5187/ and choose **Create session**. Share only the host window. The host stays at `/host`. Use **Copy join link** to share `/join?session=…` with the team. For manual entry, open http://127.0.0.1:5187/join and enter the six-character code from the link. Use separate browser profiles for different participants. A second tab in the host profile can be the host’s private controller.

Sessions start with **Quick vote 1**. Use **Re-vote** to estimate the same item again. Choose **New quick vote** after a reveal or in **Queue** to estimate a separate item without adding an issue. Each revealed quick vote gets its own summary entry.

Tap a selected card again to withdraw before countdown. After reveal, **Ask the team** lets eligible groups [clarify a disagreement](docs/PRODUCT.md#reveal-the-reasons). Open **View summary** and choose **Close session** to end the session for everyone. Restarting Fastify clears all rooms.

Use the [quick vote smoke test](docs/DEPLOYMENT.md#quick-vote-smoke-test) for a two-participant walkthrough. The [full release checks](docs/DEPLOYMENT.md#smoke-test) also cover issues, agreed estimates and summary export.

## Guides

- [Product](docs/PRODUCT.md) covers the user journey, voting rules and v1 scope.
- [Design](docs/DESIGN.md) covers the table, hand, references and visual checks.
- [Working conventions](AGENTS.md) define engineering boundaries and autonomous sessions.
- [Roadmap](docs/TASKS.md) tracks priorities and verification.
- [Local verification](docs/VERIFICATION.md) reports test environments, timing results and device checks still needed.
- [Deployment](docs/DEPLOYMENT.md) describes local preflight, Dokku releases and recovery.

## Room limits

A display name accepts 1–40 trimmed characters. Commands accept up to 64 KiB per WebSocket message. Each source address can create 30 rooms and make 600 entry requests (join, recovery or resume) per minute. These process-local limits use the immediate peer address. Recheck shared proxy behaviour when routing changes. Each identity retains the latest 256 command receipts for retry handling. If a connection drops during creation or joining, the same tab can recover the first reply using a temporary server-issued secret held in memory. The server forgets it on acknowledgement, normal resume, removal or room closure.

Hosts can choose a preset or enter up to 64 comma-separated ordinary cards of up to 32 characters each. The optional ? card is appended for unsure votes. Session names accept 80 characters and session passwords 128. Room access and all settings expire with the running server.

## Issues and results

Open **Queue** to add an issue, paste one title or web link per line, or preview CSV with a required `title` column and optional `url` and `description`. Keep titles within 240 characters, links within 2,048 and descriptions within 2,000. Imports accept up to 100 rows, with a 60,000-byte limit on both the source and the encoded batch. Review the preview before adding. Links are never fetched automatically.

Select an issue to start a round. **Re-vote** keeps its history, and **Accept estimate** records the agreed card. Open **View summary** and use **Copy summary** before closing. A re-vote only replaces the previous estimate once you accept the new one.

### Discussion and sound

The host can set the discussion timer to 1–3,600 whole seconds. It starts with a two-minute preset. Expiry shows a three-second notice and leaves voting open. The server tracks the deadline across refreshes and host disconnections.

Host cues use original noise bursts and a short decaying tone generated locally with Web Audio in `Cues.tsx`. They use no recordings or third-party audio assets. Interact with the host page to enable sound. The timer chimes once at expiry. Open the host timer settings to toggle **Table sounds** for all cues. The preference persists in the same tab where session storage is available. Controllers are silent.

### Local load checks

Run `node --conditions=development --expose-gc scripts/load.ts` from the workspace root. It creates a disposable loopback server, three rooms with up to 50 participants each and synthetic issue queues. It advances the room clock for repeatable reveals and expiry. Reported memory includes clients and server in the same process. The byte count measures JSON views received by all tabs.

With more than 12 participants the server sends the acting member a fresh snapshot before acknowledging the command. It combines simultaneous changes for other viewers within one event-loop turn. The rules still process each command in receipt order. Deadlines and reveal transitions flush immediately.

### Additional browser coverage

On a Playwright-supported system, install the matching engines with `pnpm exec playwright install firefox webkit`. After building, run `E2E_BROWSER=firefox pnpm test:e2e shell round settings facilitation` and repeat with `E2E_BROWSER=webkit`. These checks include quick vote reveals, join links, clipboard fallback and recovery. Use the default Chromium suite for clipboard permissions, WebGL context loss and the complete acceptance run.
