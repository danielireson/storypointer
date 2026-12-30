import { expect, it } from "vitest";
import { anchor, createDirector, deal, wrist, type PublicFrame } from "./motion.ts";
import { cardRadius, position, type PublicSeat } from "../layout.ts";

function seat(slot: number, places: number, voted = false): PublicSeat {
  return { id: "fixture-" + slot, name: "Ada", online: true, voted, value: null, slot, places };
}
function frame(...seats: PublicSeat[]): PublicFrame {
  return { seats, round: 1, instance: "fixture", online: true, revealed: false };
}

it("holds the rear edge at the wrist and releases continuously from every seat", () => {
  const styles = new Set<string>(),
    sides = new Set<number>();
  for (const n of [1, 2, 6, 12, 20])
    for (let i = 0; i < n; i++) {
      const a = anchor(seat(i, n), 1);
      styles.add(a.gesture);
      sides.add(a.hand);
      for (const time of [95, 150, 190]) {
        const hand = wrist(a, time, a.hand);
        const card = deal(a, time);
        expect(card.x).toBeCloseTo(hand.x * a.scale);
        expect(card.y).toBeCloseTo(hand.y * a.scale);
        expect(card.z - 0.43 * a.cardScale).toBeCloseTo(hand.z * a.scale);
      }
      const last = deal(a, 190),
        first = deal(a, 190.01);
      expect(Math.hypot(first.x - last.x, first.y - last.y, first.z - last.z)).toBeLessThan(0.001);
      const rest = deal(a, 620);
      const { x, y } = position(i, n);
      const radius = cardRadius(i, n);
      expect(a.startX + rest.z * Math.sin(a.yaw)).toBeCloseTo(x * radius * (n > 12 ? 3.55 : 3.04));
      expect(a.startZ + rest.z * Math.cos(a.yaw)).toBeCloseTo(
        y * radius * (n > 12 ? 2.28 : n > 10 ? 2.06 : 1.79),
      );
      expect(rest.size).toBe(1);
      expect(rest.y).toBeCloseTo(0.042);
    }
  expect(styles.size).toBe(4);
  expect(sides.size).toBe(2);
});
it("reverses from the current gesture and ignores swaps without interrupting other deals", () => {
  const director = createDirector();
  const a = seat(0, 2),
    b = seat(1, 2);
  const pick = { ...a, voted: true },
    other = { ...b, voted: true };
  director.update(frame(a, b), 0, false);
  director.update(frame(pick, other), 10, false);
  director.update(frame({ ...pick }, other), 110, false);
  expect(director.elapsed(pick, 310)).toBe(300);
  director.update(frame(a, other), 310, false);
  expect(director.elapsed(a, 310)).toBe(300);
  expect(director.elapsed(a, 410)).toBe(200);
  director.update(frame(pick, other), 410, false);
  expect(director.elapsed(pick, 410)).toBe(200);
  expect(director.elapsed(other, 630)).toBe(620);
  expect(director.elapsed(pick, 830)).toBe(620);
  expect(director.active(831)).toBe(false);
});
it("restores existing votes and immediately settles reduced motion and disconnected seats", () => {
  const d = createDirector(),
    a = seat(0, 1, true),
    empty = { ...a, voted: false };
  d.update(frame(a), 0, false);
  expect(d.elapsed(a, 0)).toBe(620);
  d.update(frame(empty), 1, false);
  expect(d.active(1)).toBe(true);
  d.update(frame(empty), 2, true);
  expect(d.elapsed(empty, 2)).toBe(0);
  d.update({ ...frame(a), online: false }, 3, false);
  d.update(frame(a), 4, false);
  expect(d.active(4)).toBe(false);
  expect(d.elapsed(a, 4)).toBe(620);
});
it("keeps a late pick in hand on the result frame and catches up before halfway", () => {
  const d = createDirector(),
    empty = seat(0, 2),
    pick = { ...empty, voted: true };
  d.update(frame(empty), 0, false);
  d.update(frame(pick), 2990, false);
  d.update({ ...frame({ ...pick, value: "?" }), revealed: true }, 3000, false);
  expect(d.elapsed(pick, 3000)).toBe(10);
  expect(d.elapsed(pick, 3100)).toBeGreaterThan(110);
  expect(d.elapsed(pick, 3185)).toBe(620);
  expect(d.active(3421)).toBe(false);
});

it("collects a new round in under 400ms and gives the hand back to an immediate pick", () => {
  const d = createDirector(),
    old = seat(0, 2, true),
    empty = { ...old, voted: false };
  d.update({ ...frame(old), revealed: true }, 0, false);
  d.update({ ...frame(empty), round: 2 }, 10, false);
  expect(d.elapsed(empty, 10)).toBe(620);
  expect(d.elapsed(empty, 210)).toBe(300);
  d.update({ ...frame(old), round: 2 }, 210, false);
  expect(d.elapsed(old, 210)).toBe(300);
  expect(d.elapsed(old, 530)).toBe(620);
  d.update({ ...frame(empty), round: 3 }, 540, false);
  expect(d.elapsed(empty, 930)).toBe(0);
});

it("settles only newly seated voters and never replays arrival on a reconnect", () => {
  const d = createDirector(),
    first = seat(0, 2),
    second = seat(1, 2);
  d.update(frame(first), 0, false);
  expect(d.arrival(first.id, 0)).toBe(1);
  d.update(frame(first, second), 10, false);
  expect(d.arrival(second.id, 10)).toBe(0);
  expect(d.arrival(second.id, 250)).toBe(0.5);
  d.update(frame(first, second), 260, false);
  expect(d.arrival(second.id, 490)).toBe(1);
  expect(d.active(490)).toBe(false);
  d.update(frame(first, { ...second, online: false }), 500, false);
  d.update(frame(first, second), 510, false);
  expect(d.arrival(second.id, 510)).toBe(1);
  d.update(frame(first), 520, false);
  d.update(frame(first, second), 530, true);
  expect(d.active(530)).toBe(false);
  d.update(frame(first), 540, false);
  d.update(frame(first, second), 550, false);
  expect(d.active(550)).toBe(true);
  d.update(frame(first, { ...second, online: false }), 580, false);
  expect(d.active(580)).toBe(false);
  d.update(frame(first, second), 600, false);
  expect(d.arrival(second.id, 600)).toBe(1);
});
it("only stamps a newly accepted public result, including zero", () => {
  const d = createDirector(),
    shown = { ...frame(seat(0, 1, true)), revealed: true };
  d.update(shown, 0, false);
  d.update({ ...shown, accepted: "0" }, 100, false);
  expect(d.stampAge(150)).toBe(50);
  d.update({ ...shown, accepted: "0" }, 210, false);
  expect(d.stampAge(225)).toBe(125);
  d.update({ ...shown, accepted: "0" }, 230, true);
  expect(d.stampAge(230)).toBe(Infinity);
});
