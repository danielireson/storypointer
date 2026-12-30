import { it, expect } from "vitest";
import { violations } from "./boundaries.ts";
it("permits shared contracts and lazy host scenes", () => {
  expect(
    violations(
      new Map([
        ["apps/web/src/host/table.ts", "import('./table3d/index.ts')"],
        ["apps/web/src/host/table3d/index.ts", "import 'three'"],
        ["apps/web/src/session.ts", "import '@storypointer/contracts'"],
      ]),
    ),
  ).toEqual([]);
});
it("detects forbidden imports even behind a helper or re-export", () => {
  expect(
    violations(
      new Map([
        ["apps/web/src/controller/index.ts", "import '../shared.ts'; import '@storypointer/game'"],
        [
          "apps/web/src/shared.ts",
          "export * from '../../../apps/server/src/app.ts'; import('three')",
        ],
        ["packages/contracts/src/index.ts", "export * from '@storypointer/game'"],
      ]),
    ),
  ).toHaveLength(4);
});
