# Verification

## Local host baseline

The latest recorded public release is [5aa6469](#discussion-and-mobile-release). The following work is local. Recheck the serving revision before a release.

| Local changes               | Evidence and limits                                                                                                                                                                                                                                                                                                       |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `e45906d` through `a572735` | Development ports, link-only invitations, removal of reactions and the coffee card, entry and controller changes, host controls and sidebars, timer cues, quick votes and summaries. The consolidated tree passed formatting, lint, type checks, 64 unit and integration tests, a build and eight targeted browser cases. |
| `d604875`                   | Single-line host panel, accessible issue details, no ad-hoc subtitle or accepted-value badge. Six targeted browser cases passed including a 240-character title from 320px to 1366px and synced host tabs. The later header column experiment was discarded. The wordmark remains on the left on desktop.                 |
| `6f5103d`                   | The web build and formatting passed. Chrome at 1280px and 390px showed matching #2D2B28 text for Copy join link, View summary and Close session. Reveal cards retained white text.                                                                                                                                        |

The local checks above do not establish a full cross-browser or container pass for this tree. Use [release preflight](DEPLOYMENT.md#preflight-for-every-release) before deploying.

The eight-seat 1280 × 720 visual review used synthetic votes and software WebGL. The host showed static figures, aligned emerald backs, a countdown in the header and readable values after the flip. The center remained empty. The result panel changed the available stage height. Compare the [next pass](TASKS.md#next-session--the-host-reveal) against the same viewport and keep the roster aligned during the transition.

## Browser performance

Run `pnpm build`, then `node --conditions=development scripts/measure.ts`. The script starts a disposable loopback server, opens three fresh touch controllers and samples browser frame callbacks during simultaneous deals, resizing and reveals. The samples include application updates, automation and idle frames. Set `MEASURE_GL=1` for separate counts of WebGL draw calls per sampling window and outstanding buffers, textures and shader programs at the end of each window. The probe counts explicit allocation and deletion in the page. These are neither GPU memory measurements nor frame counts. See [load checks](../README.md#local-load-checks) for server measurements.

**Before the 3D pass.** Built `eef7b59` on MacBookPro14,3, macOS 13.7.8, headless Chrome 159.0.8154.113 with SwiftShader and no screen sharing. The lazy scene bundle measured 934.05 kB, 246.80 kB gzip, with the existing size warning. The host resized from 1366 × 768 to 1280 × 720 and back. One run gave the following results.

| Seats | Motion       | Deal FPS | Resize FPS | Reveal FPS | Deal / reveal p95 gap (ms) | Worst gap across phases (ms) |
| ----: | ------------ | -------: | ---------: | ---------: | -------------------------: | ---------------------------: |
|     5 | Normal       |       51 |         49 |         47 |                    41 / 35 |                          231 |
|     5 | Reduced      |       57 |         50 |         55 |                    17 / 17 |                          192 |
|    12 | Normal       |       45 |         44 |         44 |                    48 / 41 |                          235 |
|    12 | Reduced      |       52 |         49 |         55 |                    18 / 18 |                          199 |
|    50 | Compact HTML |       30 |         60 |         61 |                   203 / 18 |                          234 |

At 390 × 844, the three emulated controllers took 2,565, 2,085 and 1,709 ms from opening the link to a usable hand with automated name entry. Each recorded 12 resource entries totalling 517,838 transfer bytes excluding the initial document. None requested the scene chunk. Pending feedback took about 1.6 ms and confirmation 14.4–14.6 ms.

Normal motion fell short of 60 FPS in this run. Reduced motion and reduced rendering quality are separate variables. Record the actual scene mode, quality and renderer when comparing future runs. Previous benchmarks included participant reactions. The earlier data and cold-entry tables are available via `git show 6f5103d:docs/VERIFICATION.md`.

For an attended run use `MEASURE_HEADED=1 node --conditions=development scripts/measure.ts`. The script pauses after controller checks and uses the browser's default renderer. With an authorised group, share only the synthetic host window and press Enter. Record browser, actual GPU, display scale, effects, resolution and call conditions. Keep hardware, physical phone and [team checks](TASKS.md#remaining-checks) separate from emulation.

## Product checks by priority

Use `pnpm test` for game, transport and lifecycle rules. Run `pnpm build` before Playwright. The names below refer to files in `e2e/` unless a different directory is given. For example, run `pnpm test:e2e round.spec settings.spec` to check a quick vote, password recovery and role changes.

| Priorities | Behaviour                                                                                                                                       | Evidence                                                                                                                                      |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| P1–P3      | Direct routes, health, sockets, per-room membership, private picks, deadline precedence, agreement and ranked results                           | `shell.spec.ts`, `apps/server/test/rooms.test.ts`, `packages/game/test/game.test.ts`                                                          |
| P4–P6      | Link and manual entry, duplicate names, retries, simultaneous tabs, countdown swaps, offline host, removal, restart and expiry                  | `round.spec.ts`, `latency.spec.ts`, `recovery.spec.ts`, `restart.spec.ts`, `expiry.spec.ts`, `process.spec.ts`                                |
| P7–P8      | Projected labels, drawer and viewport changes, frozen seats, WebGL denial, failed import, context loss, HTML roster and commands                | `table.spec.ts`, `positions.spec.ts`, `expiry.spec.ts`, `limits.spec.ts`                                                                      |
| P9–P10     | Deck settings, the unsure card, protected entry, half points, observers, auto-reveal, deferred roles and selective permissions                  | `settings.spec.ts`, `positions.spec.ts`, `protected.spec.ts`, `apps/server/test/settings.test.ts` and `rooms.test.ts`                         |
| P11–P13    | Queue, literal user content, web links, CSV, navigation, confirmed estimates, consensus, unresolved items, summary, export and history recovery | `issues.spec.ts`, `limits.spec.ts`, `round.spec.ts`, `history.spec.ts`, `apps/server/test/history.test.ts`                                    |
| P14–P15    | Discussion expiry, mute, agreement cues and cleanup                                                                                             | `audio.spec.ts`, `facilitation.spec.ts`, `table.spec.ts`, `apps/server/test/rooms.test.ts`                                                    |
| P16–P17    | Keyboard paths, accessibility checks, large groups, privacy, active counts, process replacement and cleanup                                     | `accessibility.spec.ts`, `limits.spec.ts`, `process.spec.ts`, `apps/server/test/operator.test.ts`, `scripts/load.ts` and `scripts/measure.ts` |

### Visual review

To repeat the synthetic captures, create a local `tmp` directory and run `CAPTURE=1 pnpm test:e2e round.spec table.spec dense.spec issues.spec`. Use disposable rooms only. Captures include synthetic names, room codes and picks. Keep the images out of Git.

Earlier visual reviews covered desktop entry, mobile join, private hand, voting, reveal and summary. The current [visual acceptance matrix](DESIGN.md#visual-acceptance) governs new comparisons. Record which layouts and motion states were actually inspected.

### Privacy review

Real loopback sockets exercise private pick projection, reconnect snapshots, host and observer denial, stale credentials, retry identifiers and invalid payloads. Browser checks cover the copied join URL, role-separated local storage, unavailable storage, clipboard fallback, summary content, password exclusion and stale URL state. Process tests check for unexpected application output. The counts command uses local IPC, and the health endpoint gives no membership information. These checks cover the application. Verify proxy logging separately. Public routing checks apply only to the recorded release.

### Slow rendering and recovery

On a later run macOS reported a CPU speed limit as low as 24%. Six isolated Chrome pages on the same laptop repeated the protected-room flow through Vite with software rendering. A diagnostic recorded message counts and timings, without recording player details or card values. The first four submissions reached the controllers, but the 3D host had main-thread tasks of 10,774 and 10,240 ms across two rounds. WebSocket updates arrived together after the stalls. The HTML host still showed frame gaps under this load, but received the results about three seconds after the countdown began.

The host now checks synchronous frame cost as it draws. If a draw exceeds 150 ms it can lower resolution and remove dynamic shadows. At reduced quality with occupied seats, a draw over three seconds or two draws over one second within a 30-second window switch the host to the HTML table for the rest of that view. A refresh can try WebGL again. The check ignores time spent idle between draws and skips hidden documents. It cannot interrupt a draw that is already blocking the browser.

In the repeat, the host switched to HTML and received its results after 3,014 and 3,012 ms. All four votes were present both times. The measurements cover application events. Painting can still stall on a loaded computer. The `graphics.spec.ts` regression simulates a slow driver inside WebGL calls and verifies continued private voting, reveal and re-vote.

### Long labels and large groups

The initial sweep compared 204 captures across desktop host widths, sidebar states, phone and desktop controllers, and default and custom decks. After fixes to compact row heights and label collisions, 54 custom-deck captures across 5, 20 and 50 seats showed no flagged clipping, collisions or viewport overflow. Dense tables abbreviate long names. Use **Participants** for the full names. Repeat with `dense.spec.ts` and `limits.spec.ts`.

### Touch and zoom

In the earlier 320 × 568 simulation, a 34px bottom inset, a 320 × 272 keyboard viewport and 200% zoom preserved access to the focused input and card changes. The smallest measured controls were 38 × 44px. A 640 × 360 HTML host had no horizontal overflow. See the [later mobile results](#mobile-verification) for the default deck and remaining limitations.

## Release candidate

The original local rehearsal used **8a3aa88**. A clean macOS build passed 54 tests and three Docker smoke cases. Chrome passed 33 cases each on the built client and Vite. Linux Firefox and WebKit each passed ten focused cases. The container passed non-root, cache, revision, asset exclusion, connection count and shutdown checks. See [preflight](DEPLOYMENT.md#preflight-for-every-release) for the current procedure. The full historical environment, timings and container evidence are preserved in `git show 6f5103d:docs/VERIFICATION.md`.

## First public release

On 30 December 2026 the first authorised push to Dokku deployed **2d2a846367d41c2a4c2fe1b4fa5e199b4738b9ff** from master to [Storypointer](https://storypointer.apps.danireson.com/). No prior release or active room existed. A clean archive of this revision passed frozen installation, formatting, lint, type checks, all 54 tests, production build and all three Docker browser checks. This build replaced the local preflight tag.

Dokku initially published HTTP on port 3000. Mapping external port 80 to container port 3000 restored HTTP health. Let's Encrypt issued the origin certificate, initially valid through 30 March 2027. App renewal and the server renewal job were enabled. HTTP redirected to HTTPS. Origin and public HTTPS health returned 200, the reviewed revision, `{"ok":true}` and `no-store`. The three public HTML routes revalidated and the hashed script had one-year immutable caching.

Both public Chrome checks passed through CloudFront. They covered route reloads, WSS, decoded QR and manual joins, private voting, reveal, re-vote, reload recovery, issue estimation, summary copy and closure. The operator check then reported zero rooms and connections. QR scanning describes that release only. Current local invitations use a link or manual session code.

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
- WebKit and Firefox in the Linux Playwright 1.66.1 Noble image each passed the discussion walkthrough and both mobile flows. Their paste cases use a synthetic event. Chrome uses the browser clipboard. None of these runs verifies native keyboards, real app suspension, thumb reach or assistive technology. See [P23](TASKS.md#remaining-checks).
- All 37 Chrome cases passed against the final built app at `2893f66` without a retry, including the new clipboard regression. Run `pnpm build` and `pnpm test:e2e --timeout=270000 --retries=1 --reporter=list` to repeat the final suite. Formatting, lint, workspace boundaries and strict type checking passed. During simultaneous Firefox testing the 500-round unit case exceeded its five-second timeout. A separate run of `pnpm test` passed all 65 tests with unchanged limits. The production build passed with the existing lazy 3D chunk size warning.

## Discussion and mobile release

On 30 December 2026, Dokku deployed `5aa6469637cb53019ca21ba22a7c43ae73208dde` from master to [Storypointer](https://storypointer.apps.danireson.com/). The previous healthy revision was `2d2a846367d41c2a4c2fe1b4fa5e199b4738b9ff`. The operator check showed zero rooms and connections immediately before the push and after public testing.

A clean archive passed frozen installation, formatting, lint, boundaries, type checks, all 65 tests, production build and three Docker smoke tests. Origin and public HTTPS health returned 200 with the deployed revision and no-store. HTML and hashed scripts had the expected cache headers. Let's Encrypt and automatic renewal remained active.

All three public Chrome checks passed. They covered the five-player discussion and comparison, QR decoding and manual entry, private voting, recovery, issue estimation, summary copy, room closure, browser routes and secure WebSockets. The current [device checks](TASKS.md#remaining-checks) use shared links and manual codes.

## Six-seat animation rehearsal

The unchanged scene at `0686ab0` rendered in headless Chrome 159 with SwiftShader at 1280 × 720. From the public seat list, `Host.tsx` assigns slots and passes only public votes to the lazy scene. The previous card component started a separate clock on mount, projected HTML labels at rest and changed camera zoom in a single step. `Cues.tsx` reads successive room snapshots independently for sounds and celebration.

Run `pnpm build` then `CAPTURE=1 pnpm test:e2e choreography.spec --output=/tmp/storypointer-shots` to capture the synthetic deal, split, re-vote and consensus. The test uses six independent loopback sockets and a real host. A test-only clock samples the first deal. Other captures are illustrative because browser scheduling can move a screenshot beyond its requested instant. Use a distinct output directory for each pass.

The kickoff build retained the 934.05 kB scene chunk. Normal motion averaged 49/53/45 frame callbacks per second at five seats and 23/29/45 at twelve seats for deal/resize/reveal. The latter included a 665ms deal gap while a second browser process was starting. Treat this as a loaded sample and repeat in isolation before attributing changes to graphics.

### Seated figures and dealing

The six-seat split and consensus completed on the new instanced figures in headless Chrome. Sampling the same 85ms instant showed the previous detached card and the new back under the throwing hand. The first pass crowded the hair with name labels, so the next pass increased clearance and adjusted framing. Pure tests use fixed IDs across 1, 2, 6, 12 and 20 seats to check that both hands and throw styles release continuously. They also check reversal, immediate resubmission, unchanged public votes, reduced motion and restoration.

### Shared reveal

The six-seat Chrome rehearsal sampled all six backs at 135 and 210ms, then all six printed values at 300 and 480ms. The first camera pass pushed a far name into the session title as results appeared. The revised framing passed the header clearance assertion. The first dense test found collisions at 10, 19 and 20 seats. Spreading names along the rail and sizing them with stage height passed the 5, 10, 12, 19 and 20-seat 3D check with the queue open. Eight motion tests cover the director, a late vote catching up, overdue and cancelled countdowns, interrupted sizing and shared turn timing. The sampled frames use a local animation clock. The server clock continues normally.

### Materials and portraits

At `cd08a43`, Chrome with SwiftShader rendered the six-seat rehearsal and matched queue-open portraits with 2, 6 and 12 seats at 1280 × 720. To repeat, set `PORTRAITS=1 CAPTURE=1` for the 3D dense spec and specify a local Playwright output directory. Reviewed the backs at native size and the results at half scale. The second pass increased stitch contrast, brightened paper and softened airborne shadows. Side views showed distinct hands against the rail and chair backs. Some front-row names at 12 seats were close to the hair. The scene measured 943.39 kB minified and 250.86 kB gzip.

### Round resolution

The split and consensus rehearsal passed with the shared turn and a sampled 765ms agreement gesture. All six values remained visible inside the light pulse. The second reveal emitted one celebration and the summary contained two attempts. The audio tests checked scheduling, timer expiry, mute, suspended and hidden contexts. Ten motion tests passed, including collection interrupted by a fresh pick. The interruption rehearsal cancelled the countdown by removing the sole voter, switched to reduced motion during a deal, checked idle draws and a private swap, refreshed during countdown, admitted a late pick, opened Participants during a held flip and lost context. The fallback retained both extreme labels and handled re-vote.

### Host animation checks

At `e04eec1`, formatting, lint, workspace boundaries, strict type checks, 74 unit tests and the production build passed. An initial formatting check flagged the command helper in the interruption test. The second pass was clean. The existing lazy chunk warning remained at 944.42 kB minified, 251.24 kB gzip. All 51 built Chrome cases passed without a retry in 20.3 minutes, including the sampled-scenario fixture in ordinary real time, keyboard and automated accessibility checks, mobile emulation, the 20/21-seat switch, discussion, reconnects, privacy and both fallback modes. The separate six-seat capture run used a controlled frame clock. No physical device or attended screen-share result is implied.

Chrome 159.0.8154.113 on macOS used SwiftShader. The original build and an early batched build both hit a 30-second pre-sampling timeout on Create session once. Both ran with an extended setup allowance. With the graphics probe, the original `0686ab0` build recorded 51/43/40 and 45/47/42 browser callbacks per second at 5 and 12 seats respectively for deal/resize/reveal. The first unbatched pass under CPU throttling fell to 19/55/4 and 2/2/1, including a 2,922ms gap. Even the compact, zero-WebGL 50-seat resize fell to 2 on that run. After batching, a 12-seat resize used 24 draw calls instead of 68. The open scene held 49 buffers, 12 textures and 10 programs through the 5- and 12-seat rounds. Counts track explicit WebGL calls across the page, including resources outside the scene.

A separate local probe held the same six-seat deal pose and timed continuous browser frames. With multisampling, frames averaged 72–93ms. Without it they averaged 39–49ms. Suppressing all draws gave 17ms in both cases. The resting pass now uses higher resolution, with a lower pixel ratio during movement on slow devices. These samples guide quality decisions. They cannot establish the hardware frame rate targets, particularly as the reported CPU speed limit varied between 24% and 100%.
