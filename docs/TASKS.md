# Tasks

## Delivered work

Storypointer v1 supports a complete planning poker session from invitation to agreed estimates.

- **Session setup.** Hosts can start with a date-based name and Fibonacci cards or choose another preset, a custom scale, an unsure card, a password and reveal settings. The homepage shows a recording of the live 3D table.
- **Joining.** Participants and observers can join by link or six-character code. The host can vote privately in a separate tab while sharing the host window. The mobile hand keeps the deck in place as votes change.
- **Voting.** Each session starts with Quick vote 1. Participants can replace or withdraw private picks. Manual and automatic reveals use a shared three-second countdown that still allows last-second votes and swaps.
- **Host table.** Seated figures deal cards face down, turn them together and celebrate consensus. The table highlights high and low estimates and shows the current issue and link. Reduced motion, a flat fallback and a compact roster cover different devices and group sizes.
- **Issue queue.** Hosts can add titles and optional links, preview pasted lists or CSV imports, start quick votes and reorder, revisit or remove items. Re-votes keep the same item and its history.
- **Discussion and agreement.** The team can review distributions, abstentions, agreement and numeric averages. Hosts can run a discussion timer, call another vote or confirm an estimate. Short audio cues accompany table events and timer expiry.
- **Summary.** Hosts can compare the last two attempts, review first-flip consensus and numeric totals, copy a plain-text summary, resume voting or close the session.
- **Recovery and privacy.** The server enforces permissions and deadlines, limits each recipient’s view and restores identities after reconnects. Sessions warn after 25 idle minutes and expire after 30.
- **Running the application.** A single Docker image serves the browser app and live sessions. The repository includes health and active-session checks, automated game and browser tests, and local load and rendering benchmarks.
