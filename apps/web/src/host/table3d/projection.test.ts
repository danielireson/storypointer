import { PerspectiveCamera, Vector3, Euler } from "three";
import { expect, it } from "vitest";
import { projection, edgeYaw } from "./projection.ts";
import { revealPose } from "./reveal.ts";

it("keeps the rail and both rows in place as the results take up the reserved space", () => {
  const view = projection(),
    camera = new PerspectiveCamera();
  function project(height: number, age: number, now: number) {
    const pose = revealPose(age < 0 ? -age : null, age < 0 ? Infinity : age, age >= 0, false);
    view.frame(camera, 1248, height, pose, now, true);
    return [
      [0, 1.42, 3.78],
      [0, 1.62, -3.78],
      [4.8, 0, 0],
    ].flatMap(([x, y, z]) => {
      const p = new Vector3(x, y, z).project(camera);
      return [624 * (1 + p.x), height * 0.5 * (1 - p.y)];
    });
  }
  const before = project(537, -1, 2999);
  // The published result can arrive one frame ahead of ResizeObserver.
  project(537, 0, 3000);
  const after = project(459, 16, 3016);
  after.forEach((v, i) => expect(Math.abs(v - before[i]!)).toBeLessThan(0.1));
});

it("exposes the same face on both sides of the perspective camera", () => {
  const camera = new PerspectiveCamera();
  projection().frame(camera, 1248, 459, revealPose(null, 210, true, false), 3210, true);
  for (const x of [-3.55, -2.64, 0, 2.64, 3.55])
    for (const z of [-2, 0, 2]) {
      const eye = camera.position.clone().sub(new Vector3(x, 0.7, z));
      const exposure = (turn: number) =>
        new Vector3(0, -1, 0)
          .applyEuler(new Euler(0, edgeYaw(x, z, camera.position.z, turn), turn * Math.PI, "YXZ"))
          .dot(eye);
      expect(exposure(0.499)).toBeLessThan(0);
      expect(exposure(0.5)).toBeCloseTo(0, 8);
      expect(exposure(0.501)).toBeGreaterThan(0);
      expect(edgeYaw(x, z, camera.position.z, 1)).toBeCloseTo(0, 8);
    }
});
