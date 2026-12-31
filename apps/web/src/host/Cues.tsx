import { useEffect, useRef, useState } from "react";
import { Clock3, Play, Pause, RotateCcw } from "lucide-react";
import type { Live } from "../session/useSession.ts";
import { Remaining } from "../shared/ui.tsx";
import css from "./cues.module.css";

function sound(context: AudioContext, cue: "deal" | "reveal" | "agreement" | "timer") {
  if (context.state !== "running" || document.hidden) return;
  const buffer = context.createBuffer(
    1,
    Math.ceil(context.sampleRate * (cue === "timer" ? 0.65 : 0.15)),
    context.sampleRate,
  );
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const t = i / context.sampleRate;
    if (cue === "timer") {
      const envelope = Math.min(1, t * 180) * Math.exp(-8 * t);
      samples[i] =
        0.16 *
        envelope *
        (Math.sin(2 * Math.PI * 880 * t) + 0.3 * Math.sin(2 * Math.PI * 1760 * t));
      continue;
    }
    samples[i] =
      cue === "agreement"
        ? Math.sin(t * 5000) * Math.exp(-22 * t) * 0.09
        : (Math.random() - 0.5) * Math.exp(-(cue === "deal" ? 75 : 36) * t) * 0.19;
  }
  const node = context.createBufferSource();
  node.buffer = buffer;
  node.connect(context.destination);
  // Keep the browser audio clock independent of React and frame rate.
  const delay = cue === "deal" ? 0.19 : cue === "reveal" ? 0.15 : cue === "agreement" ? 0.48 : 0;
  node.start(context.currentTime + delay);
  return node;
}
export function useCues(s: Live) {
  const [muted, mute] = useState(() => {
    try {
      return sessionStorage.getItem("storypointer:muted") === "true";
    } catch {
      return false;
    }
  });
  const [celebrate, set] = useState<number | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const previous = useRef(s.view);
  const connected = useRef(s.online);
  const lastDeal = useRef(-Infinity);
  const pending = useRef<AudioBufferSourceNode | null>(null);
  function cancelCue() {
    pending.current?.stop();
    pending.current = null;
  }
  function enable() {
    if (document.hidden) return;
    try {
      const context = (ctx.current ??= new AudioContext());
      if (context.state === "suspended") void context.resume().catch(() => {});
    } catch {
      /* Visual cues work independently. */
    }
  }
  function stop() {
    const current = ctx.current;
    pending.current = null;
    ctx.current = null;
    if (current) void current.close().catch(() => {});
  }
  useEffect(() => {
    if (muted) return;
    function hide() {
      if (document.hidden) stop();
    }
    document.addEventListener("visibilitychange", hide);
    document.addEventListener("pointerdown", enable);
    document.addEventListener("keydown", enable);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      document.removeEventListener("pointerdown", enable);
      document.removeEventListener("keydown", enable);
      stop();
    };
  }, [muted]);
  useEffect(() => {
    const v = s.view,
      old = previous.current;
    previous.current = v;
    const live = connected.current && s.online && !document.hidden && v.instance === old.instance;
    connected.current = s.online;
    if (!live || v.round !== old.round) {
      cancelCue();
      lastDeal.current = -Infinity;
      set(null);
    }
    if (!live) return;
    // A timer can span several rounds. Only a live running-to-expired transition rings.
    if (old.timer.end !== null && v.timer.expired && ctx.current && !muted)
      sound(ctx.current, "timer");
    if (old.revision + 1 !== v.revision || v.round !== old.round) return;
    if (v.result && !old.result) {
      cancelCue();
      if (v.result.consensus && !matchMedia("(prefers-reduced-motion: reduce)").matches)
        set(v.round);
      if (ctx.current && !muted)
        pending.current = sound(ctx.current, v.result.consensus ? "agreement" : "reveal") ?? null;
    } else if (
      !v.result &&
      v.seats.some((p) => p.voted && !old.seats.find((o) => o.id === p.id)?.voted)
    ) {
      const now = performance.now();
      if (ctx.current && !muted && now - lastDeal.current >= 190) {
        pending.current = sound(ctx.current, "deal") ?? null;
        if (pending.current) lastDeal.current = now;
      }
    }
  }, [s.view, s.online, muted]);
  useEffect(() => {
    if (celebrate === null) return;
    const clear = () => set(null);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const timeout = setTimeout(clear, 1400);
    document.addEventListener("visibilitychange", clear);
    motion.addEventListener("change", clear);
    return () => {
      clearTimeout(timeout);
      document.removeEventListener("visibilitychange", clear);
      motion.removeEventListener("change", clear);
    };
  }, [celebrate]);
  return {
    muted,
    toggle: () => {
      try {
        sessionStorage.setItem("storypointer:muted", String(!muted));
      } catch {}
      if (muted) enable();
      else stop();
      mute(!muted);
    },
    celebrating: celebrate === s.view.round && !!s.view.result,
  };
}
export function Confetti() {
  return (
    <div className={css.confetti} aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => (
        <i
          key={i}
          style={{
            left: (i % 2 ? 89 : 1) + ((i * 17) % 10) + "%",
            animationDelay: 420 + (i % 5) * 36 + "ms",
            background: ["#1b4d35", "#dfd1bc", "#edb956", "#78b69b"][i % 4],
          }}
        />
      ))}
    </div>
  );
}
export function Timer({ s, cues }: { s: Live; cues: ReturnType<typeof useCues> }) {
  const timer = s.view.timer;
  const [editing, edit] = useState(false);
  const [seconds, set] = useState(String(timer.duration / 1000));
  const disabled = !s.online || !!s.pending;
  const left = Math.ceil(timer.remaining / 1000);
  return (
    <div className={css.timer}>
      <div className={css.controls}>
        <button title="Set discussion timer" aria-expanded={editing} onClick={() => edit(!editing)}>
          <span className="visually-hidden">Set discussion timer </span>
          <Clock3 />
          {timer.end !== null ? (
            <Remaining session={s} end={timer.end} />
          ) : (
            <span className="mono">
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </span>
          )}
        </button>
        <button
          disabled={disabled}
          aria-label={timer.end === null ? "Start timer" : "Pause timer"}
          onClick={() => s.send({ type: "timer", action: timer.end === null ? "start" : "pause" })}
        >
          {timer.end === null ? <Play /> : <Pause />}
        </button>
        <button
          disabled={disabled}
          aria-label="Reset timer"
          onClick={() => s.send({ type: "timer", action: "reset" })}
        >
          <RotateCcw />
        </button>
      </div>
      {editing && (
        <form
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              edit(false);
              e.currentTarget.parentElement?.querySelector("button")?.focus();
            }
          }}
          className={"panel stack " + css.settings}
          onSubmit={(e) => {
            e.preventDefault();
            void s.send({ type: "timer", action: "reset", seconds: Number(seconds) });
            edit(false);
          }}
        >
          <label>
            Discussion seconds
            <input
              type="number"
              min={1}
              max={3600}
              required
              value={seconds}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <label className="check">
            <input type="checkbox" checked={!cues.muted} onChange={cues.toggle} />
            Table sounds
          </label>
          <button disabled={disabled}>Set timer</button>
        </form>
      )}
    </div>
  );
}
