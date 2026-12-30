import { expect, it } from "vitest";
import { impression, celebration, followSize, revealPose } from "./reveal.ts";
import { createDirector, type PublicFrame } from "./motion.ts";

const voting: PublicFrame = { seats: [], round: 1, instance: "a", online: true, revealed: false };
const shown = { ...voting, revealed: true };

it("holds late results face down and immediately restores a cancelled countdown", () => {
  const waiting = revealPose(-500, Infinity, false, false);
  expect(waiting).toMatchObject({ lift: 1, turn: 0, moving: false });
  expect(revealPose(null, Infinity, false, false)).toMatchObject({
    height: 0,
    turn: 0,
    zoom: 1,
    moving: false,
  });
  expect(revealPose(1500, Infinity, false, false).lean).toBeCloseTo(0.5);
});
it("turns through one midpoint and stops all motion even after a repeated result", () => {
  const d = createDirector();
  d.update(voting, 0, false);
  d.update(shown, 3000, false);
  d.update({ ...shown }, 3050, false);
  const pose = (ms: number) => revealPose(null, d.flipAge(3000 + ms), true, false);
  expect(pose(0).turn).toBe(0);
  expect(pose(210).turn).toBe(0.5);
  expect(pose(420).turn).toBe(1);
  expect(pose(600).emphasis).toBe(1);
  expect(pose(1020)).toMatchObject({ moving: false, zoom: 1, lean: 0 });
  d.update({ ...voting, round: 2 }, 3300, false);
  expect(d.active(3300)).toBe(false);
});
it("skips historical turns on initial load, visibility change, reduced motion and reconnect", () => {
  const d = createDirector();
  const rest = () =>
    expect(revealPose(null, d.flipAge(10), true, false)).toMatchObject({ turn: 1, moving: false });
  d.update(shown, 0, false);
  rest();
  d.update(voting, 1, false);
  d.update(shown, 2, false);
  d.update(shown, 3, true);
  rest();
  d.update({ ...voting, online: false }, 4, false);
  d.update(shown, 5, false);
  rest();
  expect(revealPose(null, 200, true, true)).toMatchObject({
    turn: 1,
    lean: 0,
    zoom: 1,
    moving: false,
  });
});
it("interpolates changing footer heights, retargets without a jump and snaps on resize", () => {
  const fit = followSize(960, 540);
  expect(fit(960, 460, 100, true)).toEqual({ height: 540, moving: true });
  expect(fit(960, 460, 245, true).height).toBe(500);
  expect(fit(960, 540, 245, true).height).toBe(500);
  expect(fit(960, 540, 535, true)).toEqual({ height: 540, moving: false });
  expect(fit(850, 410, 550, true)).toEqual({ height: 410, moving: false });
  expect(fit(850, 460, 560, false)).toEqual({ height: 460, moving: false });
});

it("gives only live agreement a single gesture after the turn", () => {
  const quiet = { light: 0, cheer: 0, moving: false };
  expect(celebration(700, false)).toMatchObject(quiet);
  expect(celebration(420, true)).toMatchObject({ light: 0, cheer: 0 });
  expect(celebration(700, true).cheer).toBe(1);
  expect(celebration(700, true).light).toBeGreaterThan(0.4);
  expect(celebration(1260, true)).toMatchObject(quiet);
  expect(celebration(Infinity, true)).toMatchObject(quiet);
});

it("clears the acceptance impression fully at rest or on a recovered result", () => {
  expect(impression(0).opacity).toBe(0);
  expect(impression(150)).toEqual({ opacity: 1, scale: 1, moving: true });
  expect(impression(820)).toEqual({ opacity: 0, scale: 1, moving: false });
  expect(impression(Infinity)).toEqual({ opacity: 0, scale: 1, moving: false });
});

it("makes room for results before the turn without moving the table on the first flip frame", () => {
  const fit = followSize(1248, 536);
  for (const [t, height] of [
    [0, 536],
    [425, 497],
    [850, 458],
    [3000, 458],
  ] as const) {
    const pose = revealPose(3000 - t, Infinity, false, false);
    expect(fit(1248, 536 - pose.reserve, t, !pose.reserve).height).toBeCloseTo(height);
  }
  expect(fit(1248, 458, 3000, true)).toEqual({ height: 458, moving: false });
  expect(revealPose(100, Infinity, false, true).reserve).toBe(0);
});
