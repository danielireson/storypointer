import { hostCode } from "./session.ts";
import { expectTable3D } from "./scene.ts";
import { test, expect } from "@playwright/test";
import { io, type Socket } from "socket.io-client";
import type { Reply } from "../packages/contracts/src/index.ts";

import { blockScene } from "./fallback.ts";

for (const mode of ["2d", "3d"])
  test(
    mode + " crowded results keep labels separate from votes with the drawer open",
    async ({ page, baseURL }, info) => {
      test.setTimeout(180000);
      const sockets: Socket[] = [];
      await page.setViewportSize({ width: 1280, height: 720 });
      const button = (name: string) => page.getByRole("button", { name, exact: true });
      if (mode === "2d") await blockScene(page);
      await page.goto("/");
      await button("Create session").click();
      if (mode === "3d") await expectTable3D(page);
      else await expect(page.locator('[data-scene="2d"]')).toBeVisible();
      const code = await hostCode(page);
      try {
        await button("Queue").click();
        await button("Add issue").click();
        await page.getByLabel("Title", { exact: true }).fill("Improve search results");
        await page.getByLabel("Link (optional)").fill("https://example.org/issue/123");
        await button("Save issue").click();
        await button("Improve search results").click();
        await expect(page.locator("[data-scene] #issue-details strong")).toHaveText(
          "Improve search results",
        );
        await button("Queue").click();
        let round = 1;
        let instance = "";
        for (const size of process.env.PORTRAITS ? [2, 6, 12] : [5, 10, 12, 19, 20]) {
          round++;
          while (sockets.length < size) {
            const socket = io(baseURL, { forceNew: true, transports: ["websocket"] });
            const name = "Participant with a long name " + sockets.length;
            sockets.push(socket);
            const r: Reply = await socket.timeout(5000).emitWithAck("command", {
              id: crypto.randomUUID(),
              command: { type: "join", name, code },
            });
            instance = r.credentials!.instance;
          }
          await Promise.all(
            sockets.map((socket, i) =>
              socket.timeout(5000).emitWithAck("command", {
                id: crypto.randomUUID(),
                instance,
                command: { type: "pick", round, value: i % 2 ? "89" : "13" },
              }),
            ),
          );
          await expect(page.getByText(size + " / " + size + " voted")).toBeVisible();
          await button("Queue").click();
          await button("Reveal cards").click();
          await expect(button("Re-vote")).toBeVisible();
          const footer = (await page.locator("footer").boundingBox())!;
          const queue = (await page.getByRole("complementary", { name: "Queue" }).boundingBox())!;
          expect(footer.x + footer.width).toBeLessThanOrEqual(queue.x + 1);
          expect(queue.y + queue.height).toBeCloseTo(720, 0);
          const scene = page.locator("[data-scene]");
          await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
          if (mode === "3d") {
            await expect
              .poll(() =>
                scene
                  .locator("[data-seat]")
                  .evaluateAll(
                    (nodes) =>
                      nodes.filter(
                        (node) => (node as HTMLElement).style.getPropertyValue("--print") === "1",
                      ).length,
                  ),
              )
              .toBe(size);
            await page.waitForTimeout(1050);
          }
          if (process.env.CAPTURE)
            await page.screenshot({ path: info.outputPath("dense" + mode + "-" + size + ".png") });
          const overlaps = await scene.evaluate((root) => {
            const list = Array.from(
              root.querySelectorAll("[data-seat] > span, [data-seat] small, #issue-details"),
            );
            const rects = list.map((el) => el.getBoundingClientRect());
            const hits: string[] = [];
            for (const [i, a] of rects.entries()) {
              for (const [j, b] of rects.entries()) {
                if (i >= j || list[i]!.contains(list[j]!)) continue;
                if (
                  Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
                  Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
                )
                  hits.push(i + "-" + j);
              }
            }
            return hits;
          });
          expect.soft(overlaps, size + " seats").toEqual([]);
          await button("Queue").click();
          await button("Re-vote").click();
          await expect(page.getByText("0 / " + size + " voted")).toBeVisible();
        }
      } finally {
        sockets.forEach((s) => s.close());
      }
    },
  );
