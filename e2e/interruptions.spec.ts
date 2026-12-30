import { test, expect } from "@playwright/test";
import { io, type Socket } from "socket.io-client";
import { createApp } from "../apps/server/src/app.ts";
import { probeGraphics } from "../scripts/webglProbe.ts";
import type { Command, Reply } from "../packages/contracts/src/index.ts";

test("a cancelled countdown, live motion preference, reload and context loss preserve public cards", async ({
  page,
}) => {
  test.setTimeout(240000);
  let time = 0;
  const { app } = createApp(true, { now: () => time });
  const base = await app.listen({ host: "127.0.0.1", port: 0 });
  const sockets: Socket[] = [];
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const space = page.locator("[data-scene]");
  const seats = page.locator("[data-seat]");
  const calls = () => page.evaluate(() => window.readGraphics!().calls);
  const printed = () =>
    seats.evaluateAll((nodes) =>
      nodes.map((el) => (el as HTMLElement).style.getPropertyValue("--print")),
    );
  const vote = (name: string) => page.getByText(name, { exact: true });
  let instance = "";
  async function send(socket: Socket, command: Command) {
    const reply: Reply = await socket
      .timeout(15000)
      .emitWithAck("command", {
        id: crypto.randomUUID(),
        instance: command.type === "join" ? undefined : instance,
        command,
      });
    expect(reply.error).toBeUndefined();
    return reply;
  }
  try {
    await page.addInitScript(probeGraphics);
    await page.goto(base);
    await button("Create session").click();
    await expect(space).toHaveAttribute("data-scene", "3d", { timeout: 30000 });
    const code = new URL(page.url()).searchParams.get("room")!;
    async function join(name: string) {
      const socket = io(base, { forceNew: true, transports: ["websocket"] });
      sockets.push(socket);
      instance = (await send(socket, { type: "join", name, code })).credentials!.instance;
      return socket;
    }
    const first = await join("First");
    const second = await join("Second");
    const third = await join("Third");
    await send(first, { type: "pick", value: "89", round: 1 });
    await expect(vote("1 / 3 voted")).toBeVisible();
    await button("Reveal cards").click();
    await expect(button("Revealing…")).toBeVisible();
    await send(first, { type: "leave" });
    await expect(button("Reveal cards")).toBeDisabled();
    await expect(seats).toHaveCount(2);
    await expect(space).not.toContainText("89");
    await expect.poll(printed).toEqual(["0", "0"]);
    await page.evaluate(() => {
      const now = performance.now();
      performance.now = () => now;
    });
    await send(second, { type: "pick", value: "13", round: 1 });
    await expect(vote("1 / 2 voted")).toBeVisible();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForTimeout(900);
    const settled = await calls();
    expect(settled).toBeGreaterThan(0);
    await page.waitForTimeout(400);
    expect(await calls()).toBe(settled);
    await page.evaluate(() => Reflect.deleteProperty(performance, "now"));
    await send(second, { type: "pick", value: "34", round: 1 });
    await page.waitForTimeout(350);
    expect(await calls()).toBe(settled);
    await expect(space).not.toContainText("34");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await button("Reveal cards").click();
    await expect(button("Revealing…")).toBeVisible();
    await page.reload();
    await expect(space).toHaveAttribute("data-scene", "3d", { timeout: 30000 });
    await expect(button("Revealing…")).toBeVisible();
    await send(third, { type: "pick", value: "5", round: 1 });
    await expect(vote("2 / 2 voted")).toBeVisible();
    await page.evaluate(() => {
      const now = performance.now();
      performance.now = () => now;
    });
    time = 3001;
    await send(second, { type: "keep" });
    await expect(button("Re-vote")).toBeVisible();
    await expect.poll(printed).toEqual(["0", "0"]);
    await button("Participants").click();
    await expect
      .poll(() =>
        space.evaluate(
          (el) =>
            Number(el.getAttribute("data-framed")) === Math.round(el.getBoundingClientRect().width),
        ),
      )
      .toBe(true);
    await expect.poll(printed).toEqual(["0", "0"]);
    await page.locator("canvas").evaluate((c) => c.dispatchEvent(new Event("webglcontextlost")));
    await page.evaluate(() => Reflect.deleteProperty(performance, "now"));
    await expect(space).toHaveAttribute("data-scene", "2d");
    await expect(seats.nth(0)).toContainText("34High");
    await expect(seats.nth(1)).toContainText("5Low");
    await button("Participants").click();
    await button("Re-vote").click();
    await expect(vote("0 / 2 voted")).toBeVisible();
    await expect(space).not.toContainText("34");
  } finally {
    sockets.forEach((socket) => socket.close());
    await app.close();
  }
});
