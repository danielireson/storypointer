import { clamp, mix, smooth } from "./motion.ts";

// Only an observed public reveal can start a flip. An overdue countdown
// holds the backs aloft even if the server takes a while to respond.
export function revealPose(
  remaining: number | null,
  age: number,
  revealed: boolean,
  reduced: boolean,
) {
  const turn = revealed ? (reduced ? 1 : smooth(age / 420)) : 0;
  const watching = remaining !== null && !reduced;
  const running = revealed && Number.isFinite(age) && !reduced;
  const anticipation = watching
    ? smooth(1 - remaining / 3000)
    : running
      ? 1 - smooth((age - 220) / 800)
      : 0;
  const lift = watching ? smooth(1 - remaining / 250) : running ? 1 - smooth(age / 430) : 0;
  const settle = running ? smooth((age - 380) / 220) : revealed ? 1 : 0;
  return {
    turn,
    lean: anticipation,
    lift,
    height: lift * 0.14 + Math.sin(Math.PI * turn) * 0.56 + Math.sin(settle * Math.PI) * 0.028,
    emphasis: settle,
    zoom: 1 + anticipation * 0.033,
    moving: (watching && remaining > 0) || (running && age < 1020),
  };
}

export function followSize(width: number, height: number) {
  let lastW = width,
    lastH = height;
  let start = 0,
    from = height,
    to = height;
  return (w: number, h: number, now: number, animate: boolean) => {
    const current = mix(from, to, smooth((now - start) / 290));
    if (!animate || w !== lastW || Math.abs(h - lastH) > 150) {
      from = to = h;
    } else if (h !== lastH) {
      from = current;
      to = h;
      start = now;
    }
    lastW = w;
    lastH = h;
    return {
      height: mix(from, to, smooth((now - start) / 290)),
      moving: clamp((now - start) / 290) < 1 && from !== to,
    };
  };
}
