# DESIGN.md

## Overview

Design for a host sharing one window over a compressed call. Frame an oval oak and sage table on a bright white studio floor. Keep the surrounding controls quiet so attention follows the people and their cards. Optimise hosting for desktop and the private 2D hand for phones and browser tabs.

## High-fidelity references

The six optional, gitignored exports illustrate composition and hierarchy. Follow this guide for current controls, copy and motion, and [Product](PRODUCT.md) for live data and behaviour. Keep private references out of commits and builds. Record comparison as pending when the exports are unavailable.

| Screen | HTML | What to carry forward |
| --- | --- | --- |
| [Desktop entry](../tmp/references/design/room_creation_join_entry/screen.png) | [Source](../tmp/references/design/room_creation_join_entry/code.html) | Lead with a preview of the populated table. Place deck setup and joining side by side below it. |
| [Mobile entry](../tmp/references/design/mobile_join_entry/screen.png) | [Source](../tmp/references/design/mobile_join_entry/code.html) | Show the room and deck first, then name, optional password and a Participant or Observer choice. |
| [Host table](../tmp/references/design/host_table_planning_poker/screen.png) | [Source](../tmp/references/design/host_table_planning_poker/code.html) | Arrange seated figures and name tags around the oval. Keep the issue on the felt, the vote count above the table and the flip controls below it. |
| [Private hand](../tmp/references/design/mobile_controller_2d_card_hand/screen.png) | [Source](../tmp/references/design/mobile_controller_2d_card_hand/code.html) | Show the selected card large on sage, with voting cards within thumb reach. |
| [Reveal](../tmp/references/design/vote_reveal_flip_consensus/screen.png) | [Source](../tmp/references/design/vote_reveal_flip_consensus/code.html) | Keep participants in place as cards turn face-up. Ring the high and low votes and group the distribution with the final estimate control. |
| [Session wrap-up](../tmp/references/design/session_summary_history/screen.png) | [Source](../tmp/references/design/session_summary_history/code.html) | Lead with session totals and a copy action, then list expandable rounds with their agreed estimates. |

## Branding and invitations

Center page content vertically when it fits and allow longer pages to scroll from the top. Keep the live table centered between the host toolbar and footer.

Use the shared [three-card logo](../apps/web/src/shared/logo.svg) with **Storypointer** and **Planning poker** beneath the name. Link the entire brand to the homepage without closing the session. Put the logo to the left of the text on desktop hosts and private controllers. Stack it above the text wherever the brand is centered, including entry, join, loading, full-screen notices, summary and mobile hosts. On desktop the host header has three columns.

| Position | Contents |
| --- | --- |
| Left | Wordmark |
| Viewport center | A single line with the session name, voting status and vote count. |
| Right | **Copy join link**, timer and **Queue** without an enclosing panel |

Keep the session name on one line with an ellipsis when necessary. Center the issue title on the felt, clear of the cards. Place the optional link 8px below it without an underline. On the host and private controllers, show at most four complete lines and 120 characters of the title, using an ellipsis for overflow. Keep the full title on hover and truncate long link text. On compact tables put them above the roster within the felt. Show the current accepted estimate with the results.

Keep the session panel and footer centered as the copy label changes or a sidebar opens. Shift wide results left only as far as needed to clear the open queue. At intermediate widths the session panel can move to its own row. Share the join URL through the copy control. Restore its label after 2.5 seconds of success feedback and offer manual selection on clipboard failure. Keep session codes, QR codes and invitation prompts off the table.

Size the issue queue to 32% of the viewport, bounded by 360px and 480px and capped at the viewport width. Keep each title on one line with an ellipsis and expose the full title on hover. Extend the scrollable sidebar from below the header to the bottom edge, without a left border, shadow or slide animation. Reframe the table in the remaining space on desktop. At widths up to 1040px let the sidebar overlay the stage, hide the footer while the queue is open and keep the queue toggle reachable.

