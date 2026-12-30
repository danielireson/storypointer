# DESIGN.md

## Overview

Storypointer is a multiplayer planning poker tabletop built for synchronous sprint estimation over screen-share. The interface pairs a bright, lightweight white studio canvas with a tactile card table: natural light oak trim, pale sage felt, warm charcoal and deep pine green accents, and crisp white playing cards. The primary Host View frames an unobstructed oval table at the center of a clean white stage for effortless Zoom/Meet legibility, surrounded by lightweight floating HUD controls and a collapsible right-hand issue queue. Companion mobile controllers mirror the same white-and-emerald card craft in a fast, flat 2D hand.

Optimise hosting for desktop. On tablets, allow the drawer to overlay the stage when space is tight and keep reveal controls reachable. On phones prioritise joining and the private controller. Support controllers in desktop tabs too.

## High-fidelity references

Use these six screens as the visual and interaction direction for Storypointer. Start with the screenshot for composition and hierarchy, then inspect the matching HTML for component details. The exports live in `tmp/references/design/` and are gitignored, so the links work locally when the reference folder is present. [Product scope](PRODUCT.md) governs behavior and v1 boundaries.

| Screen | HTML | What to carry forward |
| --- | --- | --- |
| [Desktop entry](../tmp/references/design/room_creation_join_entry/screen.png) | [Source](../tmp/references/design/room_creation_join_entry/code.html) | Lead with a preview of the populated table. Place deck setup and joining side by side below it. |
| [Mobile entry](../tmp/references/design/mobile_join_entry/screen.png) | [Source](../tmp/references/design/mobile_join_entry/code.html) | Show the room and deck first, then name, optional password and a Participant or Observer choice. |
| [Host table](../tmp/references/design/host_table_planning_poker/screen.png) | [Source](../tmp/references/design/host_table_planning_poker/code.html) | Arrange seated figures and name tags around the oval. Keep the issue and vote count above the table and the flip controls below it. |
| [Private hand](../tmp/references/design/mobile_controller_2d_card_hand/screen.png) | [Source](../tmp/references/design/mobile_controller_2d_card_hand/code.html) | Show the selected card large on sage, with voting cards within thumb reach. |
| [Reveal](../tmp/references/design/vote_reveal_flip_consensus/screen.png) | [Source](../tmp/references/design/vote_reveal_flip_consensus/code.html) | Keep participants in place as cards turn face-up. Ring the high and low votes and group the distribution with the final estimate control. |
| [Session wrap-up](../tmp/references/design/session_summary_history/screen.png) | [Source](../tmp/references/design/session_summary_history/code.html) | Lead with session totals and a copy action, then list expandable rounds with their agreed estimates. |

