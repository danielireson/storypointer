import { describe, it, expect } from "vitest";
import { position, tableSize } from "./layout.ts";
describe("table layout", () => {
  it.each([1, 2, 3, 4, 5, 10, 11, 20, 21, 50, 51])(
    "keeps %i anchors distinct on the rim",
    (count) => {
      const anchors = Array.from({ length: count }, (_, i) => position(i, count));
      expect(new Set(anchors.map((p) => JSON.stringify(p))).size).toBe(count);
      for (const { x, y } of anchors) expect(x * x + y * y).toBeCloseTo(1);
      if (count === 2) expect(anchors.map((p) => p.x)).toEqual([1, -1]);
    },
  );
  it("fits the viewport after opening the drawer", () => {
    for (const width of [1280, 1366, 1920])
      for (const drawer of [0, 320]) {
        const available = width - drawer - 32;
        const scale = tableSize(available, 510);
        expect(scale * 12).toBeLessThan(available);
        expect(scale * 7).toBeLessThan(510);
      }
  });
});
