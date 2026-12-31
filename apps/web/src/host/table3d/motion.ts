import { cardRadius, position, type PublicSeat } from "../layout.ts";

export const clamp = (t: number) => Math.max(0, Math.min(1, t));
export const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const duration = 620;
const release = 190;
export const reachAt = (t: number) => smooth(t / release) * (1 - smooth((t - release - 30) / 355));
export type Point = { x: number; y: number; z: number };

// Cosmetic only. Separate streams keep clothing, hand and each landing independent.
export function variation(id: string, channel: string) {
  let hash = 2166136261;
  for (const c of id + ":" + channel) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

export function anchor(seat: PublicSeat, round: number) {
  const n = seat.places;
  const { x, y } = position(seat.slot, n);
  const radius = cardRadius(seat.slot, n);
  const startX = 5.34 * x,
    startZ = 3.78 * y;
  const dx = x * radius * (n > 12 ? 3.55 : 3.04) - startX;
  const dz = y * radius * (n > 12 ? 2.28 : n > 10 ? 2.06 : 1.79) - startZ;
  const yaw = Math.atan2(dx, dz);
  const scale = n > 10 ? 0.74 : 1;
  const cardScale = n > 15 ? 0.59 : n > 10 ? 0.72 : 1;
  const angle = (variation(seat.id, "tilt" + round) - 0.5) * (n > 10 ? 0.16 : 0.46);
  const hand = variation(seat.id, "hand") < 0.32 ? -1 : 1;
  const gestures = ["slide", "flick", "place", "sweep"] as const;
  const gesture = gestures[Math.floor(variation(seat.id, "throw") * gestures.length)]!;
  return {
    startX,
    startZ,
    yaw,
    scale,
    cardScale,
    angle,
    hand,
    gesture,
    distance: Math.hypot(dx, dz),
  };
}
export type Anchor = ReturnType<typeof anchor>;

// Local +Z faces the landing spot. The actor and the card share this wrist
// transform until release, including when the same path runs backwards.
export function wrist(a: Anchor, t: number, side: number): Point {
  const reach = side === a.hand ? reachAt(t) : 0;
  const place = a.gesture === "place",
    sweep = a.gesture === "sweep";
  return {
    x:
      side *
      (0.36 -
        (sweep ? 0.31 : place ? 0.23 : 0.125) * reach +
        (sweep ? 0.125 * Math.sin(Math.PI * reach) : 0)),
    y: 0.145 + (a.gesture === "flick" ? 0.245 : place ? -0.02 : 0.085) * reach,
    z: 0.65 + (place ? 0.39 : sweep ? 0.18 : 0.27) * reach,
  };
}

export function deal(a: Anchor, ms: number) {
  const t = Math.min(release, ms);
  const palm = wrist(a, t, a.hand);
  const extension = 0.43 * a.cardScale;
  const gripX = palm.x * a.scale;
  const gripZ = palm.z * a.scale + extension;
  const travel = clamp((ms - release) / (duration - release));
  const flick = a.gesture === "flick",
    place = a.gesture === "place",
    sweep = a.gesture === "sweep";
  const glide = place ? smooth(travel) : 1 - (1 - travel) ** 2;
  const fall = clamp(travel / (flick ? 0.77 : place ? 0.84 : sweep ? 0.4 : 0.56));
  const airborne = Math.sin(fall * Math.PI);
  const angular = flick ? 0.25 : place ? 0.015 : 0.075;
  const rotation = a.yaw - Math.round(a.yaw / Math.PI) * Math.PI;
  const weight = smooth(fall);
  return {
    x:
      mix(gripX, 0, glide) +
      a.hand * (sweep ? (a.scale < 1 ? -0.12 : -0.32) : angular) * Math.sin(travel * Math.PI),
    y:
      mix(palm.y * a.scale, 0.042, weight) +
      airborne * (flick ? 0.25 : place ? 0.012 : 0.065) +
      0.018 * Math.sin(Math.PI * clamp((travel - 0.78) / 0.22)),
    z: mix(gripZ, a.distance, glide),
    yaw: mix(rotation, a.angle, glide) + a.hand * (sweep ? -0.58 : angular) * airborne,
    roll: airborne * angular * a.hand,
    size: smooth(ms / 95),
  };
}

export type PublicFrame = {
  seats: PublicSeat[];
  round: number;
  instance: string;
  online: boolean;
  revealed: boolean;
  accepted?: string | null;
};
type Movement = { from: number; at: number; direction: 1 | -1 | -1.6 };
function sample(m: Movement, now: number) {
  return clamp((m.from + (now - m.at) * m.direction) / duration) * duration;
}

// This clock receives only public changes. Repeated snapshots (including
// private swaps) cannot restart motion. Initial and restored views snap.
export function createDirector() {
  const moves = new Map<string, Movement>();
  const arrivals = new Map<string, number>();
  let previous: PublicFrame | undefined;
  let flip = -Infinity;
  let stamp = -Infinity;
  function update(next: PublicFrame, now: number, still: boolean) {
    const oldFrame = previous;
    previous = next;
    if (still || !oldFrame?.online || !next.online || oldFrame.instance !== next.instance) {
      arrivals.clear();
      moves.clear();
      flip = stamp = -Infinity;
      return;
    }
    if (oldFrame.round !== next.round) {
      arrivals.clear();
      moves.clear();
      flip = stamp = -Infinity;
    }
    if (
      oldFrame.round === next.round &&
      oldFrame.revealed &&
      next.revealed &&
      next.accepted != null &&
      oldFrame.accepted == null
    )
      stamp = Math.max(now, flip + 600);
    if (next.revealed) {
      arrivals.clear();
      // A last-moment pick keeps its current hand position, then catches
      // up before the common edge-on frame. Drop departing backs.
      for (const id of moves.keys())
        if (!next.seats.some((s) => s.id === id && s.voted)) moves.delete(id);
      if (!oldFrame.revealed && oldFrame.round === next.round) flip = now;
    } else {
      const prior = new Map(oldFrame.seats.map((s) => [s.id, s]));
      const present = new Set(next.seats.map((s) => s.id));
      for (const id of moves.keys()) if (!present.has(id)) moves.delete(id);
      for (const id of arrivals.keys()) if (!present.has(id)) arrivals.delete(id);
      for (const seat of next.seats) {
        const old = prior.get(seat.id);
        if (!seat.online) arrivals.delete(seat.id);
        if (!old && seat.online && !seat.voted && oldFrame.round === next.round)
          arrivals.set(seat.id, now);
        if (!old || old.voted === seat.voted) continue;
        const current = moves.get(seat.id);
        moves.set(seat.id, {
          at: now,
          from: current ? sample(current, now) : old.voted ? duration : 0,
          direction: seat.voted ? 1 : oldFrame.round !== next.round ? -1.6 : -1,
        });
      }
    }
  }
  function elapsed(seat: PublicSeat, now: number) {
    const move = moves.get(seat.id);
    if (!move) return seat.voted ? duration : 0;
    const t = previous?.revealed
      ? mix(sample(move, now), duration, smooth((now - flip) / 185))
      : sample(move, now);
    if (t === (move.direction === 1 ? duration : 0)) moves.delete(seat.id);
    return t;
  }
  return {
    update,
    elapsed,
    arrival(id: string, now: number) {
      const start = arrivals.get(id);
      if (start === undefined) return 1;
      const progress = clamp((now - start) / 480);
      if (progress === 1) arrivals.delete(id);
      return progress;
    },
    stampAge: (now: number) => now - stamp,
    flipAge: (now: number) => now - flip,
    active: (now: number) => moves.size > 0 || arrivals.size > 0 || now - flip < 420,
  };
}
