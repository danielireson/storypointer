# Verification

## Local development

Follow the [README](../README.md#development) from the workspace root. Vite listens on `127.0.0.1:5187` and proxies `/api` and `/socket.io/` to Fastify on `127.0.0.1:3187`. To change both ports, run `WEB_PORT=5190 PORT=3100 pnpm dev`.

- Check `/api/health` on the web origin for `{"ok":true}`. If the app loads but cannot connect, check WebSocket upgrades through the proxy.
- For a local round, share only the host window. Use the link in another tab for the host’s private hand and separate browser profiles for independent participants. Tabs with the same controller credentials share a seat.
- A loopback link opens on the device that follows it. For a phone or public deployment, see [verification environments](DEPLOYMENT.md#verification-environments).

## Project checks

Use the pinned Node.js and pnpm versions. Install dependencies first. Playwright uses installed Google Chrome on macOS when available. Otherwise install Chromium with `pnpm exec playwright install chromium` or set `PLAYWRIGHT_CHANNEL` to an installed Chromium channel.

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
E2E_DEV=1 pnpm test:e2e
```

Formatting covers source and configuration files. Use `pnpm format` to apply changes. Lint includes workspace boundary checks. Vitest covers game rules, message validation, live sockets, lifecycle, UI helpers and scene motion.

Build before either browser suite. Some cases start an isolated server with a controlled clock and load built assets even when testing Vite. Playwright starts the production build on port 32180 or Vite and Fastify on 5188 and 32181. Set `E2E_URL` to use an existing disposable local instance.

### Focused browser checks

Run `pnpm test:e2e --list` to list cases. Pass file names after `pnpm test:e2e` to select a group.

| Area | Example files in [e2e](../e2e/) |
| --- | --- |
| Entry, invites and private voting | `shell.spec.ts`, `round.spec.ts`, `protected.spec.ts`, `settings.spec.ts` |
| Queue, agreement, summary and comparisons | `issues.spec.ts`, `history.spec.ts`, `comparison.spec.ts` |
| Timer and audio | `facilitation.spec.ts`, `audio.spec.ts` |
| Reconnection, expiry and shutdown | `recovery.spec.ts`, `expiry.spec.ts`, `restart.spec.ts`, `process.spec.ts` |
| Table layout, motion and fallback | `table.spec.ts`, `positions.spec.ts`, `choreography.spec.ts`, `interruptions.spec.ts`, `graphics.spec.ts` |
| Mobile, long labels and accessibility | `mobile.spec.ts`, `dense.spec.ts`, `limits.spec.ts`, `accessibility.spec.ts` |

For additional engine coverage on a supported system, run the following after building.

```sh
pnpm exec playwright install firefox webkit
E2E_BROWSER=firefox pnpm test:e2e round.spec settings.spec facilitation.spec
E2E_BROWSER=webkit pnpm test:e2e round.spec settings.spec facilitation.spec
```

Use Chromium for the full suite, including clipboard permissions and WebGL checks. Use [visual acceptance](DESIGN.md#visual-acceptance) for manual review and the [smoke test](DEPLOYMENT.md#smoke-test) for releases. Verify private picks in actual socket messages before reveal, including on reconnect.

## Load and rendering

Run these separately from the workspace root. Both scripts start disposable loopback servers with synthetic sessions.

```sh
node --conditions=development --expose-gc scripts/load.ts
node --conditions=development scripts/measure.ts
```

The [load script](../scripts/load.ts) exercises three rooms, up to 50 participants per room, issue queues, reveals and expiry. Memory includes clients and server together. Byte counts measure JSON views received by clients.

The [browser benchmark](../scripts/measure.ts) needs the built client and Chromium. It measures controller joins and vote acknowledgements, then samples browser frames during deals, resizing and reveals at 5, 12 and 50 seats. At 50 seats the host uses compact HTML. Record the browser, renderer, viewport, motion setting and whether screen sharing was active.

- The default uses headless SwiftShader. Set `MEASURE_NATIVE=1` to let Chrome choose the renderer and check the reported device.
- Use `MEASURE_HEADED=1` for a visible window. Start sharing before pressing Enter at the prompt.
- Set `MEASURE_GL=1` for draw counts or `MEASURE_MUTED=1` to disable host cues during measurement.
- For controlled animation captures, run `CAPTURE=1 pnpm test:e2e choreography.spec --output=/tmp/storypointer-shots`.

## Scope of recorded results

The v1 documentation review used a clean archive of `91c3cfa` with Node.js 26.15.1 and pnpm 12.30.1. Frozen installation, development health and routes, formatting, lint, type checks, 74 Vitest tests and the production build passed. Six selected Chrome checks passed on the first run. The quick vote walkthrough expected a name from the old homepage preview and passed after the test update in `057f8df`. This review covered seven of the 59 Playwright cases.

The last recorded Dokku release was `5aa6469` on 30 December 2026, after `2d2a846`. Both passed public browser smoke checks at the time. Verify the [serving revision](DEPLOYMENT.md#release-identity-and-active-rooms) before using either as a rollback reference.

Earlier rehearsals provide context for the [quality targets](PRODUCT.md#quality-targets). They predate the current UI and do not establish a v1 release pass.

- At `39485e6`, a headless Radeon Pro 560 run reached about 60 browser callbacks per second at five and twelve seats. Earlier runs under load recorded 52–54 during reveal. Software rendering was substantially slower. Browser callbacks measure scheduling. The frame rate received on a call can differ.
- At `fe2ba54`, Firefox passed 22 selected checks and WebKit passed 20. WebKit missed a transient late-join notice and failed to select a prefilled code on click. A later late-join rerun passed.
- The timer notice occasionally exceeded the five-second test window under load at `46b0cb7`. Isolated repeats passed. Automated mobile and accessibility checks use emulation. Physical phones, assistive technology and live screen sharing require separate evidence.