Above the footer actions, use one space for **Waiting for participants** while there are no voting seats, **Waiting for a vote** once seated, **Reconnecting…** and **Discussion time is up**. Prioritise connection problems. Clear expiry feedback after three seconds or a view change and never replay it on reload.

## Phone layouts

Place joining ahead of creating a table on narrow screens. On short phones keep both actions in the first viewport with the default entry form. Keep the issue, confirmed pick and deck together. Reserve a fixed height for the private pick at each breakpoint so voting, swapping and withdrawing never move the deck. Use at least 44 CSS pixels per card in both dimensions, including on short screens. Keep bottom controls clear of the device inset.

On host viewports up to 720 CSS pixels wide or 450 pixels tall use the compact roster for every seat count. At widths up to 720px center the wordmark above one row of sharing, timer and queue controls. Below 360px, show the copy icon with its accessible label. Place the manual copy field below the controls. Put the vote beside the name. Keep host actions available and the queue scrollable. Use the larger tabletop layouts below when space permits.

## 3D tabletop

Keep the header and footer usable while the host prepares the table. Show the loading mark in the center and fade in the first rendered frame. On slow devices, keep live votes and issue links available during preparation. Reserve the flat table for rendering failures. Compact layouts open directly.

Use an elevated three-quarter view with gentle perspective. Frame the entire oval and name tags, keeping the nearest seats clear of the controls. Use the pale sage and oak tokens below even where the screenshots appear grey. Keep the white stage bright, with a warm pool of light, soft contact shadows and subtle grain. Keep names and values in focus.

Keep seats stable through reveal and discussion. Anchor readable name labels to seats. Use thin white cards with beveled edges. Keep the emerald backs simple with a single ivory four-point star and rounded print corners. Deal inward from each seat and keep revealed values upright to viewers. Ring and lift tied extremes with visible High and Low labels.

### Art direction

Aim for a handcrafted miniature set that reads clearly even with sound off. Keep randomly assigned figures abstract and gender-neutral. Use rounded hoods, ivory faces with two dot eyes, small mitten hands, articulated sleeves and curved chairs. Vary hood color and shape by seat. Use matte painted surfaces, directional grain on the rim, fine felt texture and soft contact shadows under hands and cards. Antialias the 3D scene and keep HTML labels and card values sharp. Limit tiny detail that shimmers under compression.

Make each deal a single continuous gesture from hand to felt. Let the characters anticipate the shared flip, then return to a quiet pose. Keep the camera steady during discussion. Match movement to public events and give every estimate the same treatment before reveal. The [roadmap](TASKS.md) tracks implementation and acceptance.

| Participants | Layout to verify |
| --- | --- |
| 0 | Leave the table clear. Keep **Copy join link** in the header. |
| 1 | Frame one seat with space for its face-up card and name. |
| 2 | Place seats across the table and frame the pair closely. |
| 3–4 | Space seats evenly around the oval, with opposite pairs for four. Keep the closest labels above the controls. |
| 5–10 | Space figures around the rim as in the host reference. |
| 11–20 | Reduce figure detail and stagger labels. Keep card ownership clear. |
| 21+ | Use a compact scrollable HTML roster. Keep status, values, totals and extremes visible. |

Also use the compact roster on small hosts and for revealed labels longer than three characters. Reduce shadows, effects and pixel density before sacrificing readable text. If 3D is unavailable, use a flat felt oval with HTML cards and labels at the same seat positions. Preserve face-down backs, status, high and low text cues, controls and results. Use the same compact roster at larger sizes. Switch without losing the current session or replaying a reveal.

## Colors

Use the shared [base styles](../apps/web/src/shared/base.css) for interface tokens. Keep the light studio palette consistent across HTML and 3D.