Use this guide for materials, motion and accessibility. Use the screenshots for composition and the HTML for component details. The exports contain illustrative copy, sample calculations and partial decks. Render the full [selected deck](PRODUCT.md#decks), derive [results](PRODUCT.md#results-and-agreement) from live votes and follow the labels below. On desktop, deal the preview cards from their seats in a random order and flip them together once. Show the sample average at reveal. With reduced motion, show the finished result immediately. Use fictional sample data.

If exports are unavailable, work from the written guidance and record visual comparison as pending. Keep private exports out of commits and builds.

## Branding and invitations

Use **Storypointer** with **Planning poker** below it wherever the brand appears. Keep the wordmark text-only. On desktop, keep the host wordmark at the top left. Group **Copy join link** with the timer, **Queue** and **Participants** at the top right without an enclosing panel. Restore the copy label after 2.5 seconds of success feedback. Retain manual selection when clipboard access fails.

Keep the issue panel and footer centered on the viewport as the surrounding controls change width or either sidebar opens. Place each sidebar between the header and footer. Keep the title, voting status and vote count on one line. Truncate long issue titles with an ellipsis and let the host open the title to read the full issue and follow its link. Show the accepted estimate with the results. Center the session name below the panel. Match its type and color to **Waiting for a vote** above the action panel. Show **Reconnecting…** and **Discussion time is up** in that same space, with connection problems taking priority. Show each participant’s name in a white header pill matching the host seat labels. Keep the observer role visible alongside the name.

## Phone layouts

Place joining ahead of creating a table on narrow screens. On short phones keep both actions in the first viewport with the default entry form. Keep the issue, confirmed pick and deck together. Use at least 44 CSS pixels per card in both dimensions, including on short screens. Keep bottom controls clear of the device inset.

On host viewports up to 720 CSS pixels wide or 450 pixels tall use the compact roster for every seat count. At widths up to 720px center the wordmark above one row of sharing, timer, queue and participant controls. Below 360px, show the copy icon with its accessible label. Place the manual copy field below the controls. Put the vote beside the name. Keep the copy button, timer and host actions available, with scrollable sidebars below the header. Keep both sidebar toggles reachable while either sidebar is open. Use the larger tabletop layouts below when space permits.

## 3D tabletop

Use an elevated three-quarter view with gentle perspective. Frame the entire oval and name tags, keeping the nearest seats clear of the controls. Use the pale sage and oak tokens below even where the screenshots appear grey. Keep the white stage bright, with a warm pool of light, soft contact shadows and subtle grain. Keep names and values in focus.

Use simple rounded seated figures with varied clothing and skin tones. Anchor readable labels to seats. Bevel the thin white cards, use emerald patterned backs and keep face values upright to the viewer. Deal from the seat toward the centre. Keep seats stable through reveal and discussion. Ring and slightly raise every extreme, adding high and low text cues. When the queue opens, reframe within the remaining width.

| Participants | Layout to verify |
| --- | --- |
| 0 | Leave the table clear. Keep **Copy join link** in the header. |
| 1 | Frame one seat with space for its face-up card and name. |
| 2 | Place seats across the table and frame the pair closely. |
| 3–4 | Space seats evenly around the oval, with opposite pairs for four. Keep the closest labels above the controls. |
| 5–10 | Space figures around the rim as in the host reference. |
| 11–20 | Reduce figure detail and stagger labels. Keep card ownership clear. |
| 21–50+ | Use compact grouped seats and a scrollable roster with voting status and revealed values. Keep totals and outliers visible. |

Reduce shadows, effects and pixel density before sacrificing readable text. If 3D is unavailable, use a flat felt oval with HTML cards and labels at the same seat positions. Preserve face-down backs, status, high and low text cues, controls and results. Use the same compact roster at larger sizes. Switch without losing the current session or replaying a reveal.

## Colors

The palette pairs **Crisp White** (`#FFFFFF`) and **Pale Sage Felt** (`#D7E8DD`) with **Light Oak** (`#DFD1BC`), **Forest Emerald** (`#1B4D35`), **Warm Charcoal** (`#2D2B28`), and **Deep Pine Green** (`#0F3523`) highlights. The Host View runs in **light mode** so the entire workspace feels airy, playful, and modern while preserving the physicality of a real card table.

- **Primary & Emerald:** Forest emerald anchors primary status indicators, card backs, and active highlights.
- **Secondary & Warm Charcoal:** Warm charcoal (`#2D2B28`) marks primary actions such as Create session and Reveal cards.
- **Tertiary & Deep Pine Green:** Deep pine green (`#0F3523`), darker than the primary emerald, highlights secondary interactive controls.
- **Crisp White Cardstock:** Pure white surfaces (`#FFFFFF`) for floating HUD pills and revealed face-up cards.
- **Status:** Emerald success (`#2E7D4F`) for consensus and voted states; warm amber (`#D97706`) for outliers; crimson (`#BA1A1A`) for destructive or timer-expired states.

```yaml
colors:
  action-primary: "#2D2B28"
  action-secondary: "#0F3523"
  outlier: "#D97706"
  felt-baize: "#D7E8DD"
  felt-highlight: "#EBF4EE"
  oak-rim: "#DFD1BC"
  charcoal: "#2D2B28"
  ivory-card: "#FFFFFF"
  ivory-ink: "#1A1D1B"
  status-success: "#2E7D4F"
  status-warning: "#D97706"
  light:
    primary: "#1B4D35"
    on-primary: "#FFFFFF"
    primary-container: "#E3F1E8"
    on-primary-container: "#143B28"
    secondary: "#2D2B28"
    on-secondary: "#FFFFFF"
    secondary-container: "#EDEBE6"
    on-secondary-container: "#1F1D1B"
    tertiary: "#0F3523"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#D3EBE0"
    on-tertiary-container: "#092417"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FFFFFF"
    on-background: "#1A1D1B"
    surface: "#FFFFFF"
    surface-dim: "#F3F2EE"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#FAF9F6"
    surface-container: "#F3F1EC"
    surface-container-high: "#EAE7E0"
    surface-container-highest: "#E0DDD4"
    on-surface: "#1A1D1B"
    surface-variant: "#E3E7E3"
    on-surface-variant: "#4B544F"
    outline: "#6E756F"
    outline-variant: "#DCD8CF"
    inverse-surface: "#262B28"
    inverse-on-surface: "#F5F7F5"
    inverse-primary: "#A9CFB7"
    shadow: "#000000"
    scrim: "#000000"
```

Use `action-primary` for Create session and Reveal cards, `action-secondary` for secondary controls and `outlier` for both extreme rings. Pair amber rings with charcoal High and Low labels.

## Typography

**Bricolage Grotesque** brings warm, crafted personality to card values, story banners, and display headings. **Inter** handles all HUD labels, participant names, and issue queue rows with crisp legibility over screen-share. **IBM Plex Mono** formats session codes, timers, and tabular vote counts.

```yaml
typography:
  display-lg:
    fontFamily: "Bricolage Grotesque"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: "Bricolage Grotesque"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: "Bricolage Grotesque"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: "Bricolage Grotesque"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.01em
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0em
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0em
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.02em
  mono-md:
    fontFamily: "IBM Plex Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.02em
```

## Layout & Spacing

The Host View uses a full-bleed stage layout (`100vw` / `min-h-screen`) centered on the card table, with floating HUD clusters anchored to a `16px` outer safe margin and separate `320px` right-hand sidebars for issues and participants. Show one at a time without a border, shadow or slide animation. All spacing follows a strict `4px` / `8px` grid so HUD pills, card trays, and queue items align cleanly.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 16px
```

## Elevation & Depth

Depth comes from warm overhead spotlighting on the center of the felt table, paired with soft ambient shadows beneath floating HUD panels and physical cardstock. HUD panels sit at `surface-container-low` / `surface-container` with subtle `1px` borders (`outline-variant`) to separate controls from the table without heavy drop shadows or visual clutter.

## Shapes

Crisp Casino Bevel geometry balances tactile card corners (`16px`) with compact, structured HUD panels (`8px` and `12px`) and pill-shaped status badges (`9999px`).

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion feels physical and responsive: HUD toggles land in `120ms`, cards deal onto the felt with a crisp `240ms` deceleration, and the simultaneous reveal flip unfolds over `420ms`. For DOM transitions animate only `transform` and `opacity`. The 3D scene can move the camera independently. Start flips at the server reveal. Never wait for an animation to finish before accepting the next state.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  card-deal:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0.8, 0.2, 1)
  card-flip:
    duration: 420ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
```

With reduced motion, replace confetti, flips and camera moves with static cues and immediate state changes. Use brief deal, reveal, agreement and timer expiry sounds on the host. Place **Table sounds** in the timer settings and preserve the preference across refreshes in that tab. Show **Discussion time is up** above the host actions. Clear the notice after three seconds or when the view changes. Never replay it on reload. Keep controllers quiet and never rely on audio alone.

## Voice and controls

Use warm, direct sentence case. Use **Create session**, **Join session**, **Copy join link**, **Reveal cards**, **Re-vote**, **Add issue**, **Accept estimate**, **Copy summary** and **Close session** consistently. Use **Host** for the person running the session, **Participant** for someone voting and **Observer** for someone watching. Use **session** for the activity and **table** for the visual tabletop. Preserve imported issue titles as written.

## Interaction states

- **Entry.** Center the wordmark on the landing and join pages. Show the session code only in the editable join field, including when a link prefills it. Select the prefilled code on focus so typing replaces it. Show the table preview without an outer border or shadow. Balance the space above and below the visible seat labels. Group the role buttons on the left under **Role**. Prefill the editable session name with the host’s local date. Give the two side-by-side panels equal height and align their buttons at the bottom. Label the panels **Host a session** and **Join a session**. Keep the session name and estimation scale selector visible, including the card input for a custom deck. Show the scale preview above the options. Place the unsure card setting, password and reveal settings under **More options**. Keep the default create action available without editing settings. Show invalid codes, incorrect passwords and duplicate names directly below the affected field. Use the same inline alert for custom scales and issue imports. Keep entry alerts to one short line without a final period. Pair a small alert icon with left-aligned text on a pale red background. Associate the message with the invalid field and clear it on correction. Preserve the entered name on retry.
- **Waiting.** Keep invitations in the header while waiting for participants. Use **Queue** to open and close the sidebar. Stack **New quick vote** above **Add issue** at the top of the issue queue. Show “No issues in the queue” when the list is empty. Use **Participants** to view or remove people in a separate sidebar. Preserve issue drafts when switching between sidebars. Group **Issue**, **Paste** and **CSV** together at the left of the editor. Explain invalid import rows before submission.
- **Quick votes.** Start with **Quick vote 1**. After reveal, place **New quick vote** beside **Re-vote**. Keep the number for a re-vote and increment it for a new quick vote.
- **Voting.** Match the room badge, issue and progress across devices. Raise the selected private card and distinguish sending from accepted. Keep the accepted pick visible during a failed swap. Show only the emerald back on the table. Allow tapping the accepted card to withdraw during voting and explain that action in its accessible label.
- **Observing.** Replace the hand with the issue, progress and public results. Show the Observer role and a role switch, with no vote or reveal controls. Explain when a pending switch will apply. Distinguish **Leave session** from simply closing a tab and warn that leaving releases the seat across tabs.
- **Countdown and results.** Show the same remaining time on both screens. Allow swaps but disable tap-to-withdraw. Show excluded arrivals the countdown and “You can vote next round” in place of a picker. After reveal, replace the private picker with results and announce the outcome. Distinguish a suggested estimate from an accepted one.
- **Recovery.** Indicate connection loss, disable unavailable actions and restore the current phase on reconnect. When the host is absent, show “Waiting for the host to return”, keep voting available during voting and disable new reveals. Continue any active countdown under the [roster rules](PRODUCT.md#reveal-precedence).
- **Expiry.** Show a five-minute warning with the remaining time and **Keep session open** on host and controllers. Dismiss it when activity resumes.
- **Full-screen notices.** Use a single primary action, **Back to home**, after leaving, removal, closure, expiry or restart. Explain the reason when known. Use **Session has ended** for closure, expiry or restart. Explain that history is unavailable. Only attribute closure to the host when confirmed.
- **Summary.** Open with **View summary**. Center the wordmark alone in the header. Keep **Copy summary** and **Resume session** available before closure. Confirm closing and explain that the history will disappear.

### Discussion after reveal

- Place **Ask the team** near the decision controls. Hide the control when fewer than three participants are eligible. Keep the original result visible while collecting. Display a single response count, the threshold and the consequences of moving on. Never mark individual seats.
- On phones, put the question above two columns of touch controls, with the fifth choice spanning both columns. Pair the selected fill with a check, pressed state and text. Keep the last confirmed selection visible during a swap. Give observers and late arrivals a waiting message.
- Publish an accessible row of white cards with exact counts and one question per topic. Wrap on small screens. Keep categories in a consistent order, including minority responses. Animate cards in place once on reveal and use static cards with reduced motion. Never associate a reason with a seat.

## Visual acceptance

Inspect the rendered host at 1920 × 1080, 1366 × 768 and 1280 × 720 with the drawer open and closed. Check the private hand at 320 × 568, 390 × 844 and in a desktop tab. Wrap or scroll long decks so every card remains reachable. Keep the selected card and voting status clear. Verify long names and issue titles, and test 0, 1, 2, 3, 4, 5, 10, 20 and 50 seats. Check tablet hosting and the observer, waiting, offline and ended states.

Compare the same round on host and controller before and after reveal. Check readability through screen sharing. Use keyboard-operable controls, visible focus, labelled values, generous touch targets and text or shape alongside colour. Expose the table roster, progress and results as accessible HTML. Verify reduced motion, mute and the 2D fallback. Record simulated and physical-device evidence separately.
