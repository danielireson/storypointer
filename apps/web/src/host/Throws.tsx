import { useState, useEffect, useRef, type CSSProperties } from "react";
import type { Reaction } from "@storypointer/contracts";
import type { Live } from "../session/useRoom.ts";
import { Prop } from "../shared/Prop.tsx";
import css from "./cues.module.css";
type Effect = Reaction & { x: number; y: number; name: string };
export function Throws({ s }: { s: Live }) {
  const layer = useRef<HTMLDivElement>(null);
  const [active, set] = useState<Effect[]>([]);
  const { effects } = s;
  useEffect(() => {
    const timers = new Map<string, number>();
    function show(e: Reaction) {
      const parent = layer.current?.parentElement;
      if (!parent || timers.size >= 4 || timers.has(e.id)) return;
      const area = parent.getBoundingClientRect();
      const name = e.target
        ? parent.querySelector<HTMLElement>(`[data-seat="${e.target}"] > span`)
        : null;
      if (e.target && !name) return;
      const card = name?.nextElementSibling?.getBoundingClientRect();
      const x = card ? card.left + card.width / 2 - area.left : area.width / 2;
      const y = card ? card.top - area.top - 18 : area.height / 2;
      set((list) => [...list, { ...e, x, y, name: name?.title ?? "Whole table" }]);
      timers.set(
        e.id,
        window.setTimeout(() => {
          timers.delete(e.id);
          set((list) => list.filter((p) => p.id !== e.id));
        }, 1050),
      );
    }
    effects.add(show);
    return () => {
      effects.delete(show);
      timers.forEach((t) => clearTimeout(t));
    };
  }, [effects]);
  return (
    <div className={css.layer} ref={layer} role="status">
      {active.map((e) =>
        e.target && !s.view.seats.some((p) => p.id === e.target) ? null : (
          <span
            data-prop={e.kind}
            key={e.id}
            className={css.throw}
            style={
              { left: e.x, top: e.y, "--dx": -e.x * 0.7 + "px", "--dy": "22cqh" } as CSSProperties
            }
          >
            <Prop kind={e.kind} />
            <small>{e.name}</small>
          </span>
        ),
      )}
    </div>
  );
}
