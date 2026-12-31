import { hostCode } from "./session.ts";
import { expectTable3D } from "./scene.ts";
import { test, expect } from "@playwright/test";
import { io } from "socket.io-client";
import type { Reply } from "../packages/contracts/src/index.ts";

test("severe draw stalls preserve the seat and reveal in HTML", async ({ page, baseURL }) => {
  test.setTimeout(150000);
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Create session").click();
  await expectTable3D(page);
  const code = await hostCode(page);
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

test("the HTML host completes a round during shader startup and hands settled results to WebGL", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(180000);
  await page.addInitScript(() => {
    const api = WebGL2RenderingContext.prototype;
    const extension = api.getExtension;
    Object.defineProperty(api, "getExtension", {
      value: function (this: WebGL2RenderingContext, name: string) {
        return name === "KHR_parallel_shader_compile"
          ? null
          : Reflect.apply(extension, this, [name]);
      },
    });
    const wait = api.clientWaitSync;
    api.clientWaitSync = function (...args) {
      const test = document.documentElement.dataset;
      if (!test.release) {
        test.preparing = "true";
        return this.TIMEOUT_EXPIRED;
      }
      return wait.apply(this, args);
    };
  });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Create session").click();
  const scene = page.locator("[data-scene]");
  await expect(page.locator("html")).toHaveAttribute("data-preparing", "true", { timeout: 60000 });
  await expect(scene).toHaveAttribute("data-scene", "loading");
  await expect(scene.getByRole("status")).toHaveCount(0);
  await expect(scene.locator("img")).toHaveCount(0);
  await expect(scene).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(scene.locator("#issue-details")).toBeHidden();
  await expect(scene.locator("[data-canvas]")).toHaveCSS("opacity", "0");
  const code = await hostCode(page);
  const player = io(baseURL, { transports: ["websocket"] });
  try {
    const { credentials }: Reply = await player.timeout(10000).emitWithAck("command", {
      id: crypto.randomUUID(),
      command: { type: "join", name: "Sasha", code },
    });
    await player.timeout(10000).emitWithAck("command", {
      id: crypto.randomUUID(),
      instance: credentials!.instance,
      command: { type: "pick", value: "13", round: 1 },
    });
    await expect(button("Reveal cards")).toBeEnabled();
    await expect(scene).not.toContainText("13");
    await button("Reveal cards").click();
    await expect(scene.getByText("13", { exact: true })).toBeVisible();
    await page.evaluate(() => (document.documentElement.dataset.release = "true"));
    await expect(scene).toHaveAttribute("data-scene", "3d", { timeout: 60000 });
    await expect(scene.locator("[data-canvas]")).toHaveCSS("opacity", "1");
    await expect(scene.getByText("13", { exact: true })).toHaveCSS("opacity", "1");
    await expect(button("Re-vote")).toBeEnabled();
  } finally {
    player.close();
  }
});
