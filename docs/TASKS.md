# TASKS.md

This is the ordered roadmap for autonomous sessions. Work from the highest actionable priority within the requested scope and time budget. Keep tasks unchecked until their results are verified. Record blockers and provisional work beside the relevant task, with the evidence needed to resume.

When planning UI work, pair each [product flow](PRODUCT.md) with its [high-fidelity screenshot and HTML](DESIGN.md#high-fidelity-references). Compare the shared table and private hand during the same round, both before and after reveal.

## P1 — Product and architecture

- [x] Define the [product](PRODUCT.md), [design](DESIGN.md) and [deployment model](DEPLOYMENT.md). Track remaining validation in [open decisions](PRODUCT.md#open-decisions).
- [x] Agree the [stack and package boundaries](../AGENTS.md#stack-and-boundaries). Keep implementation checks open below.

## P2 — Foundation

- [ ] Scaffold the four workspace packages. Verify dependency compatibility, pin Node and pnpm and commit the root lockfile.
- [ ] Configure typechecking, formatting, lint, Vitest and Playwright. Prove import checks reject indirect browser access to server-only code.
- [ ] Serve a React shell, health endpoint and Socket.IO connection. Verify Vite proxying and production static serving, including the WebSocket path.
- [ ] Build the non-root multi-stage image with a revision header. Verify startup, health, revision, asset caching and exclusions. Record environment variables and verified paths in [Deployment](DEPLOYMENT.md).
- [ ] Run all available root checks and document verified setup, development, test, build and start commands in the [README](../README.md).

## P3 — Room engine

- [ ] Define typed commands, errors, acknowledgements and recipient snapshots. Test input limits, malformed messages and private field exclusion.
- [ ] Implement in-memory rooms, separate credentials, unique names and shared-tab presence. Test simultaneous joins, create and join rate limits and seat ownership.
- [ ] Implement the default deck, pick, swap, withdrawal and frozen countdown roster. Use a controlled clock to test deadline boundaries, departures and late arrivals.
- [ ] Test ordered commands, duplicate retries, stale rounds and attempts to use another role’s permissions.
- [ ] Verify numeric results, abstentions, utility cards, ties, single-player voting and re-vote history against the [product examples](PRODUCT.md#results-and-agreement).

## P4 — First playable freehand round

- [ ] Build desktop entry, room creation, QR invitation, link and manual-code joining. Check field errors and retry behaviour.
- [ ] Connect the accessible 2D host layout and private hand. Check pending swaps, rejected picks, withdrawal, countdown, reveal and re-vote.
- [ ] Run one host and two isolated controllers in Playwright. Inspect pre-reveal payloads and verify the facilitator can play in a separate tab.
- [ ] Restore the host and controller on refresh. Implement room closure and verify that closed credentials fail.
- [ ] Run the local [freehand smoke test](DEPLOYMENT.md#freehand-smoke-test). Record remaining recovery or device checks under P6 and P9.

## P5 — Tabletop experience

- [ ] Add local fonts, shared tokens, fictional entry preview and the procedural host scene. Verify production join and controller paths download no 3D code.
- [ ] Share seat positions with the fallback. Check labels, cards and controls from empty to 50 seats, including tablet and compact layouts.
- [ ] Add deals, simultaneous flips and extreme cues. Compare host and hand before and after reveal. Verify reduced motion and fallback without losing state.

## P6 — Recovery and resilience

- [ ] Verify refresh and reconnect snapshots, shared tabs, host loss and return, voluntary departure, removal, fresh joins and code reuse. Recheck private payloads.
- [ ] Test inactivity warnings, keep-open, expiry, closure and restart with a controlled clock and browser recovery flows.
- [ ] Verify aggregate room counts including disconnected seats, graceful termination and abrupt loss. Document the operator check in [Deployment](DEPLOYMENT.md#release-identity-and-active-rooms).

## P7 — Estimation workflow

- [ ] Implement session settings, passwords, preset and custom decks. Test numeric equivalence, non-numeric ranking and input limits.
- [ ] Add spectators, role switching, wider reveal permissions and auto-reveal. Test [reveal precedence](PRODUCT.md#reveal-precedence), pending roles and host return.
- [ ] Implement issue entry, paste, CSV preview, reordering and selection. Check limits, invalid rows and discard confirmations.
- [ ] Verify final estimates, revisits, re-votes, first-flip consensus, unresolved items, summary copying and resume. Test long histories and snapshot sizes.

## P8 — Facilitation and polish

- [ ] Add timer start, pause, reset and expiry. Prove expiry never triggers reveal.
- [ ] Add targeted throws and room reactions. Test rate limits, overlapping effects and spectator access.
- [ ] Implement celebrations, host sounds and mute. Verify reduced motion, quiet controllers and uninterrupted round transitions.

## P9 — Release readiness

- [ ] Record [visual acceptance](DESIGN.md#visual-acceptance) across host, controller, drawer, fallback and recovery states. Check keyboard use, announcements and screen sharing.
- [ ] Select reference hardware and browsers. Record [quality targets](PRODUCT.md#quality-targets), physical phone joining, frame rates and large-room results separately from simulations. Validate the idle window with teams.
- [ ] Run the full [production image preflight](DEPLOYMENT.md#preflight-for-every-release). Record checks, revision and outstanding gaps. Obtain authorisation before deployment.
- [ ] After an authorised deployment or rollback, verify public health, revision, QR joining and the full [smoke test](DEPLOYMENT.md#smoke-test).
