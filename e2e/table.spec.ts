import { expect, test } from "@playwright/test";
import { io, type Socket } from "socket.io-client";
import { randomUUID } from "node:crypto";
import type { Reply } from "../packages/contracts/src/index.ts";
test("host frames each roster and survives WebGL context loss", async ({ page, baseURL }) => {
  test.setTimeout(300000);
  const clients: Socket[] = [];
  const space = page.locator("[data-scene]");
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Create table" }).click();
  await expect(space).toHaveAttribute("data-scene", "3d", { timeout: 20000 });
  const code = new URL(page.url()).searchParams.get("room")!;
  let instance = "";
  try {
    for (const count of [0, 1, 2, 3, 4, 5, 10, 11, 20, 21, 50, 51]) {
      while (clients.length < count) {
        const socket = io(baseURL, { forceNew: true, transports: ["websocket"] });
        const n = clients.length;
        clients.push(socket);
        const { credentials }: Reply = await socket.timeout(5000).emitWithAck("command", {
          id: randomUUID(),
          command: {
            type: "join",
            code,
            name:
              [
                "Emma",
                "Harry",
                "Sofia",
                "Marcus",
                "Maya",
                "Liam",
                "Priya",
                "Devon",
                "Alex",
                "Julia",
              ][n] ?? "Participant " + n,
          },
        });
        expect(credentials).toBeDefined();
        instance = credentials!.instance;
        if (n % 3 !== 1)
          await socket.timeout(5000).emitWithAck("command", {
            id: randomUUID(),
            instance: credentials!.instance,
            command: { type: "pick", round: 1, value: n % 2 ? "8" : "3" },
          });
      }
      await expect(page.locator("[data-seat]")).toHaveCount(count);
      await expect(space).toHaveAttribute("data-scene", count > 20 ? "compact" : "3d");
      if (count >= 50) {
        await page.setViewportSize({ width: 1280, height: 720 });
        const roster = page.getByRole("list", { name: "Table roster" });
        const last = roster.getByRole("listitem").last();
        await last.scrollIntoViewIfNeeded();
        await expect(last).toBeInViewport();
        await expect(last).toContainText("Participant " + (count - 1));
        expect(await roster.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
        await roster.evaluate((el) => (el.scrollTop = 0));
      }
      if (count === 5) {
        const target = page.locator('[data-seat]:has([title="Sofia"])');
        await expect
          .poll(() =>
            target.evaluate((el) => (el as HTMLElement).style.getPropertyValue("--cardx")),
          )
          .not.toBe("");
        const id = await target.getAttribute("data-seat");
        await target.evaluate((el) => {
          const observer = new MutationObserver(() => {
            const prop = document.querySelector<HTMLElement>("[data-prop]");
            if (!prop) return;
            observer.disconnect();
            const area = prop.parentElement!.getBoundingClientRect();
            const card = el.lastElementChild!.getBoundingClientRect();
            const error = Math.hypot(
              prop.offsetLeft + area.left - card.left - card.width / 2,
              prop.offsetTop + area.top - card.top + 18,
            );
            el.setAttribute(
              "data-hit",
              String(error < 1 && getComputedStyle(prop).animationName !== "none"),
            );
          });
          observer.observe(document.body, { subtree: true, childList: true });
        });
        const ack: Reply = await clients[0]!.timeout(5000).emitWithAck("command", {
          id: randomUUID(),
          instance,
          command: { type: "react", kind: "star", round: 1, target: id },
        });
        expect(ack.error).toBeUndefined();
        await expect(target).toHaveAttribute("data-hit", "true");
        await expect(page.locator("[data-prop]")).toHaveCount(0);
      }
      for (const [width, height] of [
        [1366, 768],
        [1280, 720],
        [1920, 1080],
      ] as const) {
        await page.setViewportSize({ width, height });
        for (const drawer of [false, true]) {
          if (drawer) await page.getByRole("button", { name: "Queue", exact: true }).click();
          if (count <= 20)
            await expect
              .poll(() =>
                space.evaluate(
                  (el) =>
                    Number(el.getAttribute("data-framed")) ===
                    Math.round(el.getBoundingClientRect().width),
                ),
              )
              .toBe(true);
          await page.evaluate(
            () =>
              new Promise<void>((r) =>
                requestAnimationFrame(() => requestAnimationFrame(() => r())),
              ),
          );
          expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
          if (process.env.CAPTURE && width === 1366) {
            await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
            await page.screenshot({ path: "tmp/host" + count + (drawer ? "open" : "") + ".png" });
          }
          if (drawer) await page.getByRole("button", { name: "Close queue" }).click();
        }
      }
    }
    await page.getByRole("button", { name: "Reveal cards" }).click();
    await expect(page.getByRole("button", { name: "Re-vote" })).toBeVisible({ timeout: 8000 });
    await page.getByRole("button", { name: "Re-vote" }).click();
    for (const client of clients) client.close();
    await page.reload();
    await expect(page.locator("[data-seat]")).toHaveCount(51);
    await page.goto("/");
    await page.getByRole("button", { name: "Create table" }).click();
    await expect(space).toHaveAttribute("data-scene", "3d", { timeout: 15000 });
    const url = page.url();
    await page.locator("canvas").evaluate((c) => c.dispatchEvent(new Event("webglcontextlost")));
    await expect(space).toHaveAttribute("data-scene", "2d");
    await expect(page).toHaveURL(url);
    expect(errors).toEqual([]);
  } finally {
    for (const client of clients) client.close();
  }
});
test("context loss keeps private picks, controls and revealed results in HTML", async ({
  page,
  baseURL,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Create table" }).click();
  const space = page.locator("[data-scene]");
  await expect(space).toHaveAttribute("data-scene", "3d");
  const code = new URL(page.url()).searchParams.get("room")!;
  const guest = io(baseURL, { forceNew: true, transports: ["websocket"] });
  try {
    const { credentials }: Reply = await guest.timeout(4000).emitWithAck("command", {
      id: randomUUID(),
      command: { type: "join", code, name: "Player" },
    });
    await guest.timeout(4000).emitWithAck("command", {
      id: randomUUID(),
      instance: credentials!.instance,
      command: { type: "pick", value: "34", round: 1 },
    });
    await expect(page.getByText("1 / 1 voted")).toBeVisible();
    await page.locator("canvas").evaluate((c) => c.dispatchEvent(new Event("webglcontextlost")));
    await expect(space).toHaveAttribute("data-scene", "2d");
    await expect(page.getByText("1 / 1 voted")).toBeVisible();
    await expect(space.getByText("34", { exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Reveal cards" }).click();
    await expect(space.getByText("34", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Re-vote" }).click();
    await expect(space.getByText("34", { exact: true })).toHaveCount(0);
  } finally {
    guest.close();
  }
});
