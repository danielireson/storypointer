# Verification

## Browser performance

Run `pnpm build` and `node --conditions=development scripts/measure.ts`. The script creates a loopback server and disposable rooms, constructs a join link from the session code, opens fresh touch-enabled browser contexts and measures browser frame callbacks during simultaneous deals, viewport changes and reveals. It never contacts an existing room. The historical frame measurements below include reactions, which have since been removed from the app and the benchmark. Run `node --conditions=development --expose-gc scripts/load.ts` separately to exercise server load and cleanup.

Local machine was a MacBookPro14,3 with an Intel Core i7-7920HQ on macOS 13.7.8. Chrome 159.0.8154.113 ran headless with SwiftShader software WebGL and no call or screen sharing. Controllers were emulated at 390 × 844. The host started at 1366 × 768 and resized to 1280 × 720 and back. These results describe the automated environment. Real phones, hardware GPU performance, network latency over a LAN, screen sharing and team feedback remain unverified.

### Cold controller entry

| Run | Join link to usable hand | Click to pending text | Click to accepted state |
| --- | ---: | ---: | ---: |
| 1 | 2,837 ms | 2.6 ms | 55.7 ms |
| 2 | 2,387 ms | 2.4 ms | 16.2 ms |
| 3 | 2,000 ms | 2.5 ms | 15.1 ms |

All three runs loaded 11 resource entries totalling 505,271 transfer bytes each, excluding the initial document. No scene chunk was requested. The test fills the name automatically, so it only measures part of the 15-second join target. The controller uses React updates for accepted views and an interval for active deadlines. It has no animation frame loop.

### Host rendering

The first run used standard materials and a 1,024-pixel shadow map. The revised scene uses Lambert lighting, fewer geometry subdivisions, a 512-pixel shadow map and a static shadow for crowded or reduced scenes. An initial slow frame check can lower canvas density to 0.7 while keeping text at native resolution. Unrelated timer and queue changes skip rendering the scene. The following numbers show before and after mean browser frame callbacks per second, including stalls. They are single-run measurements. Frame intervals include browser automation and UI layout.

| Seats | Motion | Deal and reactions | Resize | Reveal |
| ---: | --- | ---: | ---: | ---: |
| 5 | Normal | 1 → 4 | 12 → 31 | 29 → 33 |
| 5 | Reduced | 1 → 45 | 0 → 30 | 48 → 49 |
| 12 | Normal | 3 → 3 | 17 → 27 | 24 → 42 |
| 12 | Reduced | 27 → 3 | 37 → 0 | 45 → 47 |
| 50 | Compact HTML | 1 → 3 | 17 → 32 | 61 → 61 |

**The software-rendered run missed the performance targets.** Reveal frame intervals at the 95th percentile were 17–18 ms after tuning, but dealing and resizing sometimes blocked rendering. The 12-seat reduced-motion resize window had no callbacks for 1,397 ms. The bursts accepted four concurrent effects with up to 50 senders, and all votes reached the host. Performance beyond 50 is unverified. Repeat on the target hardware while sharing a window before making claims about 60 FPS or 30 FPS with reduced effects. Prioritise investigation of the 12-seat stalls.

### Repeat with shared card resources

Repeated on the same laptop and Chrome version using the same software renderer. The three fresh controllers became usable in 1,653–1,694 ms and displayed local pending feedback in 2.1–2.5 ms. Acknowledgements took 13–16 ms. All three requested 506,453 bytes in 11 resource entries and skipped the 3D chunk.

| Seats | Motion | Deal and reactions FPS | Resize FPS | Reveal FPS | Longest gap across phases |
| ---: | --- | ---: | ---: | ---: | ---: |
| 5 | Normal | 43 | 45 | 47 | 240 ms |
| 5 | Reduced | 57 | 48 | 48 | 409 ms |
| 12 | Normal | 32 | 45 | 42 | 275 ms |
| 12 | Reduced | 44 | 44 | 53 | 283 ms |
| 50 | Compact HTML | 31 | 59 | 60 | 262 ms |

