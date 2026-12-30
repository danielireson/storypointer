import { blockScene } from "./fallback.ts";
import { test, expect } from "@playwright/test";
import { io, type Socket } from "socket.io-client";
import { createApp } from "../apps/server/src/app.ts";
import type { Command, Reply } from "../packages/contracts/src/index.ts";
test("departures preserve frozen seat positions and exact half points in the fallback", async ({
  page,
}) => {
  let time = 0;
  const { app } = createApp(true, { now: () => time });
  const origin = await app.listen({ host: "127.0.0.1", port: 0 });
  const clients: Socket[] = [];
  let instance = "";
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  const send = (socket: Socket, command: Command, instance?: string): Promise<Reply> =>
    socket.timeout(5000).emitWithAck("command", { id: crypto.randomUUID(), command, instance });
  try {
    await blockScene(page);
    await page.goto(origin);
    await page.getByLabel("Voting deck").selectOption("Modified Fibonacci");
    await btn("Create table").click();
    await expect(page).toHaveURL(/host\?room=/);
    const code = new URL(page.url()).searchParams.get("room")!;
    for (const name of ["First", "Second", "Third"]) {
      const socket = io(origin, { transports: ["websocket"] });
      clients.push(socket);
      const { credentials } = await send(socket, { type: "join", name, code });
      instance = credentials!.instance;
      await send(socket, { type: "pick", round: 1, value: "½" }, credentials!.instance);
    }
    await expect(page.getByText("3 / 3 voted")).toBeVisible();
    await btn("Reveal cards").click();
    const anchor = page.locator('[data-seat] > [title="Second"]');
    await expect(btn("Revealing…")).toBeVisible();
    const positions = () => anchor.evaluate((el: HTMLElement) => [el.style.left, el.style.top]);
    const before = await positions();
    await btn("Queue").click();
    page.once("dialog", (d) => d.accept());
    await btn("Remove First").click();
    await expect(btn("Remove Second")).toBeFocused();
    await expect(page.getByText("2 / 2 voted")).toBeVisible();
    const late = io(origin, { transports: ["websocket"] });
    clients.push(late);
    await send(late, { type: "join", name: "First", code });
    await expect(page.locator("[data-seat]")).toHaveCount(2);
    expect(await positions()).toEqual(before);
    await btn("Close queue").click();
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.setViewportSize({ width: 1024, height: 768 });
    time = 3000;
    await send(clients[1]!, { type: "keep" }, instance);
    await expect(btn("Re-vote")).toBeVisible();
    await expect(page.getByText("½ × 2")).toBeVisible();
    await expect(page.getByText("0.5", { exact: true })).toBeVisible();
    expect(await positions()).toEqual(before);
    await btn("Re-vote").click();
    await expect(page.getByText("0 / 3 voted")).toBeVisible();
  } finally {
    clients.forEach((s) => s.close());
    await app.close();
  }
});

test("a compact roster holds its slots across the 21-seat boundary", async ({ page }) => {
  let time = 0;
  const { app } = createApp(true, { now: () => time });
  const origin = await app.listen({ host: "127.0.0.1", port: 0 });
  const clients: Socket[] = [];
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  try {
    await blockScene(page);
    await page.goto(origin);
    await btn("Create table").click();
    await expect(page).toHaveURL(/host\?room=/);
    const code = new URL(page.url()).searchParams.get("room")!;
    let instance = "";
    for (let i = 0; i < 21; i++) {
      const s = io(origin, { transports: ["websocket"] });
      clients.push(s);
      const reply: Reply = await s
        .timeout(5000)
        .emitWithAck("command", {
          id: crypto.randomUUID(),
          command: { type: "join", name: "Guest " + i, code },
        });
      instance = reply.credentials!.instance;
    }
    const send = (index: number, command: Command) =>
      clients[index]!.timeout(5000).emitWithAck("command", {
        id: crypto.randomUUID(),
        instance,
        command,
      });
    await send(1, { type: "pick", value: "2", round: 1 });
    await expect(page.getByText("1 / 21 voted")).toBeVisible();
    await btn("Show QR code").click();
    const invite = page.locator("svg:has(title)").first();
    const roster = page.getByRole("list", { name: "Table roster" });
    const area = await roster.boundingBox();
    expect((await invite.boundingBox())!.x).toBeGreaterThan(area!.x + area!.width);
    await btn("Show QR code").click();
    await btn("Reveal cards").click();
    await expect(btn("Revealing…")).toBeVisible();
    const player = page.locator('[data-seat]:has([title="Guest 1"])');
    const before = await player.boundingBox();
    await send(0, { type: "leave" });
    await expect(page.getByText("1 / 20 voted")).toBeVisible();
    expect(await player.boundingBox()).toEqual(before);
    time = 3000;
    await send(1, { type: "keep" });
    await expect(btn("Re-vote")).toBeVisible();
    await expect(page.locator('[data-scene="compact"]')).toBeVisible();
    await btn("Re-vote").click();
    await expect(page.locator('[data-scene="2d"]')).toBeVisible();
  } finally {
    clients.forEach((s) => s.close());
    await app.close();
  }
});
