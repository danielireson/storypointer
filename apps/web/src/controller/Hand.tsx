import { Eye, LogOut, Undo2, UserRound } from "lucide-react";
import { Discussion } from "../shared/Discussion.tsx";
import type { Live } from "../session/useSession.ts";
import { Brand, Progress, Results, Status } from "../shared/ui.tsx";
import { issueTitle } from "../shared/text.ts";
import css from "./hand.module.css";
export default function Hand({ s }: { s: Live }) {
  const v = s.view;
  const watching = v.role === "spectator";
  const RoleIcon = v.nextRole ? Undo2 : watching ? UserRound : Eye;
  const self = [...v.seats, ...v.spectators].find((p) => p.id === v.self);
  return (
    <main className={"stack " + css.hand}>
      <header className="row">
        <Brand />
        <span role="status" className={css.name}>
          {self?.name}
          {watching && " · Observer"}
        </span>
      </header>
      <section className={"panel stack " + css.issue}>
        <Progress s={s} />
        <h2 title={v.active.title} aria-label={v.active.title}>
          {issueTitle(v.active.title)}
        </h2>
        {v.active.url && (
          <a href={v.active.url} rel="noreferrer" target="_blank">
            Open link
          </a>
        )}
        {v.active.accepted && <span className="pill">Accepted · {v.active.accepted}</span>}
      </section>
      <Status s={s} />
      <Discussion s={s} />
      {v.phase === "summary" ? (
        <p>The host is reviewing the session summary.</p>
      ) : v.result ? (
        <>
          <Results s={s} />
          <ul className="stack">
            {v.result.votes.map((b) => (
              <li key={b.id} className="row">
                {b.name}
                <strong className="row">
                  {b.value && (b.value === v.result?.high || b.value === v.result?.low) && (
                    <span className={css.extreme}>
                      {b.value === v.result.high ? "High" : "Low"}
                    </span>
                  )}
                  {b.value ?? "Abstained"}
                </strong>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          {watching ? (
            <section className={css.pick}>
              <h2>Observing</h2>
              {v.seats.map((p) => (
                <p key={p.id}>
                  {p.name} · {p.voted ? "Voted" : "Waiting"}
                </p>
              ))}
            </section>
          ) : (
            <section className={css.pick + " " + css.picker} aria-label="Your secret pick">
              <b>Your secret pick</b>
              {v.pick !== null ? (
                <strong data-long={v.pick.length > 3} data-wide={v.pick.length > 12}>
                  {v.pick}
                </strong>
              ) : (
                <h2>{v.canVote ? "Pick a card" : "You can vote next round"}</h2>
              )}
              <span role="status">
                {s.pending?.type === "pick"
                  ? "Sending " + s.pending.value + "…"
                  : s.pending?.type === "withdraw"
                    ? "Withdrawing…"
                    : v.pick
                      ? "Locked in · Tap another to swap"
                      : "Only you can see your pick"}
              </span>
            </section>
          )}
          {v.canVote && (
            <section className={css.deck} aria-label="Your cards">
              {v.deck.map((value) => {
                const chosen = v.pick === value;
                return (
                  <button
                    key={value}
                    data-long={value.length > 3}
                    aria-pressed={chosen}
                    aria-label={(chosen && !v.deadline ? "Withdraw " : "Vote ") + value}
                    disabled={!s.online || !!s.pending || (chosen && !!v.deadline)}
                    onClick={() =>
                      s.send(
                        chosen
                          ? { type: "withdraw", round: v.round }
                          : { type: "pick", round: v.round, value },
                      )
                    }
                  >
                    {value}
                  </button>
                );
              })}
            </section>
          )}
        </>
      )}
      {v.canReveal && (
        <button
          className="primary"
          disabled={!s.online || !!s.pending}
          onClick={() => s.send({ type: "reveal", round: v.round })}
        >
          Reveal cards
        </button>
      )}
      {v.nextRole && (
        <small role="status">
          You’ll be {v.nextRole === "spectator" ? "an observer" : "a participant"} next round.
        </small>
      )}
      <button
        disabled={!s.online || !!s.pending || v.phase === "summary"}
        onClick={() =>
          s.send({ type: "switch", spectator: v.nextRole ? watching : !watching, round: v.round })
        }
      >
        <RoleIcon aria-hidden="true" />
        {v.nextRole
          ? "Cancel role change"
          : watching
            ? "Switch to participant"
            : "Switch to observer"}
      </button>
      <button
        disabled={!s.online}
        onClick={() =>
          confirm("Leave session? This releases your seat across all tabs.") &&
          s.send({ type: "leave" })
        }
      >
        <LogOut aria-hidden="true" /> Leave session
      </button>
    </main>
  );
}