Normal motion remained below 60 FPS. Reduced motion exceeded 30 FPS on average in this run, but individual stalls remained visible. The earlier long resize stall did not recur. These are separate samples under varying machine load, so the size of the improvement attributable to geometry reuse alone is unknown.

For an attended check, run `MEASURE_HEADED=1 node --conditions=development scripts/measure.ts`. This leaves Chromium’s renderer selection at its default. The script pauses after the controller checks. With an authorised group, share only the synthetic host window, then press Enter in the terminal. Record the renderer, hardware, display scale and call conditions alongside the numbers. This mode still uses simulated controllers.

### Validation still needed

Use the [visual acceptance checks](DESIGN.md#visual-acceptance) with physical phones and a keyboard and screen reader. Run the [release smoke test](DEPLOYMENT.md#smoke-test) on a trusted LAN by opening the link on a phone. Record screen-sharing readability, participant feedback and idle warning behaviour during an authorised group session. Keep synthetic data out of production.

## Product checks by priority

Use `pnpm test` for game, transport and lifecycle rules. Run `pnpm build` before Playwright. The names below refer to files in `e2e/` unless a different directory is given. For example, run `pnpm test:e2e round.spec settings.spec` to check a quick vote, password recovery and role changes.

| Priorities | Behaviour | Evidence |
| --- | --- | --- |
| P1–P3 | Direct routes, health, sockets, per-room membership, private picks, deadline precedence, agreement and ranked results | `shell.spec.ts`, `apps/server/test/rooms.test.ts`, `packages/game/test/game.test.ts` |
| P4–P6 | Link and manual entry, duplicate names, retries, simultaneous tabs, countdown swaps, offline host, removal, restart and expiry | `round.spec.ts`, `latency.spec.ts`, `recovery.spec.ts`, `restart.spec.ts`, `expiry.spec.ts`, `process.spec.ts` |
| P7–P8 | Projected labels, drawer and viewport changes, frozen seats, WebGL denial, failed import, context loss, HTML roster and commands | `table.spec.ts`, `positions.spec.ts`, `expiry.spec.ts`, `limits.spec.ts` |
| P9–P10 | Deck settings, utility cards, protected entry, half points, spectators, auto-reveal, deferred roles and selective permissions | `settings.spec.ts`, `positions.spec.ts`, `protected.spec.ts`, `apps/server/test/settings.test.ts` and `rooms.test.ts` |
| P11–P13 | Queue, literal user content, web links, CSV, navigation, confirmed estimates, consensus, unresolved items, summary, export and history recovery | `issues.spec.ts`, `limits.spec.ts`, `round.spec.ts`, `history.spec.ts`, `apps/server/test/history.test.ts` |
| P14–P15 | Discussion expiry, mute, agreement cues and cleanup | `audio.spec.ts`, `facilitation.spec.ts`, `table.spec.ts`, `apps/server/test/rooms.test.ts` |
| P16–P17 | Keyboard paths, accessibility checks, large groups, privacy, active counts, process replacement and cleanup | `accessibility.spec.ts`, `limits.spec.ts`, `process.spec.ts`, `apps/server/test/operator.test.ts`, `scripts/load.ts` and `scripts/measure.ts` |

### Visual review

To repeat the synthetic captures, create a local `tmp` directory and run `CAPTURE=1 pnpm test:e2e round.spec table.spec dense.spec issues.spec`. Use disposable rooms only. Captures include synthetic names, room codes and picks. Keep the images out of Git.

Compared the desktop entry, mobile join, private hand, host voting and reveal, and wrap-up against the [design references](DESIGN.md#high-fidelity-references). The entry now keeps Create table visible beside setup, with one line per sample name and matching progress. The private hand keeps the accepted card raised during a pending change. In one captured round the host saw two backs while the private hand showed 3. After reveal both displayed 3 and 8, average 5.5, agreement 50% and labelled extremes. The desktop and mobile layouts use bundled fonts. The summary shows actual attempt counts, expandable distributions and unresolved items.

The models use simple rounded figures and a broad sage playing surface. Crowded tables use smaller labels and lighter shadows. Long names retain the end of the label and remain available in the drawer. Large groups and long revealed labels switch to a scrollable HTML roster. The result and summary layout varies with the number of submissions and items. Check these differences with a team over a call before signing off screen-share readability.

### Privacy review

Real loopback sockets exercise private pick projection, reconnect snapshots, host and spectator denial, stale credentials, retry identifiers and invalid payloads. Browser checks cover the copied join URL, role-separated local storage, unavailable storage, clipboard fallback, summary content, password exclusion and stale URL state. Process tests check for unexpected application output. The counts command uses local IPC, and the health endpoint gives no membership information. These checks cover the application. Production proxy logging and public routing still require operator verification.

### Slow rendering and recovery

On a later run macOS reported a CPU speed limit as low as 24%. Six isolated Chrome pages on the same laptop repeated the protected-room flow through Vite with software rendering. A diagnostic recorded message counts and timings, without recording player details or card values. The first four submissions reached the controllers, but the 3D host had main-thread tasks of 10,774 and 10,240 ms across two rounds. WebSocket updates arrived together after the stalls. The HTML host still showed frame gaps under this load, but received the results about three seconds after the countdown began.

The host now checks synchronous frame cost as it draws. If a draw exceeds 150 ms it can lower resolution and remove dynamic shadows. At reduced quality with occupied seats, a draw over three seconds or two draws over one second within a 30-second window switch the host to the HTML table for the rest of that view. A refresh can try WebGL again. The check ignores time spent idle between draws and skips hidden documents. It cannot interrupt a draw that is already blocking the browser.

In the repeat, the host switched to HTML and received its results after 3,014 and 3,012 ms. All four votes were present both times. The measurements cover application events. Painting can still stall on a loaded computer. The `graphics.spec.ts` regression simulates a slow driver inside WebGL calls and verifies continued private voting, reveal and re-vote.

### Long labels and large groups

The initial visual sweep covered 204 captures. The host used 1280 × 720, 1366 × 768 and 1920 × 1080 with both queue states. A touch-enabled controller used 320 × 568, 390 × 844 and a 1280 × 720 tab. Default-deck rooms had 0–5, 10, 20 and 50 seats. The second scenario used 5, 20 and 50 seats, long names, a long issue and 64 custom labels plus utilities. Each non-empty state included both sides of reveal. The sweep checked local font loading, viewport width and label placement. Visual review caught compact rows shrinking below the height of wrapped estimates. Repeated checks also measure the boundaries of each compact card and name inside its row. The regression in `limits.spec.ts` uses 25 seats to force several rows of extremes.

The repeated default-deck captures at 3, 4, 5, 10, 20 and 50 seats cleared the earlier label collisions. A further run exposed height compression in long scrollable rosters. After sizing rows to their full content, 54 custom-deck captures across 5, 20 and 50 seats had no flagged clipping, label collisions or viewport overflow. The checks use synthetic text and per-element bounds. Dense 3D tables still abbreviate long names, with full names in Queue.

### Touch and zoom

The narrow controller initially used 10 px of bottom padding even when Chrome emulated a 34 px safe area. The short-screen rule now respects the larger inset. In the 320 × 568 touch simulation, a 320 × 272 reduced viewport preserved the focused name input, the hand kept 34 px of bottom padding, and zoom reached 200%. The smallest measured control dimensions were 38 px wide and 44 px high. Tapping 3, zooming, restoring scale and replacing the vote with 8 produced the correct result. The controller and a 640 × 360 HTML host had no horizontal page overflow. See `e2e/limits.spec.ts`. The reduced viewport simulates space taken by a keyboard. Physical keyboard behaviour, touch comfort and assistive technology still need a device.

## Release candidate

The original local rehearsal used `storypointer:preflight` built from **8a3aa88c165009ff7a47c72b656bd8e442c7c9dc**. Build from that revision to reproduce the exact tested source. The [preflight guide](DEPLOYMENT.md#preflight-for-every-release) describes the build and inspection commands.

| Environment | Checks | Outcome |
| --- | --- | --- |
| Clean archive, macOS 13.7.8 | Node 26.15.1, pnpm 12.30.1, frozen install, format, lint, boundaries, type checks, Vitest and production build | Passed, 54 tests in ten files |
| Docker, loopback port 32864 | Non-root runtime, health, revision header, cache policy, contents, counts, shutdown, WebSocket upgrades, quick votes and protected rooms | All three smoke cases passed |
| Chrome 159.0.8154.113, built client | `pnpm test:e2e` | 33 passed |
| Chrome 159.0.8154.113, Vite | `E2E_DEV=1 pnpm test:e2e` | 33 passed |
| Firefox 162.0.1, Linux | Shell, round, settings and facilitation | 10 passed |
| WebKit 27.2, Linux | Shell, round, settings and facilitation | 10 passed |

The Firefox and WebKit subsets used the Playwright 1.66.1 Noble image and the [additional browser commands](../README.md#additional-browser-coverage) with a 150-second default test timeout. These results exclude native Safari, real mobile input and Chromium-only automation.

Chrome ran serially with `--timeout=270000 --retries=1` during the final rehearsal to accommodate throttling. No test needed a retry. Some cases set their own timeouts. No checks were skipped in the full Chrome suites. The controller inset regression uses the Chrome DevTools Protocol. The production build continues to warn about the size of the lazy host scene. Join and controller checks did not request it.

The container ran as `node`. Its health endpoint returned HTTP 200, `{"ok":true}`, `no-store` and the image revision. The three HTML routes returned `no-cache`. A hashed script returned one-year immutable caching. The image omitted Git metadata, local references, application source trees, development scripts, E2E tests, local environment files and the Playwright executable. The counts command reported zero rooms and connections before and after the browser exercise. It also passed on container port 80. Application logs stayed empty during the smoke tests. Process replacement and stale-session recovery were exercised separately through Playwright.

## First public release

On 30 December 2026 the first authorised push to Dokku deployed **2d2a846367d41c2a4c2fe1b4fa5e199b4738b9ff** from master to [Storypointer](https://storypointer.apps.danireson.com/). No prior release or active room existed. A clean archive of this revision passed frozen installation, formatting, lint, type checks, all 54 tests, production build and all three Docker browser checks. This build replaced the local preflight tag.

Dokku initially published HTTP on port 3000. Mapping external port 80 to container port 3000 restored HTTP health. Let's Encrypt issued the origin certificate, initially valid through 30 March 2027. App renewal and the server renewal job were enabled. HTTP redirected to HTTPS. Origin and public HTTPS health returned 200, the reviewed revision, `{"ok":true}` and `no-store`. The three public HTML routes revalidated and the hashed script had one-year immutable caching.

Both public Chrome checks passed through CloudFront. They covered route reloads, WSS, decoded QR and manual joins, private voting, reveal, re-vote, reload recovery, issue estimation, summary copy and closure. The operator check then reported zero rooms and connections. A physical phone scan and full public device walkthrough remain open in the [handoff](TASKS.md#local-release-handoff).

## Discussion and comparison

Local development after the first deployment. The initial game test failed when the discussion command was missing. The completed checks cover the following cases.

- `packages/game/test/discussion.test.ts` verifies that a five-player split yields three Scope and two Dependencies responses. Publication replaces individual choices with totals. It leaves the original result, suggestion and number of attempts intact. A separate test covers losing the minimum roster.
- `apps/server/test/rooms.test.ts` exercises actual Socket.IO views and receipts across host tabs, shared controller tabs, spectators, late arrivals and reconnects. It covers replacement, clearing, publication races, denied requests, stale rounds, removal, host absence, timer expiry, idle expiry and code reuse.
- `e2e/discussion.spec.ts` exercised five isolated controllers on a fallback host with a 3–2 and 4–1 split, touch controls, refresh, keyboard publication, re-vote, acceptance, copy and closure. The first 320 × 568 capture put the last choice and clear action below the fold. The revised layout fits both.
- The first host capture showed a timeout despite an already published result. `e2e/reasons.spec.ts` deliberately dropped the publication receipt and verified that the authoritative snapshot prevented the misleading warning at 5 and 50 seats. With the drawer open at 1280 × 720 the initial Dependencies label split mid-word. The corrected layout passed a line-height check at both sizes.
- `apps/web/src/host/compare.test.ts` covers different turnouts, identical votes, size labels, utility cards and one-attempt items. `e2e/history.spec.ts` restored a 500-reveal summary, displayed rounds 499 and 500 side by side and kept every attempt accessible. The comparison uses the existing summary payload.

## Mobile verification

Local build at `2893f66`. These results use synthetic rooms and automated browser contexts. The first public release predates the changes.

- `e2e/mobile.spec.ts` covers a touch host and a private hand, entry, issue editing, a vote and swap, reload, reveal, acceptance, summary and closure. The layout checks sample 320, 375, 390 and 430 CSS pixels in portrait and 667 × 320 in landscape. The host roster now separates names and cards, both entry actions fit at 320 × 568 and private cards measure at least 44 × 44 CSS pixels in the default deck. The existing limits suite checks zoom and a simulated bottom inset.
- Chrome’s clipboard reproduced a leading space truncating the last character of a six-character room code. The input now normalises a complete code before the length limit applies. Added scroll margin after the password input was partly clipped at 320 × 272. Enabled touch on the test host after a fixture rejected a tap. The protected flow passed with password correction, a 64-card deck, switching browser pages, a WebSocket interruption and restoration of the private selection.
- WebKit and Firefox in the Linux Playwright 1.66.1 Noble image each passed the discussion walkthrough and both mobile flows. Their paste cases use a synthetic event. Chrome uses the browser clipboard. None of these runs verifies native keyboards, real app suspension, physical QR scanning, thumb reach or assistive technology. See [P23](TASKS.md#p23--make-the-whole-app-work-better-on-mobile).
- All 37 Chrome cases passed against the final built app at `2893f66` without a retry, including the new clipboard regression. Run `pnpm build` and `pnpm test:e2e --timeout=270000 --retries=1 --reporter=list` to repeat the final suite. Formatting, lint, workspace boundaries and strict type checking passed. During simultaneous Firefox testing the 500-round unit case exceeded its five-second timeout. A separate run of `pnpm test` passed all 65 tests with unchanged limits. The production build passed with the existing lazy 3D chunk size warning.

## Discussion and mobile release

On 30 December 2026, Dokku deployed `5aa6469637cb53019ca21ba22a7c43ae73208dde` from master to [Storypointer](https://storypointer.apps.danireson.com/). The previous healthy revision was `2d2a846367d41c2a4c2fe1b4fa5e199b4738b9ff`. The operator check showed zero rooms and connections immediately before the push and after public testing.

A clean archive passed frozen installation, formatting, lint, boundaries, type checks, all 65 tests, production build and three Docker smoke tests. Origin and public HTTPS health returned 200 with the deployed revision and no-store. HTML and hashed scripts had the expected cache headers. Let's Encrypt and automatic renewal remained active.

All three public Chrome checks passed. They covered the five-player discussion and comparison, QR decoding and manual entry, private voting, recovery, issue estimation, summary copy, room closure, browser routes and secure WebSockets. Physical phone scanning and hands-on [device checks](TASKS.md#remaining-checks) remain open.
