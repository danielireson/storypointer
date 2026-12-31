# Product

Storypointer lets teams play planning poker in a browser while talking over Zoom, Meet or another call. It’s free forever. Hearing the first estimate can anchor everyone else. Give each person a private hand and let the whole team see where opinions differ at the same moment. The shared screen should feel like a real card table, even through a compressed video call.

## The first complete round

1. The host creates a session in one click and shares the host window with the call.
2. Two colleagues open the join link, enter their names and join without accounts. The host can play too, using a separate private controller.
3. The session opens on **Quick vote 1**. Use it immediately or select a queued issue. Each participant picks a card on a phone or in another browser tab. A card lands face down beside their seat. They can change it privately.
4. The host reveals. After a shared countdown the cards flip together. The team sees each estimate beside its participant and can invite the highest and lowest voters to explain their thinking.
5. Discuss, vote again if needed, then agree an estimate. Move on to another issue or copy the summary before closing the room.

The shared table is the defining experience. Protect privacy, legibility and uninterrupted discussion when effects compete with them. See the [table design](DESIGN.md#3d-tabletop).

## Rooms and roles

- **Host view.** The desktop window shows only shareable information and host controls. The session code remains available in the join link. Keep the copyable participant link, active issue, queue, voting progress and results available on the host screen. Hosting alone never adds a vote.
- **Host.** Creates the room, manages issues, controls the timer, records estimates and closes the room. Only the host can reveal by default. The optional wider permission lets any connected participant reveal from a controller. It grants no other controls.
- **Participant.** Join via a shared link or manual code. A link opens `/join?session=…` and prefills an editable session code. Enter a display name of 1–40 characters, unique in the room after trimming and ignoring case. Check the session on submission and prompt for a password only if required. Keep the private hand lightweight and entirely 2D. Show the active issue, progress, own pick and role.
- **Observer.** May join directly or switch roles. Show the issue, progress and public results. Exclude observers from seating, voting, reveal controls and calculations.
- **Defaults.** Prefill the session name with the host’s local date and use that date if the field is cleared. Start with no password, Fibonacci, the unsure card enabled and manual reveal. Allow configuration before creation. Session names allow up to 80 characters and passwords up to 128. Keep the deck fixed for the room.

### Presence and departure

Support one participant through to large groups. A host who wants to vote joins separately as a participant. Use a clean `/host` URL. A new host tab opens the most recently hosted session in that profile. Refreshing an existing tab preserves its own session. Only `/join` reads the `session` query parameter. Each host tab authenticated with the same credential shares control. The host is present while any such tab is connected. Controller tabs using the same credential share one seat and accepted pick. Apply commands in server receipt order and synchronise all tabs for that identity.

Disconnecting the last tab for a seat reserves its name and preserves its accepted vote. **Leave session** deliberately gives up the seat across all tabs. The server also supports removal, though the host interface has no removal control. Leaving or being removed releases the name, invalidates the credential and withdraws any unrevealed vote. A former participant can join again under the normal entry rules with a fresh identity. Previously revealed attempts stay intact.

## Decks

| Preset | Cards in order |
| --- | --- |
| Fibonacci | 0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89 |
| Modified Fibonacci | 0, ½, 1, 2, 3, 5, 8, 13, 20, 40, 100 |
| Powers of two | 1, 2, 4, 8, 16, 32, 64 |
| T-shirt sizes | XS, S, M, L, XL |

Custom decks accept 1–64 comma-separated labels of up to 32 characters each in host order. Trim whitespace and reject empty or duplicate values. Reject labels containing ☕. Reserve `?` for the optional unsure card on any deck. Treat ½ as 0.5. A deck is numeric when every ordinary card represents a finite decimal number or ½. Reject equivalent numeric duplicates. Rank numeric cards by value and other decks by listed order.

## Round lifecycle

The server decides every transition. Use the same rules for quick votes and queued issues. The host and controllers follow the same round even if a client misses an animation.

| Phase | Rules |
| --- | --- |
| Voting | Open immediately. Connected participants can join, select or replace a card. Tapping the accepted card again withdraws it. Acknowledge the accepted pick privately. Show everyone else only voting status. Switching to observer withdraws the vote. |
| Countdown | Require at least one accepted vote. Freeze the eligible roster for three seconds. Only that roster can vote or swap before the server deadline. Withdrawal by tapping the selected card is disabled. New arrivals wait for the next round. Defer role changes until then. |
| Revealed | Publish the last accepted pick per voter together. Mark missing votes as abstentions. Reject further votes and stale actions. Keep the result visible during discussion. |
| Next round | Every new round clears picks, applies pending roles and admits waiting participants. Re-vote starts a new round on the same item. A new quick vote has its own history. |
| Summary | The host opens **View summary** to review history, copy available results, resume with a fresh round or close the session. Closing is final. |

### Reveal precedence

1. **Host presence comes first.** While the host is absent, allow voting and finish an existing countdown. Block new countdowns, including participant-initiated and automatic reveals. Never promote another participant. On host return, re-evaluate auto-reveal using the current roster. Reject manual requests received while the host is away.
2. **During voting**, eligible voters are connected participants plus disconnected participants with an accepted vote. Manual reveal remains available to authorised users even with auto-reveal enabled. It requires at least one vote and allows missing votes. Auto-reveal requires at least one vote and a vote from every eligible participant. Re-evaluate after vote changes, joins, departures, role changes, disconnects and reconnects.
3. **During countdown**, a disconnected member of the frozen roster can return and vote before the deadline. An offline non-voter excluded at the start must wait for the next round. Disconnects alone never cancel a countdown. Leaving or removal drops the seat from the roster. If no votes remain, return to voting, lift the roster freeze and admit waiting participants. Apply deferred roles at the next round.
4. **At the deadline**, reveal the remaining roster's accepted votes together. A command received at or after the deadline cannot change that result.

Changing the target or opening the summary during voting requires confirmation to discard any hidden votes. Disable these actions during countdown. After reveal, confirm before moving to a different item or summary without deciding the current attempt. Re-voting on the same item needs no discard confirmation. Keep the revealed attempt in history.

## Results and agreement

- Show a distribution of all submitted labels, including unsure votes. List abstentions separately. For numeric decks average only ordinary votes using full precision and display up to two decimal places.
- Agreement is the largest ordinary card count divided by all submitted votes, including unsure votes. Show the nearest whole percent, reserving 100% for exact unanimity. Celebrate only when at least two voters submitted the same ordinary card with no other submissions. A lone estimate needs no celebration.
- Highlight everyone tied at either extreme when at least two distinct ordinary values occur. Use deck ranking. Exclude unsure votes. With only unsure votes, show the distribution and invite discussion. Omit average, agreement, extremes and suggested estimate. The host can still choose and confirm any ordinary card after discussion.
- Suggest the nearest available numeric card to the mean, breaking ties upwards. Allow the host to choose any ordinary deck card instead. For non-numeric decks omit the mean and require an explicit choice. A final estimate always needs host confirmation.

For example, Fibonacci votes `3, 5, 5, 8, ?` give a mean of 5.25, agreement of 40%, highlights on 3 and 8, and a suggested estimate of 5. With `S, M, M, L`, agreement is 50% and the host chooses the size.

After reveal, the host leads discussion on the team’s call while the results stay visible. The host can use the optional timer, start a re-vote or accept an estimate. Storypointer does not collect explanations for votes.

## Issues and summary

Add a title of up to 500 characters with an optional HTTP or HTTPS link of up to 2,048 characters. Links cannot contain credentials. Long titles are [shortened for display](DESIGN.md#branding-and-invitations) and retained in full for the summary.

Paste one title or URL per line, or import CSV with distinct headers, a required `title` column and optional `url`. Ignore extra columns. Each import accepts up to 100 issues. The source and the encoded batch each have a 60,000-byte limit. Preview errors before adding rows. Treat pasted URLs as links without fetching ticket content. Allow reordering, selecting any issue and revisiting an estimated issue. Retain the last accepted estimate in the queue and summary through re-votes and revisits until a new estimate is accepted. Only mark the current attempt accepted after the host confirms it.

Start the queue with **Quick vote 1**. Append each new quick vote and select it immediately. Show titles without queue position prefixes. Quick vote names stay fixed when their position changes.

The host can remove any card after confirmation. Removing the active card discards private picks and selects the next card, falling back to the previous one or a fresh quick vote if the queue is empty. Block active removal during the reveal countdown. Removing a different card leaves voting untouched. Keep revealed attempts and accepted estimates in the summary. Omit removed items that were never revealed.

Keep every reveal as an attempt, grouped by issue or quick vote. Show expandable distributions, agreed estimates and the number of reveals. For items with at least two reveals, compare the last two distributions side by side in deck order, using a common count scale. Include the submitted vote and abstention counts for each round. Do not infer individual changes from aggregate counts. Sum only the latest accepted estimate per item for numeric decks.

First-flip consensus counts items whose first reveal had at least two submissions, all for the same ordinary card, divided by items with at least one reveal. Use recorded votes regardless of effects, mute or reduced motion. Re-voting never changes the first attempt. Omit unavailable metrics.

Include never-revealed named issues still in the queue in the summary and export as unresolved. Give quick votes stable names such as “Quick vote 1”. Copy a plain-text list of item titles and latest accepted estimates, marking items without an accepted estimate as unresolved. Never copy credentials or voter names.

## Table feel and facilitation

Make each submitted vote visibly belong to its seat. Reveal all submitted values together and preserve a stable view for discussion. Derive character motion and celebration from public state alone. A private swap must look and sound identical to leaving the card alone. Follow [motion and audio guidance](DESIGN.md#motion--micro-interaction).

The host can start, pause and reset a discussion timer. It defaults to two minutes and accepts 1–3,600 whole seconds. The server keeps the deadline across reloads and disconnections. Expiry shows a three-second notice to the group and plays one short chime on the active host after interaction enables Web Audio. Timer expiry never triggers a reveal. Use the browser’s tab or site controls to mute host sounds.

## Privacy, recovery and expiry

- Before reveal, exclude other people's values from every message, including host and reconnect snapshots. Never send host credentials in a join link or shared view. Check membership and permissions on every action.
- Keep opaque room credentials in the respective browser's local storage, separating host and controller identities. Restore the same seat, accepted pick or host controls on refresh. A reused session code confers no previous rights. Invalidate credentials on removal, closure or expiry and clear stale local entries on return.
- If the connection drops during creation or joining, the same tab can recover the first reply using a temporary secret held in memory. On connection changes follow [presence and departure](#presence-and-departure) and [reveal precedence](#reveal-precedence).
- Expire rooms after 30 minutes without deliberate user activity. Start the clock at creation. Reset it on accepted joins, voluntary departures, role changes, voting actions, host actions and **Keep session open**. Heartbeats, automatic reconnects, passive viewing, rendering, scheduled events and duplicate retries do not count. Warn connected users after 25 idle minutes and let any connected member keep the room open. Clear the warning when activity resumes. After expiry or restart, explain that the room ended and offer a fresh start.
- Hold rooms, issues, votes and history in one server process in memory. Keep ticket content, names, votes, passwords and credentials out of persistent application storage and logs. Browser credentials and an explicit user copy of the summary are the intended exceptions.

## Quality targets

Validate these initial targets on named hardware and record actual results. Check the [visual acceptance criteria](DESIGN.md#visual-acceptance) alongside them.

- Aim for joining within 15 seconds of opening an unprotected join link. Give immediate local tap feedback and distinguish pending from accepted votes.
- Optimise for 5–12 participants. Use a compact roster above 20 seats. Test up to 50 participants per room and treat performance beyond that as unverified. Avoid an arbitrary product cap.
- Target 60 FPS on a typical screen-sharing laptop and 30 FPS with reduced effects on lower-powered hardware. Keep the controller free of continuous rendering and 3D dependencies.
- Serve the browser app and live WebSocket sessions from the [single Dokku instance](DEPLOYMENT.md).

## Outside v1

- Avatar selection, cosmetic inventories, selectable table themes and participant-triggered reactions. The host scene assigns appearances automatically.
- Accounts, sign-up and identity providers. Session passwords and temporary session credentials are supported.
- Database persistence, history across rooms, velocity tracking and asynchronous voting.
- Jira, Linear, Slack and native meeting integrations, built-in voice or video chat and native mobile apps.
