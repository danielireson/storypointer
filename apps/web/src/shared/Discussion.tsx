import { minimumResponses, reasons, type Reason } from "@storypointer/contracts";
import { Check, MessagesSquare } from "lucide-react";
import type { Live } from "../session/useRoom.ts";
import css from "./discussion.module.css";

const topics: Record<Reason, { title: string; question: string }> = {
  scope: { title: "Scope", question: "What work are we including?" },
  dependencies: { title: "Dependencies", question: "What needs to happen first?" },
  risk: { title: "Technical risk", question: "What could invalidate our approach?" },
  testing: { title: "Testing", question: "How will we know it works?" },
  context: { title: "Missing context", question: "What do we need to know?" },
};

export function Discussion({ s }: { s: Live }) {
  const { discussion: d, round, role } = s.view;
  const disabled = !s.online || !!s.pending;
  const control = (action: "open" | "publish" | "cancel") =>
    s.send({ type: "discussion", round, action });
  if (d.state === "unavailable") return null;
  if (d.state === "ready") {
    const enough = d.eligibleCount >= minimumResponses;
    return enough ? (
      <button disabled={disabled} onClick={() => control("open")}>
        <MessagesSquare />
        Ask the table
      </button>
    ) : (
      <small>Ask the table needs {minimumResponses} players</small>
    );
  }
  if (d.state === "published")
    return (
      <section aria-label="Reasons" aria-live="polite" className={css.cards}>
        {d.totals.map(({ reason, count }) => (
          <article key={reason} className={css.card}>
            <div>
              <strong>{topics[reason].title}</strong>
              <b aria-label={count + (count === 1 ? " response" : " responses")}>{count}</b>
            </div>
            <p>{topics[reason].question}</p>
          </article>
        ))}
      </section>
    );
  const count = d.count + (d.count === 1 ? " response" : " responses");
  if (role === "host")
    return (
      <section aria-label="Ask the table" className={"row panel " + css.ask}>
        <div>
          <strong>What should we clarify first?</strong>
          <p role="status">
            {count}
            {d.count < minimumResponses ? " · Need " + minimumResponses + " to reveal" : ""}
          </p>
        </div>
        <div className="row">
          <button
            className="primary"
            disabled={disabled || d.count < minimumResponses}
            onClick={() => control("publish")}
          >
            Reveal reasons
          </button>
          <button disabled={disabled} onClick={() => control("cancel")}>
            Cancel
          </button>
        </div>
        <small>Accepting, re-voting or leaving this round clears private responses.</small>
      </section>
    );
  const pending = s.pending?.type === "reason";
  return (
    <section aria-label="Ask the table" className={"panel " + css.choices}>
      <h2>What should we clarify first?</h2>
      {!d.eligible ? (
        <p role="status">{count} · Waiting for the host to reveal reasons.</p>
      ) : (
        <>
          <p>
            Pick one or skip. Only totals are shared. Others may guess your choice in a small group.
          </p>
          {reasons.map((value) => (
            <button
              key={value}
              disabled={disabled}
              aria-pressed={d.choice === value}
              onClick={() => {
                if (d.choice !== value) void s.send({ type: "reason", round, value });
              }}
            >
              {topics[value].title}
              {d.choice === value && <Check aria-hidden="true" />}
            </button>
          ))}
          <div className="row">
            <small role="status">
              {pending
                ? "Sending…"
                : d.choice
                  ? "Selected · " + topics[d.choice].title
                  : "No selection"}
            </small>
            <button
              disabled={disabled || !d.choice}
              onClick={() => s.send({ type: "reason", round, value: null })}
            >
              Clear choice
            </button>
          </div>
        </>
      )}
    </section>
  );
}