| Use | Colour |
| --- | --- |
| Stage, panels, face-up cards, primary button text | White #FFFFFF |
| Primary button fill and secondary button text in both header and footer | Warm charcoal #2D2B28 |
| Secondary button fill | Warm grey #EFEDE8 |
| Supporting copy | Muted grey #615F59 |
| Links, session name and waiting text | Deep pine #0F3523 |
| Card backs and active details | Forest emerald #1B4D35 |
| Felt and rim | Sage #D7E8DD and oak #DFD1BC |
| High and low | Amber #D97706 with charcoal labels |

## Typography

Use bundled Bricolage Grotesque for display headings and card values, Inter for interface text, and IBM Plex Mono for the wordmark subtitle, timer and tabular vote counts. Keep names and results crisp when canvas resolution falls.

## Layout & Spacing

Use a full-viewport host stage. Start with 16px desktop margins and 4px or 8px spacing increments. Give white control panels subtle borders, soft shadows and rounded corners. Reserve pill shapes for short status and identity labels. Keep touch targets generous on narrow screens.

## Motion & Micro-interaction

Keep ordinary interface transitions near 120ms and animate DOM transforms and opacity. The 3D host follows the public round.

- A new arrival settles into the chair and nods over 480ms. Skip entrances on initial load and reconnect.
- Each figure slides, flicks, places or sweeps a card onto the table. The wrist releases at 190ms in a 620ms gesture. Withdrawal retraces its path and a private swap stays still.
- During the server’s three-second countdown, the camera eases in and the figures lean forward. Allow space for the results over the first 850ms so the camera stays steady when the footer grows. Backs lift over the last 250ms and wait for the public result.
- On that result, all submitted cards turn over 420ms, crossing edge-on together at 210ms. Keep estimates attached to the stock and show the exact results and controls immediately. Land by 600ms and return the camera to rest by 1,020ms.
- Lift and ring the reported extremes. On consensus, use one light pulse with nods or raised hands from 450ms to 1,260ms and confetti at the edges. Clear the overlay by 1,400ms.
- Keep the distribution in the footer. Once the host accepts an estimate and cards have landed, press that value into the felt for 820ms. Leave individual cards legible throughout.
- On re-vote or a new item, remove old values immediately and retrieve neutral backs in under 400ms. A fresh vote can interrupt collection. Restored sessions open in the current state without replaying old motion.

With reduced motion, replace travel, flips, confetti and camera moves with immediate static cues. Keep host deal, reveal, agreement and timer expiry sounds brief and optional. Place **Table sounds** in timer settings and preserve the preference across refreshes in that tab. Keep controllers silent and convey every event visually.

## Voice and controls

Use warm, direct sentence case. Use **Create session**, **Join session**, **Copy join link**, **Reveal cards**, **Re-vote**, **Add issue**, **Accept estimate**, **Copy summary** and **Close session** consistently. Use **Host** for the person running the session, **Participant** for someone voting and **Observer** for someone watching. Use **session** for the activity and **table** for the visual tabletop. Preserve imported issue titles as written.

## Interaction states

- **Landing.** Set “Real-time planning poker” above “for remote teams” as one sentence. Balance space around the borderless, shadow-free preview. Play a silent, inline recording of the actual 3D host table once. Show fictional participants voting in staggered order and revealing together. Use the final frame for reduced motion or video errors. Skip the preview on short phones. Keep WebGL off the landing page.
- **Create.** Align the bottoms of the actions in the equal-height **Host a session** and **Join a session** panels. Keep the editable date, estimation scale, custom values and scale preview visible. Put the unsure card, password and reveal settings under **More options**. Enable creation with valid defaults.
- **Join.** Keep the session code editable and select a prefilled value on focus. Leave the name field blank. Validate the session only on **Join session**. Prompt for a password only when the server requires one and clear it when the code changes. Left-align **Participant** and **Observer** under **Role**. Show the participant name in a white pill on the controller and append the observer role when applicable.
- **Validation.** Place accessible inline alerts below invalid fields with an icon and left-aligned text on pale red. Keep entry messages to one short line without a final period. Clear on correction and retain the name on retry. Use the same alert treatment for import errors.

