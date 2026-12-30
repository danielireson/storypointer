import { useState } from "react";
import { prop } from "@storypointer/contracts";
import type { Live } from "../session/useRoom.ts";
import { Prop } from "../shared/Prop.tsx";
import css from "./hand.module.css";
export function Reactions({ s }: { s: Live }) {
  const [target, choose] = useState("");
  const [feedback, set] = useState("");
  const v = s.view;
  const seats = v.seats.filter((p) => !v.result || v.result.votes.some((b) => b.id === p.id));
  const gone = !!target && !seats.some((p) => p.id === target);
  return (
    <section className={css.reactions} aria-label="Reactions">
      <select
        aria-label="Reaction target"
        value={target}
        onChange={(e) => {
          choose(e.target.value);
          set("");
        }}
      >
        <option value="">Whole table</option>
        {gone && (
          <option value={target} disabled>
            Seat left
          </option>
        )}
        {seats.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      {prop.options.map((kind) => (
        <button
          key={kind}
          aria-label={"Send " + kind}
          disabled={gone || !s.online || !!s.pending || v.deadline !== null}
          onClick={async () => {
            set("");
            const result = await s.send({
              type: "react",
              kind,
              target: target || null,
              round: v.round,
            });
            if (result && !result.error) set("Sent " + kind);
          }}
        >
          <Prop kind={kind} />
        </button>
      ))}
      <small role="status">{gone ? "Choose a new target" : feedback}</small>
    </section>
  );
}
