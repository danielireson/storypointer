# Storypointer roadmap

## Next session · The host reveal

**Six-hour session** · 30 December 2026, 17:31:52–23:31:52 UTC. Started at `0686ab0` on master with a clean tree. Begin at P24. Follow the [session and commit rules](../AGENTS.md#autonomous-development). Record the start, deadline and starting revision here at kickoff. Keep the deadline through interruptions. Commit each verified improvement separately. This is local work. Leave deployment and external sharing for separate authorisation.

**Goal.** A silent ten-second recording of six people voting should explain Storypointer. A recognisable miniature person sends each card onto the felt. The whole table anticipates the flip. Every submitted value appears together. A viewer can immediately identify who voted what and which estimates differ. The final frame should be calm enough for a long discussion.

**Scope.** Give the existing host experience a distinctive appearance and physical motion. Preserve the current header, footer, sidebars, entry preview, private hand, controls, voting rules and server deadlines. Do not add features, settings, character selection, themes, participant reactions, routes, protocol messages or persistent state. Use existing public data, Three.js, React Three Fiber and local assets. Keep test controls outside the shipped app.

**Order of work.** Aim to finish P24–P29. Get one convincing hand-to-card gesture and a simultaneous reveal running together early. Spend the largest share on what viewers can see. If time gets tight, cut variants, scenery and P30 first. Reserve the closing stretch for P29 even if an earlier item remains open. If ahead, take P30 in order and rerun affected checks. Leave the last verified version playable.

**Minimum complete sequence.** At six seats, show a character reaching, a card passing cleanly from hand to felt, and six synchronised flips with readable results. Preserve this sequence on the normal 3D path even if secondary decoration has to go. At the halfway point, check the sequence in the browser and prioritise any missing link before adding detail.

## P24 · Establish a repeatable shot

[Baseline evidence](VERIFICATION.md#six-seat-animation-rehearsal). The fixture fixes seat order and samples the first deal. Per-seat variation will use fixed test IDs in the pure motion tests.

- [x] Check Git status, recent commits and the [local baseline](VERIFICATION.md#local-host-baseline). Start from [Host.tsx](../apps/web/src/host/Host.tsx), [Scene.tsx](../apps/web/src/host/table3d/Scene.tsx), [layout.ts](../apps/web/src/host/layout.ts), [host styles](../apps/web/src/host/host.module.css) and [Cues.tsx](../apps/web/src/host/Cues.tsx). Trace a public vote from snapshot to mesh, projected HTML and sound. Record any baseline failures separately.
- [x] Reuse the loopback Socket.IO setup in `e2e/table.spec.ts` or `scripts/measure.ts`. With a real host, seat six synthetic participants at 1280 × 720. Deal in seat order 4, 1, 6, 2, 5, 3 with a short burst in the middle. Use `3, 5, 5, 8, 13, ?` in seat order. Reveal and check a 6.8 mean, 33% agreement, low 3, high 13 and a suggested 8. Re-vote with six 5s, reveal and accept. Verify a single celebration and two attempts on one item. Repeat the same sequence after each visual pass.
- [x] Capture the untouched scene before any card, during a deal, immediately before and after the flip, at consensus and at rest. Use a fixed seed for synthetic variations and an injectable clock for sampling motion in tests. Keep captures local and untracked. A small reusable test fixture is enough. Do not spend the session building an editor.
- [x] Confirm the reference run uses `data-scene="3d"`. Record browser, viewport, rendering backend and any fallback. Check the lazy scene size and the existing benchmark. If the environment lacks WebGL, exercise pure motion tests and fallback first, then try the project's software renderer and record any remaining visual gap.

## P25 · Give each vote a physical origin

[Six-seat captures and motion tests](VERIFICATION.md#seated-figures-and-dealing). Dense viewports remain part of P29.

- [x] Replace the static torso, sphere and hair cap with seated miniature figures. Start with a readable side silhouette, a chair back, rounded shoulders, bent sleeves, hands near the rail, shaped hair and a small face. Check near, side and far seats before adding detail. Hands must clear the rim and heads must clear name labels.
- [x] Build one articulated shoulder, elbow and wrist chain in seat-local coordinates. Aim it along the vector from the seated figure to its actual landing slot. Use the same attachment point for the held card and the start of its flight. Check the handoff frame by frame for a jump, mirrored wrist, backwards throw or penetration through the tabletop.
- [x] Extract only the scene pieces needed for the change under `host/table3d/`. Drive motion from elapsed time and public snapshot differences. Track identity by room instance, round and seat ID. Keep per-frame updates in refs or instance matrices. Start from the current pose when interrupted and stop requesting frames once settled.
- [x] On a live transition from unvoted to voted, lean in, extend the arm, release an emerald back, let the card glide and return the hand to rest. Aim for 500–700ms overall with the final slide taking roughly the current deal duration. Use an arc, small independent yaw, brief edge contact and friction. Keep the back facing viewers throughout. Shorten travel for dense tables.
- [x] Give each seat stable clothing, hair, skin tone and handedness from its opaque ID. Vary at least a slide and a flick. Seed each landing separately. Preserve appearance across refreshes and sidebar changes. Keep trajectories independent of name, estimate, vote changes and discussion answers.
- [x] Test a single deal, concurrent votes, withdrawal, immediate resubmission and a private swap. Withdraw towards the same hand. A private swap leaves the visible card, pose and sound unchanged. No duplicate cards or lingering shadows. An initial snapshot with votes already present renders settled backs.

## P26 · Make the simultaneous reveal the signature shot

- [x] Coordinate the existing scene, camera and projected labels from one timeline. Pass only the necessary public countdown and phase information into the lazy scene. Check the scene memo comparator. Use the same clock as the existing remaining-time display for countdown progress and elapsed frame time for local interpolation.
- [x] During the existing three seconds, ease the camera slightly towards the felt and let seated figures lean in. In the final fraction lift only the backs, soften their shadows and ease out the individual tilt. In the last 250ms, let the light catch the beveled edges as the cards rise. Keep a late valid deal legible. Hold face down if the result is delayed. On cancellation, settle back to voting without a flash.
- [x] At the first live authoritative result, start every submitted flip from one shared timestamp. Aim for a 420ms turn with a common edge-on midpoint, a short landing by 600ms and a steady discussion view by 1,200ms. Use restrained variation in lift and settling. Avoid staggered value disclosure. Abstentions stay empty. Never delay the public result, controls or accessible announcement for animation.
- [x] Attach the visible value to the turning face. Prototype a shared face texture atlas or project the HTML value through the actual card transform. Keep a single visible numeral, crisp at rest and upright from every seat. Never show a reversed face, a floating value at the old anchor or a detached High or Low label. Preserve the accessible HTML roster.
- [x] Smooth the current abrupt camera zoom and reframe when results change the footer height. Project labels from the same camera pose in the same frame. Test a sidebar opening mid-flip. No cropped heads, drifting names or camera movement during discussion.
- [x] Test a late vote, a cancelled countdown, manual and automatic reveal, refresh during countdown, reconnect after reveal and an immediate re-vote. Stop stale motion on a new round, summary, lost context or teardown. On uncertain continuity, render the accepted state directly. No historical flip, cheer or sound.

## P27 · Make a still frame worth sharing

- [x] Follow the [art direction](DESIGN.md#art-direction). Give the oak rim a rounded bevel, directional grain and a recessed seam. Add fine, low-contrast felt texture and a stitched inner line. Ground the table, chairs, wrists and cards with soft contact shadows. Preserve the white stage and pale sage surface.
- [x] Replace the single diamond back with an original two-tone emerald and ivory pattern, fine double border and centered motif. Give the edge a thin paper layer and a narrow travelling highlight as it turns. Check the pattern at actual card size and at half resolution. Reduce detail if it flickers.
- [x] Shape the characters with a broad warm key, soft fill and a restrained edge light. Add distinct hair silhouettes, sleeves, collars and occasional glasses. Prioritise a clear pose over tiny facial detail. Reuse geometry, textures and materials across seats. Keep the existing inexpensive lighting path for slow devices.
- [x] Compare matched stills at 2, 6 and 12 seats. A reviewer should see separate hands and chairs, depth between card and felt and distinct figures without needing a close-up. Fix the weakest camera angle before adding decoration.

## P28 · Resolve the round and reset

- [x] Use the server's existing result flags. On a split, lift and ring all tied extremes after landing. Preserve text labels. Handle all unsure, mixed unsure, one voter, missing votes and non-numeric decks without inventing a ranking or celebration.
- [x] On actual consensus, send one soft light pulse around the rail, add a short coordinated gesture with varied nods or raised hands and refine the existing confetti so it settles quickly. Keep paper clear of faces, names and controls. Respect reduced motion and avoid double celebration between HTML and WebGL.
- [x] Give re-vote and next-item transitions a short collection gesture. Clear old values immediately. Any departing geometry shows only neutral backs and yields to a new pick. Keep seats fixed through countdown and reveal, including gaps after removal.
- [x] Align existing Web Audio cues with release, flip and agreement. Keep one bounded cue for a burst, preserve the timer chime, tab-local mute and silent controllers. Check hidden tabs, reconnects and suspended audio. The scene must communicate equally well in silence.

## P29 · Verify and hand off

- [x] Add deterministic tests for hand release continuity, seat-local endpoints, shared flip midpoint, privacy on swaps, cancelled or interrupted transitions, snap-to-rest recovery and reduced motion. Sample early, midpoint and final frames. Verify no animation invalidates the canvas indefinitely.
- [x] Repeat the P24 sequence with real sockets. Inspect pre-reveal host traffic and the DOM. Check the host with two isolated controllers and a separate controller tab in the host browser. Verify the question mark, accepted zero, tied extremes, re-vote, discussion and summary. Compare names, values, counts and results with the controllers.
- [x] Run the [visual matrix](DESIGN.md#visual-acceptance), including the 20→21 seat boundary, long labels, both sidebars, reduced motion, WebGL denial and context loss during reveal. Check the HTML fallback and compact phone host. Switch reduced motion on mid-deal and verify all cards reach the correct pose without camera movement or confetti. Confirm no scene assets on join or controller routes.
- [x] Run the checks below from the root. Rebuild after source changes. Run the full built browser suite if time permits. If a slow case fails, rerun it alone and record both outcomes. Keep missing evidence explicit.
- [ ] Repeat the [benchmark](VERIFICATION.md#browser-performance) under comparable conditions. Compare phase timings, worst gaps, draw calls where available and lazy bundle size. Inspect resource counts over repeated rounds. Reduce materials, shadows, geometry and density before sacrificing legibility. Preserve automatic fallback and rendering on demand.
- [ ] Review a silent ten-second capture or matched frame sequence. Record the revision, environment, measurements, checks, failures, open items and next priority in [Verification](VERIFICATION.md). Update [Design](DESIGN.md#motion--micro-interaction) with shipped timings. Check off only verified work. Keep recordings, credentials and room data out of Git.

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e table.spec positions.spec graphics.spec round.spec audio.spec
pnpm test:e2e dense.spec limits.spec accessibility.spec mobile.spec recovery.spec discussion.spec settings.spec shell.spec
node --conditions=development scripts/measure.ts
```

## P30 · Stretch work within the same experience

The arrival, gesture variants and acceptance impression are in the host scene. The distribution experiment stopped after the six-seat comparison. Stacks repeated five labels and made the pair of 5s harder to count. Keep the exact totals in the footer and leave the center clear.

- [x] Animate an arriving seat with a chair settling and a small nod. Keep initial load, refresh and temporary disconnects quiet. Add a careful placement and a low sideways throw to the dealing repertoire.
- [x] Prototype physical distribution stacks after reveal. Discard them if they compete with ownership or exact totals. The first comparison ruled out this treatment before further deck variants.
- [x] Try a brief impression in the felt on confirmed acceptance. Use the existing selected value, including zero. Clear it on navigation. Avoid persistent decoration, new prompts or another decision step.

## Remaining checks

These require devices, hardware or authorised participants. Keep them open independently of the local animation session.

- [ ] **P23 · Physical phones.** Repeat the [smoke test](DEPLOYMENT.md#smoke-test) separately on public HTTPS and a trusted LAN. Record revision, device, OS, browser, text size and connection for iOS Safari and Android Chrome. Check link and pasted code, password correction, keyboard, safe areas, rotation, thumb reach, app switching, vote recovery and a phone host operating both sidebars, timer and summary. Measure unprotected join against the [quality targets](PRODUCT.md#quality-targets).
- [ ] **Accessibility.** Check keyboard and screen reader focus, live announcements, large text, zoom and touch targets. Record assistive software and any unreachable actions.
- [ ] **Hardware and calls.** Run the [attended benchmark](VERIFICATION.md#browser-performance) on a named GPU while sharing a window. Check compression, names and extremes with 5–12 participants, sidebars and fallback.
- [ ] **Team validation.** With an authorised group, assess large-room scrolling, observer experience, discussion clarity and the idle warning. Keep performance beyond 50 unverified until measured.

## Delivered work

P1–P18 cover the original application and release. P19–P22 added private discussion, comparison and release checks. P23 delivered automated mobile improvements. See [coverage](VERIFICATION.md#product-checks-by-priority), [mobile evidence](VERIFICATION.md#mobile-verification) and the [last recorded deployment](VERIFICATION.md#discussion-and-mobile-release). The [subsequent local changes](VERIFICATION.md#local-host-baseline) have separate evidence. Earlier checklists and unrelated feature proposals remain available via `git show 6f5103d:docs/TASKS.md`.