- **Waiting.** Use **Queue** to open and close the sidebar. Place **New quick vote** and **Add issue** side by side in equal columns at the top of the issue queue. Scroll the queue to the bottom after adding an issue, importing a batch or starting a new quick vote. Highlight the active card and offer move and remove controls on each row. Group **Issue**, **Paste** and **CSV** together at the left of the editor. Explain invalid import rows before submission.
- **Quick votes.** Start with **Quick vote 1**. After reveal, place **New quick vote** beside **Re-vote**. Keep the same card for a re-vote. Append and select a new card for each new quick vote.
- **Voting.** Match the issue and progress across devices. Raise the selected private card and distinguish sending from accepted. Keep the accepted pick visible during a failed swap. Show only the emerald back on the table. Allow tapping the accepted card to withdraw during voting and explain that action in its accessible label.
- **Observing.** Replace the hand with the issue, progress and public results. Show the Observer role and a role switch, with no vote or reveal controls. Explain when a pending switch will apply. Distinguish **Leave session** from simply closing a tab and warn that leaving releases the seat across tabs.
- **Countdown and results.** Show the same remaining time on both screens. Allow swaps but disable tap-to-withdraw. Show excluded arrivals the countdown and “You can vote next round” in place of a picker. After reveal, replace the private picker with results and announce the outcome. Distinguish a suggested estimate from an accepted one.
- **Recovery.** Indicate connection loss, disable unavailable actions and restore the current phase on reconnect. When the host is absent, show “Waiting for the host to return”, keep voting available during voting and disable new reveals. Continue any active countdown under the [roster rules](PRODUCT.md#reveal-precedence).
- **Expiry.** Show a five-minute warning with the remaining time and **Keep session open** on host and controllers. Dismiss it when activity resumes.
- **Full-screen notices.** Center loading and recovery notices. Use a single primary action, **Back to home**, after leaving, removal, closure, expiry or restart. Explain the reason when known. Use **Session has ended** for closure, expiry or restart. Explain that history is unavailable. Only attribute closure to the host when confirmed.
- **Summary.** Open with **View summary**. Keep **Copy summary** and **Resume session** available before closure. Place **Close session** only beside **Resume session** in the summary. Confirm closing and explain that the history will disappear.

### Discussion after reveal

- Place **Ask the team** near the decision controls. Hide the control when fewer than three participants are eligible. Keep the original result visible while collecting. Display a single response count, the threshold and the consequences of moving on. Never mark individual seats.
- On phones, put the question above two columns of touch controls, with the fifth choice spanning both columns. Pair the selected fill with a check, pressed state and text. Keep the last confirmed selection visible during a swap. Give observers and late arrivals a waiting message.
- Publish an accessible row of white cards with exact counts and one question per topic. Wrap on small screens. Keep categories in a consistent order, including minority responses. Animate cards in place once on reveal and use static cards with reduced motion. Never associate a reason with a seat.

## Visual acceptance

Inspect the rendered host at 1920 × 1080, 1366 × 768 and 1280 × 720 with the drawer open and closed. Check the private hand at 320 × 568, 390 × 844 and in a desktop tab. Wrap or scroll long decks so every card remains reachable. Keep the selected card and voting status clear. Verify long names and issue titles, and test 0, 1, 2, 3, 4, 5, 10, 20 and 50 seats. Check tablet hosting and the observer, waiting, offline and ended states.

Compare the same round on host and controller before and after reveal. Check readability through screen sharing. Use keyboard-operable controls, visible focus, labelled values, generous touch targets and text or shape alongside colour. Expose the table roster, progress and results as accessible HTML. Verify reduced motion, mute and the 2D fallback. Record simulated and physical-device evidence separately.
