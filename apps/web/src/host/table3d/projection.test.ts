import { PerspectiveCamera, Vector3 } from "three";
import { expect, it } from "vitest";
import { projection } from "./projection.ts";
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
