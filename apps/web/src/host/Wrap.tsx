import { Comparison } from "./Comparison.tsx";
import { useState } from "react";
import { CircleX, Play } from "lucide-react";
import type { Live } from "../session/useSession.ts";
import { Brand, Copy, Status } from "../shared/ui.tsx";
import { navigate } from "./Queue.tsx";
import css from "./wrap.module.css";
export function Estimate({ s }: { s: Live }) {
  const v = s.view;
  const [choice, set] = useState(v.result?.suggestion ?? "");
  if (!v.result) return null;
  if (v.active.acceptedRound === v.round) return <strong>Accepted · {v.active.accepted}</strong>;
  return (
    <div className="row">
      <label className={css.select}>
        {v.result.suggestion ? "Suggested " + v.result.suggestion : "Choose estimate"}
        <select aria-label="Final estimate" value={choice} onChange={(e) => set(e.target.value)}>
          <option value="">Select</option>
          {v.deck
            .filter((v) => v !== "?")
            .map((value) => (
              <option key={value}>{value}</option>
            ))}
        </select>
      </label>
      <button
        className="primary"
        disabled={!choice || !s.online || !!s.pending}
        onClick={() => s.send({ type: "accept", value: choice, round: v.round })}
      >
        Accept estimate
      </button>
    </div>
  );
}
function CloseSession({ s }: { s: Live }) {
  return (
    <button
      disabled={!s.online || !!s.pending}
      onClick={() =>
        confirm("Close session? All history will disappear.") && s.send({ type: "close" })
      }
    >
      <CircleX aria-hidden="true" /> Close session
    </button>
  );
}
export function Wrap({ s }: { s: Live }) {
  const { summary, title } = s.view;
  if (!summary) return null;
  const { items, consensus, total, text } = summary;
  const reveals = items.reduce((n, i) => n + i.attempts.length, 0);
  return (
    <main className={css.wrap}>
      <header>
        <Brand />
      </header>
      <Status s={s} />
      <div className="stack">
        <h1>{title || "Your session"}</h1>
        <div className={"row " + css.actions}>
          <button disabled={!s.online || !!s.pending} onClick={() => navigate(s, "resume")}>
            <Play aria-hidden="true" /> Resume session
          </button>
          <CloseSession s={s} />
          {text && <Copy text={text} label="Copy summary" />}
        </div>
      </div>
      <section className={css.metrics}>
        {total !== null && (
          <div className="panel row">
            Points<strong>{total}</strong>
          </div>
        )}
        <div className="panel row">
          Reveals<strong>{reveals}</strong>
        </div>
        {consensus !== null && (
          <div className="panel row">
            First-flip consensus<strong>{Math.round(100 * consensus)}%</strong>
          </div>
        )}
      </section>
      <section className="panel stack">
        <h2>Round history</h2>
        {!items.length && <p>No rounds revealed yet. Resume to play a hand.</p>}
        {items.map((item) => (
          <details key={item.id} className="panel">
            <summary>
              <strong>{item.title}</strong> · {item.attempts.length}{" "}
              {item.attempts.length === 1 ? "reveal" : "reveals"}{" "}
              <span className="pill">{item.accepted ?? "Unresolved"}</span>
            </summary>
            <Comparison deck={s.view.deck} item={item} />
            {item.attempts.map((a) => (
              <div className="row" key={a.round}>
                <b>Round {a.round}</b>
                {a.distribution.map((d) => (
                  <span key={d.label}>
                    {d.label} × {d.count}
                  </span>
                ))}
                {a.abstentions > 0 && <small>Abstentions {a.abstentions}</small>}
              </div>
            ))}
          </details>
        ))}
      </section>
      <footer className="row">
        <p>Copy your summary before closing. This session won’t be saved.</p>
      </footer>
    </main>
  );
}
