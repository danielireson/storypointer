import { useState, useEffect, useRef, type ReactNode } from "react";
import { Copy as CopyIcon, Check, CircleAlert } from "lucide-react";
import type { Live } from "../session/useSession.ts";
import logo from "./logo.svg";

export function InlineAlert({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <div role="alert" id={id} className="inline-alert">
      <CircleAlert size={18} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

export function LoadingMark({ message, home = false }: { message: string; home?: boolean }) {
  const mark = <img className="loading-mark" src={logo} alt="" width="64" height="55" />;
  return (
    <div role="status">
      {home ? (
        <a href="/" aria-label="Back to home">
          {mark}
        </a>
      ) : (
        mark
      )}
      <span className="visually-hidden">{message}</span>
    </div>
  );
}

export function Brand() {
  return (
    <a className="brand" href="/" title="Back to home">
      <img src={logo} alt="" width="42" height="36" />
      <span>
        Storypointer<small>Planning poker</small>
      </span>
    </a>
  );
}
export function Copy({ text, label }: { text: string; label: string }) {
  const [state, set] = useState("");
  const caption = state === "Copied" ? state : label;
  const reset = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(reset.current), []);
  return (
    <>
      <button
        aria-label={caption}
        title={caption}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            window.clearTimeout(reset.current);
            set("Copied");
            reset.current = window.setTimeout(() => set(""), 2500);
          } catch {
            window.clearTimeout(reset.current);
            set("manual");
          }
        }}
      >
        {state === "Copied" ? <Check /> : <CopyIcon />}
        <span>{caption}</span>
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
function useTimerNotice(s: Live) {
  const { view, online } = s;
  const { timer, round, phase } = view;
  const previousEnd = useRef(timer.end);
  const [visible, show] = useState(false);
  useEffect(() => {
    const finished = previousEnd.current !== null && timer.expired;
    previousEnd.current = timer.end;
    show(finished && online && phase !== "summary");
    if (!finished) return;
    const timeout = window.setTimeout(() => show(false), 3000);
    return () => window.clearTimeout(timeout);
  }, [timer.end, timer.expired, round, phase, online]);
  return visible;
}

export function Status({ s, waiting = false }: { s: Live; waiting?: boolean }) {
  const { view: v } = s;
  const expired = useTimerNotice(s);
  const notice = !s.online
    ? "Reconnecting…"
    : s.error || (!v.hostPresent ? "Waiting for the host to return" : "");
  const inline = notice && (v.role !== "host" || v.phase === "summary");
  const message =
    notice ||
    (expired
      ? "Discussion time is up"
      : waiting && (
          <span>{v.seats.length ? "Waiting for a vote" : "Waiting for participants"}</span>
        ));
  return (
    <>
      {inline && <InlineAlert>{notice}</InlineAlert>}
      <div role="status" className="status">
        {!inline && message}
        {v.warning && (
          <button onClick={() => s.send({ type: "keep" })}>
            Keep session open · <Remaining session={s} end={v.expires} />
          </button>
        )}
      </div>
    </>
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
