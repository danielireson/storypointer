# TASKS.md

Follow P1–P18 in priority order. Start with the highest actionable unchecked task in scope. Each priority describes a product outcome, its dependencies and the checks that demonstrate it works.

- [x] Define the [product](PRODUCT.md), [design](DESIGN.md) and [deployment model](DEPLOYMENT.md).
- [x] Agree the [stack and package boundaries](../AGENTS.md#stack-and-boundaries).

## Roadmap

| Priorities                                                    | Demonstrable outcome                                                                |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [P1–P3](#p1--workspace-and-production-shell)                  | Runnable production shell, room service and tested private voting over real sockets |
| [P4–P5](#p4--desktop-entry-invitations-and-mobile-joining)    | One host and two private hands can replay a freehand round in browsers              |
| [P6–P8](#p6--recovery-removal-and-expiry)                     | Recovery, room lifecycle, polished 3D table and accessible 2D fallback              |
| [P9–P10](#p9--room-configuration-and-decks)                   | Configurable rooms, decks, spectators and automatic reveal                          |
| [P11–P13](#p11--issue-queue-and-round-navigation)             | Issue management, imports, agreement, history and export                            |
| [P14–P15](#p14--discussion-timer-sound-and-agreement)         | Timer, audio, reactions, targeted throws and celebrations                           |
| [P16–P18](#p16--product-wide-visual-and-accessibility-review) | Cross-device review, performance, operational verification and release candidate    |

## Working autonomously

1. **Orient.** Follow the [working rules](../AGENTS.md#autonomous-development). Review `git status --short --branch`, `git log -5 --oneline`, relevant diffs and the latest handoff. Reconcile them with this checklist whenever resuming. Preserve unrelated changes.
2. **Choose work.** Resolve prerequisites first. Follow A, B and C within each priority. Work in small, testable changes and continue to the next actionable task within scope.
3. **Handle blockers.** Record the failing step, attempted fixes and what would unblock it. Leave unfinished checks open, advance independent work and revisit blockers when circumstances change.
4. **Verify.** Apply the [definition of done](../AGENTS.md#definition-of-done). Run focused tests and relevant root checks, inspect the result and replay the longest playable flow. Fix regressions. Update affected guides and attach evidence to each verified task or grouped progress entry.
5. **Commit and hand off.** Review the staged diff, run `git diff --check` and check status. Commit coherent verified changes with concise lowercase action-led subjects. Keep exploratory work and private artifacts out of commits. Use the progress log for handoff.

### Evidence and safe alternatives

- Use [Product](PRODUCT.md) for rules, [Design](DESIGN.md) for visual behaviour and [Deployment](DEPLOYMENT.md) for release operations. For UI work inspect each relevant [reference screenshot and matching HTML](DESIGN.md#high-fidelity-references) when available. Use synthetic fixtures. Keep reference exports, credentials, private traces and screenshots out of Git and builds.
- If references are missing, implement from written guidance and leave that comparison open. If WebGL is unavailable, verify layout maths, DOM and fallback flows. If a phone, team, Docker or target hardware is unavailable, run independent browser, server and production-build checks. Record exactly what remains unverified. Emulation cannot sign off physical checks.
- If a prerequisite is blocked, work on the next independent contract, pure rule, fixture, component or regression test. Keep test doubles out of production. Rejoin the real flow before checking integration tasks. Do not add accounts, persistence, paid services or other [out-of-scope work](PRODUCT.md#outside-v1).
- The roadmap authorises no push, deployment, Dokku change, destructive operation or expense. Prepare release evidence locally. Keep external checks separate. Do not contact teams or publish artifacts without authorisation.

### Progress log

Append an entry for each group of related changes. Reference the priority, section and task name, for example P3-B countdown. Preserve earlier evidence.

```text
Priority / scope / base commit
Verified tasks / commands and outcomes / environment / evidence location
Commits / uncommitted files / provisional work
Failed or blocked checks / attempts / what would unblock them
Longest playable flow / local URL and controls / next actionable task
```

**P1 A–C verified** from 3a316c1 with Node 26.15.1, pnpm 12.30.1 and Docker 20.10.8. The README checks passed, including boundary fixtures and Chrome route, transport and reconnect tests in development and production. The local image ran as node on 3000 and 3456 with health revision, cache headers and browser upgrades checked. Bundled Chromium installation failed on macOS 13, so Playwright used installed Chrome. Vite uses 5187 because 5173 was occupied.

## P1 — Workspace and production shell

Start from the specifications. Finish with a clean install, a browser connected to Fastify and a reproducible container.

### A · Toolchain and ownership

- [x] Inspect local Node, package manager, Docker and browser availability. Pin compatible Node 26 and pnpm versions consistently for development and Docker. Record prerequisites.
- [x] Create `apps/web`, `apps/server`, `packages/contracts` and `packages/game` with workspace exports, strict TypeScript 6, ESM and one root lockfile. Build dependencies in order.
- [x] Configure Oxlint, Oxfmt, Vitest and Playwright. Add a TypeScript import check with positive and negative fixtures for forbidden direct, indirect and re-exported dependencies. Allow the host-only renderer boundary.

### B · Development and production serving

- [x] Add root install instructions and scripts for dev, build, start, lint, format, format checking, typecheck, unit/integration tests and end-to-end tests. Resolve aliases consistently across tools.
- [x] Serve a React 19 shell with Vite 8. Verify direct navigation and refresh for entry, host and join paths. Keep missing assets and unknown API paths out of the HTML fallback.
- [x] Bind Fastify 5 to `0.0.0.0` on `PORT` or 3000. Attach Socket.IO 4 to the same HTTP server with WebSocket transport. Proxy API and socket paths in development.
- [x] Serve the production build with HTML revalidation, long-lived fingerprinted assets, uncached session responses and uncached `GET /api/health` returning `{"ok":true}`. Include the revision header.
- [x] Prove a real browser connects in both modes and reconnects after a local server restart. Keep diagnostic test connections out of the shipped entry screen.

### C · Reproducible build

- [x] Add a multi-stage Dockerfile, frozen install, non-root runtime, port 3000 and `GIT_REVISION` build argument. Exclude secrets, local exports, test output, Git metadata and host dependencies.
- [x] Build and run the image. Check process user, health body, revision header, cache headers, direct routes, asset loading and WebSocket upgrade. Repeat with a different runtime port.
- [x] Verify clean install and all root commands. Record working commands and URLs in [README](../README.md) and runtime variables and socket path in [Deployment](DEPLOYMENT.md). Use these commands for subsequent checks.

## P2 — Room identity and live connections

Requires P1 package boundaries. Finish with isolated rooms that can be created, joined, resumed and closed through actual sockets.

### A · Wire contracts

- [x] Define Zod 4 schemas for create, public room lookup, join, credential issue, resume, leave, removal and closure. Infer types. Separate private credential replies from reusable view schemas.
- [x] Specify stable error codes, acknowledgement IDs, room instance, revision, server time, permissions and role-specific snapshots. Permit only safe pre-join metadata. Reject malformed and unexpected fields.
- [x] Choose and document input, payload and in-memory rate limits. Test exact boundaries and normal shared-network join bursts. Return actionable errors without reflecting submitted secrets.

### B · Room and connection ownership

- [x] Create a process-local registry with collision handling for public codes, distinct instance IDs, opaque facilitator and seat credentials and injectable time. Store socket handles separately.
- [x] Create a host without a voting seat. Trim names, compare case-insensitively and reserve disconnected names. Test simultaneous joins with equivalent names and isolation across rooms.
- [x] Bind authenticated sockets to one identity. Track all connections per identity. Closing one tab must preserve remaining presence. Explicit departure releases the seat across tabs.
- [x] Serialise room mutations by receipt order. Validate membership and permissions for each action. Bound retry receipts by actor, instance, applicable round and command ID. Test lost acknowledgements and duplicate submissions.
- [x] Revoke credentials and remove connection bindings on leave, removal and closure. Test fresh joins, reused codes, closed rooms and stale credentials. Rate-limit create and join without retaining user content.

### C · Integration harness

- [x] Start a real ephemeral server with isolated clients in Vitest. Provide reusable create, join, disconnect, resume, event capture and teardown helpers with deterministic time.
- [x] Verify one host, two players, a duplicate tab and a separate room. Assert that a player cannot remove another participant or close a room. Check wrong-room credentials fail.
- [x] Inspect success, error and reconnect payloads for leaked credentials. Check logs and test failure output use redacted synthetic data. Confirm closed rooms release listeners and registry entries.

## P3 — Authoritative freehand rounds

Requires P2 for socket integration. Pure game tests can start independently. Finish with a complete default round through the server.

### A · Pure state and results

- [x] Model a freehand item, distinct round IDs, seat eligibility, private picks, phase, deadline and immutable attempts in `packages/game`. Inject time and keep transport and rendering outside.
- [x] Open voting immediately with the full Fibonacci deck and optional cards enabled. Implement select, replace and explicit withdrawal. Reject unknown cards, wrong rounds and unauthorised actors.
- [x] Calculate distribution, abstentions, mean, agreement, extremes, consensus and suggested estimate under [results rules](PRODUCT.md#results-and-agreement). Retain precision until presentation.
- [x] Test 3 and 8 → mean 5.5, agreement 50%, suggestion 5. Test 3, 5, 5, 8, ? → 5.25 and 40%. Cover tied extremes, utilities only, lone voter, unanimity and upward tie-breaking.

### B · Countdown and ordering

- [x] Require a present host, authorised reveal and at least one accepted vote. Freeze the roster for the [reveal countdown](PRODUCT.md#reveal-precedence). Include offline voters with picks and exclude offline non-voters.
- [x] Allow roster members to vote and swap until the deadline. Reject withdrawal during countdown. Test late arrivals, reconnects, host loss, voluntary departure and removal of the final vote.
- [x] Apply elapsed transitions before commands and through the same scheduled callback. Test immediately before, exactly at and after cutoff, including a late timer and duplicate wake-up.
- [x] Publish one immutable reveal, record missing voters separately and block later mutations of that result. Re-vote with a fresh round ID on the same item. Reject previous-round commands.
- [x] Project host and individual player snapshots from allowed fields. Send accepted picks only to the owning identity before reveal. Broadcast results together after the transition.

### C · Privacy regression suite

- [x] Drive the real socket harness through pick, swap, withdrawal, countdown, reconnect, reveal and re-vote. Inspect every recipient’s acknowledgements, snapshots and errors, including a rejected late swap.
- [x] Distinguish card labels in the public deck from assignments to individual voters. Assert a private swap cannot disclose the new value in shared progress, events or diagnostics.
- [x] Exercise overlapping commands, duplicate reveal requests and out-of-order client retries. Assert one attempt, one reveal and no stale pick in the next round.


**P2–P3 evidence.** Eleven Vitest checks including ephemeral socket clients passed, covering identity, code reuse, rate windows, private projections, retry ordering, cancellation, late swaps and results. Typecheck, lint, build and both Playwright shell tests passed. Moved the test backend away from another project on port 3100. Transport cutoff verified in P6. Checked silent Fastify request logging and rejected payloads. Full operational audit remains under P17.

## P4 — Desktop entry, invitations and mobile joining

Requires P1 and P2. Finish with real guests joining a shared table and restoring their identities on refresh.

### A · Browser foundation

- [x] Set up `entry/`, `host/`, `controller/`, `session/` and `shared/`. Route explicitly to each experience. Keep host code out of the join entry graph.
- [x] Implement one session layer per experience. Validate incoming snapshots, ignore superseded revisions, distinguish connection loss from rejection and clear pending state on room replacement.
- [x] Store opaque credentials by room and role in local storage. Handle stale entries and unavailable storage gracefully. No names, tickets, passwords or votes in persistent storage, history state or URLs.
- [x] Add local Bricolage Grotesque, Inter and IBM Plex Mono with licence records. Implement shared CSS tokens, focus states, fields, buttons, status messages and accessible dialogs.

### B · Create and join

- [x] Match the desktop entry composition with a lightweight fictional preview, consistent progress, default deck summary and adjacent join form. Make **Create table** one click with no setup required.
- [x] Render the empty host with code, toggleable QR and **Copy join link**. Generate links from the browser-facing origin. Provide selectable text when clipboard access fails.
- [x] Support manual code, copied link and scanned entry. Preselect the room, display public room and deck details, then collect a display name. Reserve settings and spectator UI for P9–P10.
- [x] Preserve input after duplicate-name and validation errors. Handle missing room, closed room, retry delay, slow submission and reconnect. Prevent accidental double creation and duplicate seating.
- [x] Show real connected players on the host and room identity on each controller. Refresh each role and open a facilitator’s controller in a second tab without replacing host credentials.

### C · Entry acceptance

- [x] Decode the QR in a browser test. Assert its destination matches the copied link and contains no facilitator credential. Join two isolated contexts by different paths.
- [x] Check desktop and mobile entry against references, with keyboard, narrow screen, long name, invalid code and clipboard denial. Confirm a cold join downloads no host rendering code.
- [x] Practise closure and reopening an invalid link. Provide a fresh-start route and verify stale local credentials are cleared without clearing unrelated rooms.

## P5 — First playable round in accessible HTML

Requires P3 and P4. Finish with a repeatable host and two-controller browser flow before adding 3D.

### A · Shared host layout

- [x] Define seat positions keyed by seat identity, shared with the future 3D scene. Render a flat felt oval, readable labels, face-down backs, freehand title, progress and accessible roster.
- [x] Add the collapsible drawer with the freehand empty state, invitation controls and facilitator actions. Keep controls clear of near seats and available when the drawer is open.
- [x] Connect **Reveal cards**, **Re-vote** and confirmed **Close room** to server permissions and phase. Explain unavailable actions. Show connection and host presence changes.

### B · Hand, countdown and results

- [x] Build the private sage hand with a large selection, complete deck, two-row fan, reachable utility cards and visible room, issue, role and progress. Wrap or scroll at small sizes.
- [x] Give immediate tap feedback, keep pending and accepted states distinct, preserve the accepted card after a failed swap and support tap-to-withdraw during voting. Reconcile rapid taps by command ID.
- [x] Synchronise countdown displays using the server deadline and time sample. Retain permitted swaps, show waiting status for excluded players and wait for the server result even if local time reaches zero.
- [x] Reveal values by seat. Replace the hand with announced results, distribution, abstentions, average, agreement and labelled extremes when applicable. Handle utility-only and solo results.
- [x] Re-vote without stale selections or old countdowns. Restore host and player on refresh during voting and after reveal. Close the room across all clients.

### C · First playable checkpoint

- [x] Automate the [freehand smoke test](DEPLOYMENT.md#freehand-smoke-test) in Playwright against the production build. Use one host and two isolated controllers. Inspect actual private traffic before and after refresh.
- [x] Repeat with the facilitator voting in another tab. Verify the host window and accessible tree contain no private selection. Cover a rejected swap and late join.
- [x] Compare the same round on host and controller against the hand, table and reveal references. Record exact local URLs and controls in the README. Keep the HTML layout usable as the permanent fallback.

## P6 — Recovery, removal and expiry

Requires P5. Finish with reliable behaviour through disconnects, identity changes and room loss.

### A · Presence and recovery

- [x] Reconnect with bounded backoff, revalidate identity and replace local state with a fresh projection. Disable unavailable actions while offline and prevent obsolete commands firing on resume.
- [x] Exercise two facilitator tabs, two tabs for one voter and an independent voter. Verify one tab closing does not disconnect the identity and both controller tabs converge on the last accepted pick.
- [x] Test host absence before and during countdown. Preserve voting, block new reveals, finish an existing countdown and restore controls only to the facilitator. Check offline non-voters returning after roster freeze.

### B · Departure and idle lifecycle

- [x] Add **Leave table** with a clear all-tabs warning and a facilitator removal control. Distinguish leaving from temporary loss. Verify released names, fresh identities and immutable revealed attempts.
- [x] Reset activity only for accepted [deliberate actions](PRODUCT.md#privacy-recovery-and-expiry). Cover creation, joins, departures, votes and facilitator commands now. Extend the tests as roles and reactions land.
- [x] Follow the [room expiry rules](PRODUCT.md#privacy-recovery-and-expiry). Show the warning and **Keep room open** on all screens. Clear warnings on activity. Verify expiry even when every participant is offline.
- [x] Use a controlled clock to test exact boundaries, late wake-ups, reconnect during warning, duplicate retries, heartbeats and passive viewing. Refuse expired credentials before background cleanup.
- [x] Cancel room timers and clear sockets, receipts, history and credentials on final closure or expiry. Explain closure, expiry or restart when known. Provide fresh create and join actions.

### C · Failure drills

- [x] Interrupt connections before acknowledgement, during countdown and after reveal. Restore the same seat and latest accepted state. Test a missed reveal without requiring the animation.
- [x] Restart a local server with active clients. Reuse a code in a deterministic fixture. Prove neither old credentials nor buffered commands can act in the new room.
- [x] Run repeated join, leave, close and expire cycles. Check registry, listeners and scheduled work return to baseline. Inspect reconnect traffic and logs for private content.


**P4–P6 checkpoint.** Verified local browser QR decoding, clipboard fallback, manual entry, name retry, payloads, refresh, role separation, failed swap, late join, host loss, countdown, re-vote and closure. Six production Playwright checks and a separate development failed-swap test passed. Inspected the paired 1366 × 768 host and 390 × 844 and 320 × 568 hands with synthetic data. Thirteen Vitest tests passed including idle expiry and the 64 KiB boundary. Verified repeated close and expiry cycles, registry cleanup, rejected payloads and silent request diagnostics in the socket harness. Follow-up checks dropped create, join and vote replies in Chrome. Recovery retained one room and one seat with the accepted pick. Storage denial and stale credential cleanup passed. Firefox exposed an occasional countdown stuck at zero. Added an early-wake regression and rescheduling. Cross-browser retest pending.

## P7 — Procedural 3D tabletop

Requires P5 public view and seat model. Finish with a recognisable, readable host table driven by live public state.

### A · Scene boundary and camera

- [x] Lazy-load Three.js and React Three Fiber inside `host/table3d/`. Feed the scene only the public table view. Keep DOM controls, roster and results usable while rendering loads.
- [x] Frame an elevated three-quarter camera with gentle perspective. Compute safe bounds from the actual stage, near controls, labels and drawer width. Reframe on resize and drawer changes.
- [x] Handle missing WebGL, failed scene load and context loss by switching to the HTML layout without rejoining, resetting the vote or replaying events.

### B · Materials, seats and cards

- [x] Build a bevelled oval, oak rim, pale sage felt, subtle grain, bright white stage, warm light and soft contact shadows using the [table guidance](DESIGN.md#3d-tabletop).
- [x] Add simple rounded seated figures with varied clothing and skin tones. Keep their appearance and seat identity stable through votes, reconnect and discussion.
- [x] Build thin white cards with emerald patterned backs. Keep faces upright toward the viewer. Never assign hidden values to meshes, labels, textures or scene metadata.
- [x] Anchor HTML name tags and status to projected seats. Preserve legibility through perspective and long names. Prevent overlap with cards, QR, issue title and bottom actions.
- [x] Share geometry and materials, batch repeated meshes and release resources on unmount. Reduce shadows and pixel density before sacrificing readable text.

### C · Composition review

- [x] Compare empty, solo, pair, five and ten seats against the host reference at 1366 × 768 with the drawer open and closed. Iterate framing, proportions, shadows and type.
- [x] Drive the same live round through WebGL and forced fallback. Check identical ownership, progress, reveal and controls. Test scene recovery during a round.
- [x] Inspect production chunks and browser network requests on entry, join and controller refresh. Fail a regression check if a controller fetches the renderer or scene assets.

## P8 — Motion, responsive seating and freehand polish

Requires P7. Finish the polished freehand experience before expanding the workflow.

### A · Stable layouts

- [x] Implement every [seat range](DESIGN.md#3d-tabletop), including three and four players, staggered labels for 11–20 and compact grouped seating with scrollable roster from 21.
- [x] Exercise 0, 1, 2, 3, 4, 5, 10, 11, 20, 21, 50 and 51 synthetic seats. Keep totals, ownership and extremes visible. Verify no hard cutoff at 50.
- [x] Check late joins, removals, long names, orientation and drawer transitions. Keep eligible seats stable through reveal and preserve focus in the roster.

### B · Motion and visual refinement

- [x] Deal on the first accepted vote, remove on withdrawal and keep private swaps visually indistinguishable on the host. Follow the [motion guidelines](DESIGN.md#motion--micro-interaction) for deals and coordinated reveals.
- [x] Begin the flip on server reveal, adjust the camera subtly, lift and ring every extreme in amber with High and Low text. Avoid false highlights for one ordinary value.
- [x] Implement HUD transitions and drawer motion. Restrict DOM animation to transform and opacity. Cancel obsolete effects on re-vote, reconnect or rapid navigation.
- [x] Replace flips and camera moves with immediate cues under reduced motion. Keep all voting paths available when the scene is busy or unavailable.
- [x] Polish the mobile hand at 320 × 568, 390 × 844 and desktop-tab sizes. Check emulated safe areas, keyboard focus, selected card, rapid tapping and live progress.
- [ ] Confirm thumb reach and safe areas on physical phones.

### C · Paired visual acceptance

- [x] Inspect the host at 1920 × 1080, 1366 × 768 and 1280 × 720 with both drawer states. Check tablet controls. Compare host and controller captures for the same round before and after reveal.
- [x] Run repeated rounds with slow acknowledgements, interrupted flips and immediate re-votes. Verify no stale effects, hidden value flashes or duplicate attempts.
- [x] Repeat the freehand smoke test in the production image. Record measured frame rates and remaining visual discrepancies, with separate notes for unavailable physical checks.


**P7–P8 evidence.** Chrome with SwiftShader passed the seat matrix through 51 seats at all three host sizes with and without the drawer. Compared synthetic reference captures including the corrected drawer frame and settled reveal. The local Docker image passed the freehand, failed swap and in-round WebGL loss flows. The host scene is a separate ~932 kB minified chunk. Vite warns about size. Controller traffic checks passed. Slow software rendering exposed transient test assumptions, now checked through socket events and explicit layout readiness. Real-device FPS and screen-share evidence remain outstanding.

## P9 — Room configuration and decks

Requires P5 and the P8 freehand baseline. Finish with configurable creation and complete private hands for all supported decks.

### A · Deck rules

- [x] Encode every [preset](PRODUCT.md#decks) in its specified order. Support the optional utility pair on each. Keep the default one-click Fibonacci experience unchanged.
- [x] Parse comma-separated custom labels in facilitator order. Trim, reject blanks, duplicates, reserved labels and numerically equivalent values including ½ and 0.5. Reject overlong labels and oversized decks with field errors.
- [x] Rank numeric cards by value and other decks by listed order. Test unsorted numeric labels, mixed labels, fractions, equivalent decimal forms, extremes, upward ties and non-numeric results.

### B · Settings and access

- [x] Add optional session name, password, deck selection, custom editor, utility toggle and live preview before creation. Show field-level errors and preserve non-secret input. Keep the deck fixed after creation.
- [x] Enforce all settings and bounds server-side. Keep only a password verifier in memory. Expose a password-required flag to joining clients. Exclude passwords from URLs, QR, logs, public snapshots and persistent storage.
- [x] Prompt on protected entry. Handle wrong password, retries, rate limits, correct admission and credential-based resume. Confirm a removed participant must satisfy entry requirements again.
- [x] Render full decks consistently in hand, host reveal, fallback and distribution. Preserve exact display labels including ½. Keep every card reachable with large decks and long custom text.

### C · Verification

- [x] Round-trip each preset and representative valid and invalid custom decks through creation, join, vote and reveal. Check T-shirt votes S, M, M, L → 50% agreement, no average or automatic suggestion.
- [x] Test a password-protected room with two independent browsers, refresh, removal and fresh join. Inspect payloads for unintended disclosure. Compare the default entry against both entry references.
- [x] Repeat the default smoke flow unchanged. Document the chosen input and payload limits with their boundary tests.


**P9 checkpoint.** Vitest covered deck parsing and ranking, protected resume, removal and new credentials. Chrome passed the protected custom table flow with field errors, retry and refresh. Keep long-label rendering, all-preset browser coverage and the final default-flow comparison open.

## P10 — Spectators, roles and automatic reveal

Requires P6 and P9. Finish with a tested permission matrix for every phase and connection state.

### A · Role lifecycle

- [x] Support direct spectator entry and role changes. Exclude spectators from seats, eligibility, calculations, private picks and reveal permissions. Give them public progress, results and keep-open access.
- [x] During voting withdraw a switching player’s pick and recalculate eligibility immediately. During countdown record pending roles without changing the frozen roster.
- [x] Apply deferred roles at the next round including re-vote. Preserve previously revealed results and reconnect pending state. Check a cancelled countdown admits waiting players while deferred roles remain pending.

### B · Reveal policy and UI

- [x] Expose independent auto-reveal and wider manual reveal options at creation. Default to facilitator-only manual reveal. Enforce the [precedence rules](PRODUCT.md#reveal-precedence) on the server.
- [x] Re-evaluate after votes, swaps, withdrawal, joins, leave, removal, role changes, disconnect, reconnect and host return. Require a vote. Include disconnected voters with picks and exclude offline non-voters.
- [x] Permit manual reveal with missing votes even in auto mode. Wider permission grants only reveal to connected players. While hostless reject new manual reveals and defer auto-reveal. Continue any existing countdown.
- [x] Add player and spectator entry choices, role badge, switch action and pending-role explanation. Render a spectator view with no hand. Expose controller reveal only when authorised.
- [x] Extend activity tracking for role changes. Keep expiry warning, countdown and public result consistent across host, player and spectator.

### C · Race and privacy checks

- [x] Table-test each actor against vote, reveal, removal, room settings, re-vote and close. Send disallowed commands directly through the integration harness to check server enforcement.
- [x] Race the last vote, manual reveal and disconnect. Verify one countdown and attempt. Remove the only vote during countdown and confirm cancellation. Test host return with all remaining players ready.
- [x] Run one host, two players and a spectator in isolated contexts. Verify role switching during voting and countdown, spectator reconnect privacy and re-vote eligibility.


**P10 evidence.** Socket tests cover spectator denials, automatic and manual reveal, host return and applying a pending role during re-vote. Chrome verified one host, two players and a spectator, including spectator refresh, automatic reveal and the next roster. Extended race and expiry cases remain open.

## P11 — Issue queue and round navigation

Requires P10 for full roles. Finish with a facilitator able to alternate between freehand and queued issues without losing attempts.

### A · Item identity and transitions

- [x] Give issues and freehand items stable IDs independent of title, order and attempt number. Assign stable freehand names. Keep a re-vote on the same item and a new freehand round on a fresh item.
- [x] Implement facilitator-only add, reorder and select commands. Validate title, optional link and description with shared limits. Allow repeated titles while preserving distinct histories.
- [x] Require confirmation before discarding hidden votes or leaving an undecided reveal for another item. Reject target changes during countdown. Bind confirmations to the current round and relevant state to protect against stale tabs.

### B · Queue and active item

- [x] Build **Add issue** with labelled fields, inline validation and focus return. Render user text literally. Allow safe web links without fetching ticket content or exposing credentials.
- [x] Populate the 320 px drawer with selectable rows, active state and accessible reorder controls. Keep selection stable during reorder. Support keyboard and touch and scroll the active issue into view.
- [x] Synchronise active title and details across host, private hand and spectator. Preserve voting controls with long titles, descriptions and links. Reframe the scene for the drawer.
- [x] Wire **Re-vote**, new freehand and issue selection through one transition path. Explain discard consequences. Cancel must leave votes, active target and queue intact.
- [x] Keep the revealed attempt on navigation. Ensure new rounds clear accepted picks, apply deferred roles and admit waiting participants.

### C · Queue acceptance

- [x] Exercise two host tabs with overlapping reorder, confirmation and reveal commands. Verify stale actions cannot discard a newer round.
- [x] In browsers alternate freehand → issue A → re-vote A → issue B → A. Check stable IDs, attempt counts, role changes, reload and absence of inherited votes.
- [x] Verify non-facilitators cannot change the queue.
- [ ] Inspect screen-share readability with drawer open and closed and long content in the fallback.

## P12 — Bulk entry and CSV import

Requires P11 queue commands. Parsing fixtures can start independently. Finish with reliable imports and explicit feedback before mutation.

### A · Parsing and bounds

- [x] Parse pasted titles and URLs one per line. Preserve titles as written, identify valid web links and skip blank input lines. Never contact the ticket provider.
- [x] Handle CSV with required `title` and optional `url` and `description`. Support quoted commas, escaped quotes, multiline values, UTF-8 BOM and common line endings. Choose a maintained parser if needed.
- [x] Specify file byte, row, field and message limits. Report missing headers, malformed quoting, invalid links, empty titles and oversized input with actionable row or file errors. Test exact boundaries.

### B · Preview and commit

- [x] Add paste and file entry points in the issue drawer. Show source order, normalised preview, valid count, errors and correction guidance. Keep imported titles intact.
- [x] Keep preview separate from room state. Allow cancellation and correction without creating issues. Explain which rows will be added and require explicit confirmation.
- [x] Revalidate submitted rows and actor on the server. Make confirmed batches idempotent. Prevent duplicate or partial additions on retry, disconnect or stale submission.
- [x] Preserve queue order, active target, countdown and existing votes while appending. Avoid storing raw file contents or exposing import errors to other participants.
- [x] Make long previews scrollable with accessible error navigation. Clear temporary import data when dismissed.

### C · Import acceptance

- [x] Add synthetic fixtures for valid, mixed-error, empty, Unicode, duplicate-title, large and malformed files. Verify quoted descriptions and URL-only paste. Check browser network activity for unintended ticket requests.
- [x] Exercise preview → correct → confirm → refresh → select → vote in Playwright. Test cancellation and double submit. Compare counts and order across host tabs.
- [x] Check peak-size imports against socket limits and UI responsiveness. Record the chosen boundaries. Keep accepted history intact if the next batch is too large.

## P13 — Final estimates, history and export

Requires P11, with P12 fixtures for end-to-end review. Finish with a team able to agree estimates, revisit items and take away a plain-text summary.

### A · Agreement model

- [x] Store immutable attempts per item and a separate latest confirmed estimate. Require facilitator confirmation of an ordinary card. Reject utilities, invalid labels, stale attempts and duplicate actions.
- [x] Suggest the nearest numeric card to the unrounded mean with upward ties. Permit overrides. Require manual choice for non-numeric and utility-only rounds. Preserve prior estimates until a replacement is accepted.
- [x] Compute numeric totals once per item. Calculate first-flip consensus from qualifying first reveals over items with a reveal. Exclude never-revealed issues from that denominator. Omit unavailable metrics.

### B · Reveal and wrap-up

- [x] Group distribution, suggestion, override and **Accept estimate** as in the reveal reference. Distinguish proposed and confirmed values. Update queue badges and public results only after acceptance.
- [x] Add summary navigation with the same hidden-vote and undecided-result guards as issue changes. Block summary opening during countdown. Keep current state on cancelled confirmation.
- [x] Match the wrap-up reference with totals, expandable items, distribution for each attempt, accepted values, reveal counts and unresolved queued items. Render sensible empty and non-numeric states.
- [x] Implement **Copy summary** with plain-text titles and accepted values or unresolved markers. Provide a selectable fallback. Exclude participant metadata, credentials and internal IDs.
- [x] Resume with a fresh round and existing history. Confirm final closure and explain data loss. Refresh a summary and verify credentials cannot restore a closed room.

### C · Worked acceptance cases

- [x] Issue A first reveals 3 and 3, accepts 3, re-votes 5 and 8 and accepts 8. Issue B reveals 3 and 5 and accepts 5. Leave C untouched. Verify three attempts, total 13, first-flip consensus 50% and C unresolved.
- [x] Test a lone voter, abstentions, only utilities, muted and reduced-motion unanimity, T-shirt decks and repeated freehand items. Confirm no replay changes first-flip metrics.
- [x] Run the [full smoke test](DEPLOYMENT.md#smoke-test) locally. Inspect copied text and summary recovery. Grow history over many rounds and measure snapshot size and render cost without dropping earlier attempts.


**P11–P13 evidence.** Vitest covered the worked 13-point, 50% first-flip example, confirmations, stale actions, safe links, import boundaries and 500 attempts with a bounded active snapshot. Playwright covered corrected CSV, duplicate click, cancellation, paste, two host tabs, selection, re-vote, replacement estimate, summary refresh, clipboard contents and closure. Inspected synthetic wrap-up against the reference. Keep physical readability, peak import browser checks and long history render cost open.

## P14 — Discussion timer, sound and agreement

Requires P13 for the complete discussion loop. Finish with optional cues that never advance the round.

### A · Authoritative timer

- [x] Define timer duration input, running deadline, paused remainder and reset state. Validate sensible bounds and document the selected default. Restrict start, pause and reset to the facilitator.
- [x] Use the shared server clock. Include timer state in snapshots, handle delayed wake-ups exactly once and cancel stale callbacks. Separate timer expiry from room expiry and reveal.
- [x] Test pause near zero, repeated starts, reset, host disconnection, reconnect and simultaneous reveal. Confirm active timer ticks never extend idle lifetime.

### B · Host cues and controls

- [x] Place compact timer controls away from reveal actions. Use tabular digits and an accessible expiry signal on host and controllers. Avoid announcing every tick.
- [x] Add brief original or appropriately licensed local deal, reveal and agreement sounds. Document source and permission. Initialise sound from a user gesture and handle unavailable audio quietly.
- [x] Keep controllers silent. Provide a visible, keyboard-operable host mute throughout the session. Preserve the choice through screen changes and prevent late playback after mute.
- [x] Trigger a short light and confetti celebration only for qualifying ordinary-card unanimity. Use an attempt identifier to prevent replay on refresh or reconnect. Keep discussion controls usable.
- [x] Provide static agreement and timer cues under reduced motion. Ensure neither sound availability nor visual effects participate in state or consensus calculations.

### C · Cue verification

- [x] Compare identical, split, utility, single and abstaining ballots. Verify one qualifying celebration, correct result text and no repeated sound after recovery.
- [x] Exercise mute, reduced motion, suspended audio, hidden tab and quick re-vote. Check cleanup of timers, audio and animation resources on room closure.
- [x] Verify the discussion timer never triggers a reveal, changes estimates or overwrites the countdown. Confirm spectator and player attempts to control it are rejected.


**P14 checkpoint.** 41 Vitest checks passed with controlled deadlines, including simultaneous reveal, host absence and timer permission checks. Chrome verified expiry without reveal, unanimous results, mute across refresh, no confetti replay and a fresh vote. Audio playback and resource checks remain open.

**Role and cue retest.** Direct commands verified permissions and activity across roles, pending roles after cancellation, entry during a cancelled countdown and concurrent manual, automatic and disconnect triggers. Chrome with a Web Audio test double verified deal, agreement and ordinary reveal triggers, one confetti burst, hidden and suspended suppression, unmute from a gesture, re-vote and audio cleanup. Listening on actual speaker hardware remains unverified.

## P15 — Room reactions and targeted throws

Requires P7 and P10. Finish with bounded cosmetic interactions for players and spectators.

### A · Event rules

- [x] Define a small fixed set of original reactions, a seated target or whole-table destination and a unique event ID. Validate membership, valid targets and current room instance.
- [x] Enforce per-sender frequency and room-wide overlap limits. Test bursts, duplicate IDs, a target leaving mid-flight and rejected events. Count only newly accepted reactions as deliberate activity.
- [x] Keep effects out of authoritative voting state, history and reconnect snapshots. Send short-lived events without private picks. Do not replay missed effects.

### B · Interaction and animation

- [x] Add thumb-reachable reaction and target controls above the private hand and in the spectator view. Offer accessible names, keyboard navigation, cancellation and rate-limit feedback.
- [x] Make it clear who or what will receive the reaction. Use seat IDs so roster changes or a reused name cannot redirect a throw to a fresh joiner.
- [x] Animate a short arc toward the correct seat or table, bounce on contact and release resources promptly. Share projected positions with the renderer. Keep trajectories clear of key controls.
- [x] Bound simultaneous props and reduce or suppress distracting effects during reveal. Keep votes, labels and results readable. Use brief static equivalents for fallback and reduced motion.
- [x] Keep basic reactions functional without adding a physics framework unless a measured requirement justifies one. Ensure controller animations stop at rest.

### C · Interaction verification

- [x] Exercise a player, spectator and removed participant with targeted and room-wide events. Verify available targets, no duplicate playback and no reaction access after removal.
- [x] Send concurrent synthetic reactions with 12 and 50 participants. Observe frame time, object counts, vote responsiveness and resource release on navigation.
- [x] Run a full estimation cycle with timer, throws, celebration and mute. Recheck privacy, reveal ordering, first-flip metrics and summary text with effects disabled.


**P15 checkpoint.** 42 tests passed. Real socket checks covered player and spectator sends, duplicate IDs, removed seats, same-name replacement and throttled bursts. Chrome checked a reduced-motion targeted throw with audio unavailable, timer running, muted unanimity and 100% first-flip consensus. Large-room timing and normal-motion inspection remain open.

## P16 — Product-wide visual and accessibility review

Requires complete P1–P15 flows for sign-off. Start independent checks on finished screens earlier. Fix and retest defects.

### A · Reference comparison

- [x] Build reproducible synthetic states for all six [reference screens](DESIGN.md#high-fidelity-references). Compare screenshot composition and corresponding HTML details. Record differences and fix the most visible discrepancies.
- [x] Check typography, local font loading, material colours, action hierarchy, spacing and exact [control labels](DESIGN.md#voice-and-controls). Preserve product calculations over illustrative sample content.
- [x] Capture the same room before and after reveal across host and controllers. Verify legibility at each [acceptance size](DESIGN.md#visual-acceptance), drawer state and seating range. Repeat with long text and large decks.

### B · Inclusive interaction

- [x] Complete create, join, vote, swap, withdraw, reveal, accept, reorder, import, copy, resume and close using only the keyboard. Repair focus order, visible focus, dialog trapping and return focus.
- [x] Inspect accessible names and live regions for vote status, role changes, countdown, results, timer, connection loss and expiry. Check accessible HTML parity with the scene and absence of other players’ hidden values.
- [x] Check contrast, labelled extremes, readable zoom, text wrapping, safe areas and touch target sizes in browser tests. Exercise tablet, small phone and controller desktop layouts.
- [ ] Verify physical safe areas, touch comfort and on-screen keyboard overlap on a real phone.
- [x] Test reduced motion, mute, missing WebGL, context loss, unavailable clipboard and rejected storage. Fix any path that loses a session unnecessarily or leaves controls inaccessible.
- [x] Inspect empty, loading, error, retry, late arrival, spectator, host-away, expiry warning and room-ended screens. Ensure every recoverable failure has a working next action.

### C · Browser and human evidence

- [x] Run critical flows in supported Chromium, Firefox and WebKit environments. Record versions, skipped coverage, console errors and fixes. Add targeted regression tests for discovered failures.
- [ ] With available hardware, check real phone touch input and screen-reader navigation. Record the actual device and software. Keep automated accessibility results separate from manual use.
- [ ] With an available authorised test group, review through a compressed screen share. Check names, estimates and status with the queue open. Record anonymised observations and retest corrections.

**P16 keyboard and size checks.** In Chrome, keyboard-only entry, voting, withdrawal, swap, CSV import, reorder, reveal, estimate confirmation, copy, resume and close passed. axe-core scanned six views for WCAG A/AA rules. The timer’s visible value was missing from its accessible name and the retest passed after correction. Tested missing scene, 1024 × 768 tablet host, 320 × 568 hand, 100 issues, 240-character title, 2,000-character details, 40-character name, 64 custom labels of 32 characters plus utilities, long-label reveal, 100-item summary and Escape returning focus to Queue. Human checks remain open.

**P16 engine matrix.** Local Chrome 159.0.8154.113 on macOS 13.7.8 and Playwright 1.66.1 Linux Firefox 162.0.1 and WebKit 27.2. Native Playwright Firefox installation was unsupported on this Mac. Used the matching local Playwright Noble container for Firefox and WebKit. Both passed all ten shell, freehand, settings and facilitation tests after the early-wake fix (server revision 0d08698). Clipboard permission automation was Chromium-only. The Linux subset excludes hardware WebGL/context loss, platform clipboard reads, issue editing and process management. No Safari or physical device claims.

**P7, P8, P15 and P16 browser follow-up.** See the [visual and privacy review](VERIFICATION.md#visual-review). The 3D seating sweep checked 0–5, 10, 11, 20, 21, 50 and 51 players at all three desktop sizes with both drawer states. The targeted star landed within one CSS pixel of the intended card anchor and disappeared. Host and hand captures before and after reveal showed the same public outcome and no early disclosure. A long-name test exposed overlapping labels with the queue open. Staggering card depth, keeping name endings visible and moving High and Low inside the card cleared the overlap check for 10, 12, 19 and 20 seats in both renderers. Keyboard-only review and automated accessibility scans passed after correcting the controller's summary announcement. Physical keyboard occlusion, thumb reach and assistive technology still need human review.

## P17 — Performance, privacy and operational resilience

Requires P13 for long histories and P15 for peak effects. Finish with measured limits, recovery evidence and a tested operator procedure.

### A · Performance measurements

- [ ] Record named laptop and phone models, browser versions, resolution, quality settings and screen-sharing conditions against the [quality targets](PRODUCT.md#quality-targets). Separate actual hardware from emulation.
- [x] Check the journey from unprotected QR scan to usable hand against the [joining target](PRODUCT.md#quality-targets). Record repeat runs, cold asset requests, local tap feedback and acknowledgement delays. Check the idle controller has no continuous render loop.
- [x] Measure host frame times while dealing, revealing, reacting and resizing with 5–12 players. Compare normal and reduced effects against the product targets. Record actual results and repeat after tuning.
- [x] Exercise 50 participants in one room, spectator mixes and a compact layout above 50. Check progress, roster scrolling, command latency and allocations. Treat performance beyond 50 as unverified.

### B · Reliability and live ownership

- [x] Use a repeatable local TypeScript harness for simultaneous rooms, long queues, repeated reveals, tab churn and reconnection bursts. Measure snapshot size, memory, event-loop delays and cleanup after expiry.
- [x] Address measured bottlenecks first. Recheck rendering resolution, object reuse, unnecessary broadcasts and retained listeners. Preserve every accepted attempt and private projection. Repeat the same scenario after each fix.
- [x] Verify length, size and rate limits at and beyond documented values, including normal office-network bursts. Ensure rejected inputs cannot partially mutate room state or extend idle lifetime.
- [x] Implement the [operator-only check](DEPLOYMENT.md#release-identity-and-active-rooms) against the live process. Verify counts for empty, connected, fully disconnected, closed and expired rooms. Keep the check off public routes.
- [x] Handle termination by stopping admission, signalling clients, closing sockets and HTTP, then cancelling scheduled work. Test graceful stop and forced local process loss with active sessions. Document verified inspection and shutdown commands.

### C · Privacy and recovery audit

- [x] Review real synthetic traffic across roles, failed commands, snapshots and reconnects. Check invitations, logs, errors, public endpoints, clipboard, URL history and storage against the [privacy policy](PRODUCT.md#privacy-recovery-and-expiry).
- [x] Recheck overlapping credentials, code reuse, stale actions, conflicting host tabs and deadlines under load. Verify no promotion or accidental seat transfer. Fix and add regressions for failures.
- [ ] With available teams validate the compact layout and idle warning window. Record actual feedback separately from clock-driven tests. Retain product defaults pending a documented change.

**P17 operational evidence.** On the MacBookPro14,3 running macOS 13.7.8, 49 Vitest cases passed. Chrome 159.0.8154.113 with the built UI checked SIGTERM and SIGKILL replacement with active tabs, stale credential cleanup and silent application output. The local counts CLI and IPC tests covered disconnected rooms, closure, expiry and shutdown admission. An initial exit-output assertion included Node’s colour flag warning. Removed the conflicting test flag and reran both paths successfully.

**P17 synthetic load.** Three rooms of 12, 50 and 50 participants including 15 spectators, 100 issues each, extra tabs, reaction bursts and four reveals per room. The loopback harness checked all 388 accepted picks, first through fourth attempts and expiry from 115 bindings to zero. Coalescing recipient views within one poll cycle reduced aggregate JSON bytes from 152,771,915 to 41,778,039 and median/p95 acknowledgement latency from 826/1,727 ms to 339/504 ms. Event-loop p99 fell from 706 to 193 ms. Both runs peaked at 29 MiB sampled heap including synthetic clients, with a 72,459-byte largest view. Measurements include concurrent browser testing and forced garbage collection. These figures are local comparisons only.

**Release rehearsal.** Chrome passed the combined freehand and issue flow, 13 points and 50% first-flip consensus, and a protected room with five isolated controllers, removal, rejoining, imported issues, operator mute, timer, spectator reaction, automatic reveal, re-vote, acceptance, summary and closure. A separate browser exercise denied WebGL, advanced the clock, renewed from a spectator, refreshed a voter and checked the expired state for everyone. The [performance record](VERIFICATION.md) includes measured misses. Manual screen-reader, physical phone and team validation remain open.

**P17 input and numeric checks.** All 54 unit and integration tests passed, including the exact 60,000-byte issue batch, 64 KiB socket boundary, 100 rows, maximum individual fields, rate windows, 64-card decks and timer bounds. A decimal midpoint of 0.3 and 0.4 previously suggested 0.3. Decimal cards now use a common integer scale for comparison, duplicate validation, summation and upward ties. Verified both signs, non-ties just above and below the midpoint, and distinct integer labels beyond the safe integer range. Raw labels remain strings. Projected averages and totals remain JSON numbers with normal floating-point display limits.

**Follow-up evidence.** Chrome passed delayed creation, duplicate-click joins, slow swaps, countdown changes and re-voting in `latency.spec.ts`. `positions.spec.ts` forced a failed scene load, removed a voter during countdown, checked focus and stable positions, admitted a replacement on re-vote and verified two ½ votes averaged 0.5. In `history.spec.ts` a recovered 500-attempt summary expanded every result. The active view was 1,051 bytes, summary 45,400 bytes, local load 524 ms and expansion 400 ms. A separate real-clock soak warned at 1,500.12 s and expired at 1,800.096 s, leaving zero rooms and connections. That soak began before the later early-wake fix.

**Concurrent commands.** The extended load script held two host tabs per room and 118 active connections. Across 388 accepted votes, median acknowledgement took 96 ms and p95 took 184 ms on loopback. Pairs of simultaneous reveal and re-vote commands produced one transition each. All 388 additional deadline picks failed, no stale estimate appeared, and old host and participant credentials failed after code reuse. Peak sampled heap was 30 MiB and all bindings and rooms were released. Timing varies with machine load.

**P17 roster and P18 coverage.** Chrome scrolled to the final participant at both 50 and 51 seats at 1280 × 720. The mixed-role socket runs are recorded above. No performance claim beyond 50. The [product checks](VERIFICATION.md#product-checks-by-priority) map each group to evidence. Earlier implementation commits span 9576397 through 62d1800. Further load, operator and long-history checks landed in 30159bd, aaa9385 and d6de178. Physical, operator and release checks remain separate.

**Final layout and entry fixes.** Commits e6d2e8c and 2d48cc2 passed the focused Chrome checks. A new code entered during a slow lookup now loads its own password prompt. The active QR panel sits beside the roster on desktop and above it on narrow hosts. The 21-seat layout retained an empty slot after a departure at countdown and changed layout on re-vote. Long-name checks measured card and label separation for both HTML and 3D. The [repeat profile](VERIFICATION.md#repeat-with-shared-card-resources) still shows frame stalls. The limited phone, screen-share and team evidence remains open.

**P16 and P18 follow-up.** The clean archive at a4fcb38 passed all 54 unit/integration and 30 Chrome production checks plus three Docker smoke tests. The first clean formatting check required a second pass over the new compact-seat test. Docker needed a startup readiness wait. The development suite initially passed 27 of 30 after a large clock interruption and CPU throttling. The three affected cases passed on a fresh archive with extra overall test time for issue editing. An additional instrumented run exposed severe draw stalls. See [the comparison](VERIFICATION.md#slow-rendering-and-recovery). Firefox passed 10 of 10. WebKit passed 9 of 10 before the transient heart disappeared between two assertions. After a3d0288 both WebKit facilitation scenarios passed with the target and animation observed together at insertion.

**P8 and P17 fixes at 50207bc.** Seven focused Chrome checks passed. A 204-image review identified crowded label collisions and wrapped cards spilling between rows. The final 54 custom-deck captures with 5, 20 and 50 seats showed no overflow, clipping or overlap in the measured bounds. Checked the new compact layout and the graphics fallback, including a simulated driver stall. The original height issue also has a 25-seat regression. A second instrumented protected-room run showed four votes and both expected reveals on the host. See [large-room captures](VERIFICATION.md#long-labels-and-large-groups).

## P18 — Release candidate and final verification

Requires the full product for release sign-off. Local release preparation can proceed without production access.

### A · Close implementation gaps

- [x] Reconcile each preceding priority with Git history and evidence. For every applicable [product requirement](PRODUCT.md#v1-priorities), identify a passing test or recorded check. Reopen missing or regressed work.
- [x] Fix outstanding privacy, lost-vote, recovery, incorrect-result and blocked-flow defects first. Follow with accessibility, visual and performance defects. Add a focused regression for each fix and rerun affected flows.
- [x] Rehearse a clean checkout using the README alone. Correct prerequisites, commands, local URLs, supported browser notes and troubleshooting. Check internal links and reconcile implemented limits, deployment paths and environment variables.

### B · Production verification

- [x] Run frozen install, formatting check, lint and boundaries, typecheck, unit and integration tests, build and Playwright. Investigate flakes and rerun failures. Record skipped checks explicitly.
- [x] Commit verified fixes and identify the exact clean revision. Follow [preflight](DEPLOYMENT.md#preflight-for-every-release) using that revision. If code changes, rebuild and repeat affected checks before reporting a candidate.
- [x] Verify non-root runtime, health body and revision header, HTML and asset caching, direct routing, socket upgrades, shutdown and exclusion of local references, secrets and development output.
- [x] Run local freehand and [full release smoke tests](DEPLOYMENT.md#smoke-test). Add a protected-room rehearsal with a spectator, imported issues, automatic reveal, re-vote, final estimate, export and closure.
- [ ] Repeat the phone join and vote on a trusted LAN when available. Record the device, scan time and outcome independently of local QR decoding. Keep missing physical evidence open.

### C · Release handoff

- [ ] Confirm branch, reviewed SHA, intended Dokku target and whether this is the first release. Identify the last verified release where available. Prepare the operator count check, session-loss warning and [rollback procedure](DEPLOYMENT.md#later-releases-and-rollback).
- [x] Review release status by category below. Give reproducible local review steps, tested environments, known limitations, unfinished work and the next concrete action. Record exactly which commit the tested image contains, even if later documentation commits exist.
- [x] Record the authorisation status and hand off the release candidate. Follow the separate checklist below only for authorised operations. Keep production verification open until exercised.

### Local release handoff

**Reviewed image** — `storypointer:preflight` was built from a clean archive of `8a3aa88c165009ff7a47c72b656bd8e442c7c9dc` on `master`. The subsequent evidence update only changes documentation. Start with the [local review steps](../README.md#local-setup) and [verification record](VERIFICATION.md). Use `pnpm dev` at http://127.0.0.1:5187/ or `pnpm build` and `pnpm start` at http://127.0.0.1:3000/. The longest walkthrough starts with two private hands, then re-votes, imports issues, confirms an estimate and checks the summary before closing.

**P18 A–B** — The frozen install, format check, lint, package boundaries, type checks, 54 unit and integration tests, production build, three Docker smoke tests and 33 Chrome tests in each serving mode passed. Firefox and WebKit each passed their ten-case Linux subset. The final browser runs used a longer overall test allowance and one available retry. No retries were needed. The previous 32-case suites on aca851a also passed. The last application change fixed the short-screen safe-area override and added a touch and zoom regression. See [browser and container results](VERIFICATION.md#release-candidate).

**P18 C** — No deployment or Dokku configuration change was authorised or performed. The intended target is `dokku@apps-origin.danireson.com:storypointer`, deploy branch `master`, public hostname `storypointer.apps.danireson.com`. Only `origin` was configured. Whether this is a first deployment and the last verified public revision are unknown. The local image is not evidence of a live release.

**Next checks** — On a trusted LAN, scan the QR code with a named phone, time the join, vote, swap, rotate and refresh. Check keyboard occlusion, screen reader, safe areas and thumb reach. With an authorised group, check [screen sharing and performance](VERIFICATION.md#validation-still-needed), the compact roster and idle warnings. Normal-motion software rendering missed its target.

Before any authorised replacement confirm the live revision, target and previous healthy release. Run the [operator check](DEPLOYMENT.md#release-identity-and-active-rooms) in the existing web container. Replacing the process loses all active rooms. Wait for facilitators to copy their results and close the rooms, then recheck zero counts. Follow the [deployment and rollback guide](DEPLOYMENT.md#later-releases-and-rollback) and verify public HTTPS, revision, WSS and the full smoke test before marking any public outcome complete.

## Release status and authorised follow-up

Track each outcome independently and record the evidence for it.

- [x] **Feature complete.** Core, estimation and facilitation flows work end to end. Product behaviour, private payloads, recovery, accessibility and fallback have passing evidence. No known blocking regression remains.
- [ ] **Device and team validation complete.** Named hardware, real phone joining, screen sharing, large-room and idle-window observations are recorded. Document any targets missed and follow-up work.
- [x] **Local preflight passed.** Exact reviewed revision, clean image, root checks, smoke test, operator procedure and recovery rehearsal are recorded.
- [ ] **Authorised release performed.** Only after explicit authorisation, verify the target and active rooms again. Defer replacement while rooms remain. Follow the [first deployment](DEPLOYMENT.md#first-deployment) or later release guide. Confirm permission for any required configuration changes.
- [ ] **Public verification passed.** Check HTTPS, serving revision, health, assets and WSS through the public domain. Scan the QR on a phone and repeat the full smoke test after deployment or rollback. Record the last good revision only after success.
- [ ] **Release outcome recorded.** If verification fails, identify the live revision, preserve a healthy predecessor and follow the authorised recovery procedure. Record defects, recovery evidence and outstanding checks without exposing user data.
