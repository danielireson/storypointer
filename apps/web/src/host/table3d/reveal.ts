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
    // Ease into the space above the normal results row and footer gap.
    // Reconcile wrapped or smaller results with the actual measured height.
    reserve: watching ? 78 * smooth((3000 - remaining) / 850) : 0,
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

export function celebration(age: number, live: boolean) {
  const time = live ? age - 450 : Infinity;
  const progress = smooth(time / 750);
  return {
    light: time > 0 && time < 750 ? 0.86 * Math.sin(progress * Math.PI) : 0,
    radius: 0.85 + progress * 0.15,
    cheer: smooth(time / 245) * (1 - smooth((time - 310) / 500)),
    moving: time < 810,
  };
}

export function impression(age: number) {
  return {
    opacity: smooth(age / 95) * (1 - smooth((age - 420) / 400)),
    scale: 1 + 0.18 * (1 - smooth(age / 115)),
    moving: age < 820,
  };
}
