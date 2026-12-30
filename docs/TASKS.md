# TASKS.md

This is the ordered roadmap for autonomous sessions. Work from the highest actionable priority within the requested scope and time budget. Keep tasks unchecked until their results are verified. Record blockers and provisional work beside the relevant task, with the evidence needed to resume.

When planning UI work, pair each [product flow](PRODUCT.md) with its [high-fidelity screenshot and HTML](DESIGN.md#high-fidelity-references). Compare the shared table and private hand during the same round, both before and after reveal.

## P1 — Define the product

- [x] Draft the [product specification](PRODUCT.md). It covers the team workflow, round rules, v1 scope, non-goals and [open decisions](PRODUCT.md#open-decisions).

## P2 — Scaffold the application

- [x] Agree the [v1 stack and boundaries](../AGENTS.md#stack-and-boundaries). The four workspace packages, dependency rules, room ownership and verification expectations are documented there.
- [ ] Scaffold the four packages. Verify dependency compatibility, pin Node and pnpm, and commit the root lockfile. Check that forbidden imports fail, including indirect browser imports of server-only code.
- [ ] Verify development proxying, health, WebSocket connections and production asset serving. Run formatting, lint, typecheck, test and build commands from the root. Record verified commands in the [README](../README.md).

## P3 — Play a complete freehand round

- [ ] Implement room creation, joining, private voting, countdown, reveal, results and re-voting with the default deck. Test deadlines, duplicate actions and stale rounds with a controlled clock.
- [ ] Connect the host table and private hand. Exercise one host and two independent controllers in Playwright. Inspect pre-reveal messages and verify the join and controller routes load no 3D code.
- [ ] Verify reconnects, facilitator and player tabs in one browser, host absence, removal, closure, expiry and code reuse. Recheck privacy on recovery.
- [ ] Compare the same round across screens against the [design criteria](DESIGN.md#visual-acceptance), including the 2D fallback. Record device and performance evidence separately.

## P4 — Complete the estimation workflow

- [ ] Add room options, decks, spectators and reveal permissions. Test roster changes during voting and countdown.
- [ ] Add issue entry, import and queue management. Verify attempt history, accepted estimates, summary totals and safe copying.

## P5 — Facilitation and release checks

- [ ] Add the discussion timer, targeted throws, reactions and celebrations. Verify reduced motion, mute and uninterrupted round transitions.
- [ ] Verify the [deployment preflight](DEPLOYMENT.md#preflight-for-every-release) against the production image and record the [quality targets](PRODUCT.md#quality-targets) tested on named hardware.
