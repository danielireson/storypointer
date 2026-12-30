import { useState, useEffect } from "react";
import { Layers, Copy as CopyIcon, Check } from "lucide-react";
import type { Live } from "../session/useRoom.ts";
export function Brand({ sub = "Planning poker" }: { sub?: string }) {
  return (
    <div className="brand">
      <span className="mark">
        <Layers size={21} />
      </span>
      <div>
        Storypointer<small>{sub}</small>
      </div>
    </div>
  );
}
export function Copy({ text, label }: { text: string; label: string }) {
  const [state, set] = useState("");
  return (
    <>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            set("Copied");
          } catch {
            set("manual");
          }
        }}
      >
        {state === "Copied" ? <Check /> : <CopyIcon />}
        {state === "Copied" ? state : label}
      </button>
      {state === "manual" && (
        <textarea aria-label={label} readOnly onFocus={(e) => e.target.select()} value={text} />
      )}
    </>
  );
}

export function Remaining({ end, session }: { end: number; session: Live }) {
  const [, set] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => set((n) => n + 1), 200);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil((end + session.sync.current - Date.now()) / 1000));
  return (
    <span className="mono" aria-live="off">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
    </span>
  );
}
export function Status({ s }: { s: Live }) {
  const { view: v } = s;
  return (
    <div role="status" className="status">
      {!s.online
        ? "Reconnecting…"
        : s.error || (!v.hostPresent ? "Waiting for the host to return" : "")}
      {v.timer.expired && <b>Discussion time is up</b>}
      {v.warning && (
        <button onClick={() => s.send({ type: "keep" })}>
          Keep room open · <Remaining session={s} end={v.expires} />
        </button>
      )}
    </div>
  );
}
export function Progress({ s }: { s: Live }) {
  const v = s.view;
  if (v.phase === "summary")
    return (
      <span role="status" className="pill">
        Summary
      </span>
    );
  const eligible =
    v.result?.votes.map((b) => ({ voted: b.value !== null })) ?? v.seats.filter((p) => p.eligible);
  return (
    <div className="row">
      <span className="visually-hidden" role="status">
        {v.deadline ? "Revealing cards" : v.result ? "Cards revealed" : "Voting open"}
      </span>
      <span className="pill">
        {v.result ? "Revealed" : v.deadline ? <Remaining session={s} end={v.deadline} /> : "Voting"}
      </span>
      {v.role !== "host" && v.timer.end !== null && (
        <span>
          Discussion · <Remaining session={s} end={v.timer.end} />
        </span>
      )}
      <b role="status" className="mono">
        {eligible.filter((p) => p.voted).length} / {eligible.length} voted
      </b>
    </div>
  );
}
export function Results({ s }: { s: Live }) {
  const r = s.view.result;
  if (!r) return null;
  return (
    <section className="results panel row" aria-live="polite">
      {r.consensus && <b className="pill">Everyone agrees</b>}
      {r.mean !== null && (
        <div>
          Average
          <strong>
            {r.mean.toLocaleString("en-GB", { maximumFractionDigits: 2, useGrouping: false })}
          </strong>
        </div>
      )}
      {r.agreement !== null ? (
        <div>
          Agreement<strong>{r.agreement}%</strong>
        </div>
      ) : (
        <b>Let’s discuss</b>
      )}
      <div className="row">
        {r.distribution.map((d) => (
          <span key={d.label} className="pill">
            {d.label} × {d.count}
          </span>
        ))}
      </div>
      {r.votes.some((v) => v.value === null) && (
        <span>
          Abstained:{" "}
          {r.votes
            .filter((v) => v.value === null)
            .map((v) => v.name)
            .join(", ")}
        </span>
      )}
    </section>
  );
}
