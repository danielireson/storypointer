import { test, expect } from "@playwright/test";
import { io } from "socket.io-client";
import type { Reply } from "../packages/contracts/src/index.ts";

test("severe draw stalls preserve the seat and reveal in HTML", async ({ page, baseURL }) => {
  test.setTimeout(150000);
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Create session").click();
  await expect(page.locator('[data-scene="3d"]')).toBeVisible();
  const code = new URL(page.url()).searchParams.get("room")!;
  const player = io(baseURL, { transports: ["websocket"] });
  try {
    // Advance only the browser's render clock inside WebGL draws. No busy loop.
    await page.evaluate(() => {
      const now = performance.now.bind(performance);
      let offset = 0;
      const draw = WebGL2RenderingContext.prototype.drawElements;
      let boosted = false;
      performance.now = () => now() + offset;
      WebGL2RenderingContext.prototype.drawElements = function (...args) {
        if (!boosted) {
          boosted = true;
          offset += 3500;
          queueMicrotask(() => {
            boosted = false;
          });
        }
        return draw.apply(this, args);
      };
    });
    const { credentials }: Reply = await player.timeout(10000).emitWithAck("command", {
      id: crypto.randomUUID(),
      command: { type: "join", name: "Seat", code },
    });
    await player.timeout(10000).emitWithAck("command", {
      id: crypto.randomUUID(),
      instance: credentials!.instance,
      command: { type: "pick", round: 1, value: "13" },
    });
    await expect(page.getByText("1 / 1 voted")).toBeVisible();
    await expect(page.locator('[data-scene="2d"]')).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.locator("[data-seat]")).toHaveCount(1);
    await expect(page.locator("[data-seat]")).not.toContainText("13");
    await button("Reveal cards").click();
    await expect(page.locator("[data-seat]")).toContainText("13");
    await button("Re-vote").click();
    await expect(page.getByText("0 / 1 voted")).toBeVisible();
  } finally {
    player.close();
  }
});
