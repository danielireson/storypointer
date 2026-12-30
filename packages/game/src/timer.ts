export function newTimer() {
  return { duration: 120000, remaining: 120000, end: null as number | null, expired: false };
}
type Timer = ReturnType<typeof newTimer>;
export function control(
  timer: Timer,
  action: "start" | "pause" | "reset",
  now: number,
  seconds?: number,
) {
  if (action === "reset") {
    timer.end = null;
    timer.duration = seconds === undefined ? timer.duration : seconds * 1000;
    timer.remaining = timer.duration;
    timer.expired = false;
    return;
  }
  if (action === "pause") {
    if (timer.end === null) return "denied";
    timer.remaining = Math.max(0, timer.end - now);
    timer.end = null;
    return;
  }
  if (timer.end !== null) return "denied";
  if (seconds !== undefined) {
    timer.duration = seconds * 1000;
    timer.remaining = timer.duration;
  }
  timer.end = now + (timer.remaining || timer.duration);
  timer.expired = false;
}
export function expire(timer: Timer, now: number) {
  if (timer.end === null || timer.end > now) return false;
  timer.remaining = 0;
  timer.end = null;
  timer.expired = true;
  return true;
}
