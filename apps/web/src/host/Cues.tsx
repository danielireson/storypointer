import { useEffect, useRef, useState } from "react";
import { Clock3, Play, Pause, RotateCcw, Volume2, VolumeX } from "lucide-react";
import type { Live } from "../session/useRoom.ts";
import { Remaining } from "../shared/ui.tsx";
import css from "./cues.module.css";

function sound(context: AudioContext, cue: "deal" | "reveal" | "agreement") {
  if (context.state !== "running" || document.hidden) return;
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * 0.15), context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const t = i / context.sampleRate;
    samples[i] =
      cue === "agreement"
        ? Math.sin(t * 5000) * Math.exp(-22 * t) * 0.09
        : (Math.random() - 0.5) * Math.exp(-(cue === "deal" ? 75 : 36) * t) * 0.19;
  }
  const node = context.createBufferSource();
  node.buffer = buffer;
  node.connect(context.destination);
  node.start();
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
    if (!s.online || old.revision + 1 !== v.revision || v.round !== old.round || document.hidden)
      return;
    if (v.result && !old.result) {
      if (v.result.consensus) set(v.round);
      if (ctx.current && !muted) sound(ctx.current, v.result.consensus ? "agreement" : "reveal");
    } else if (
      !v.result &&
      v.seats.some((p) => p.voted && !old.seats.find((o) => o.id === p.id)?.voted)
    ) {
      if (ctx.current && !muted) sound(ctx.current, "deal");
    }
  }, [s.view, s.online, muted]);
  useEffect(() => {
    if (celebrate === null) return;
    const timeout = setTimeout(() => set(null), 1400);
    return () => clearTimeout(timeout);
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
      {Array.from({ length: 36 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 37) % 100) + "%",
            animationDelay: (i % 5) * 40 + "ms",
            background: ["#1b4d35", "#dfd1bc", "#edb956", "#78b69b"][i % 4],
          }}
        />
      ))}
    </div>
  );
}
export function Mute({ cues }: { cues: ReturnType<typeof useCues> }) {
  return (
    <button onClick={cues.toggle} aria-label={cues.muted ? "Unmute" : "Mute"}>
      {cues.muted ? <VolumeX /> : <Volume2 />}
    </button>
  );
}
export function Timer({ s }: { s: Live }) {
  const timer = s.view.timer;
  const [editing, edit] = useState(false);
  const [seconds, set] = useState(String(timer.duration / 1000));
  const disabled = !s.online || !!s.pending;
  const left = Math.ceil(timer.remaining / 1000);
  return (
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
          <button disabled={disabled}>Set timer</button>
        </form>
      )}
    </div>
  );
}
