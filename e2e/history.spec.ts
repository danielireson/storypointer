import { test, expect } from "@playwright/test";
import { io, type Socket } from "socket.io-client";
import { createApp } from "../apps/server/src/app.ts";
import type { Command, Reply, View } from "../packages/contracts/src/index.ts";

test("500 reveals stay expandable after summary recovery", async ({ page }) => {
  test.setTimeout(120000);
  let time = 0;
  const { app } = createApp(true, { now: () => time });
  const origin = await app.listen({ host: "127.0.0.1", port: 0 });
  const host = io(origin, { transports: ["websocket"] }),
    hand = io(origin, { transports: ["websocket"] });
  let view: View | undefined;
  const send = (socket: Socket, command: Command): Promise<Reply> =>
    socket
      .timeout(10000)
      .emitWithAck("command", { id: crypto.randomUUID(), instance: view?.instance, command });
  host.on("view", (v: View) => (view = v));
  try {
    const { credentials } = await send(host, { type: "create" });
    await send(hand, { type: "join", code: credentials!.code, name: "Synthetic" });
    for (let round = 1; round <= 500; round++) {
      if (round > 1) await send(host, { type: "revote", round: round - 1 });
      await send(hand, { type: "pick", value: "5", round });
      await send(host, { type: "reveal", round });
      time += 3000;
      const response = await send(host, { type: "accept", round, value: "5" });
      if (response.error) throw Error(response.error);
    }
    const activeBytes = Buffer.byteLength(JSON.stringify(view));
    await send(host, {
      type: "navigate",
      target: "summary",
      confirmed: false,
      revision: view!.revision,
      round: 500,
    });
    expect(view!.summary!.items[0]?.attempts).toHaveLength(500);
    const summaryBytes = Buffer.byteLength(JSON.stringify(view));
    await page.addInitScript((ticket) => {
      localStorage.setItem("storypointer:last-host", ticket.code);
      localStorage.setItem("storypointer:host:" + ticket.code, JSON.stringify(ticket));
    }, credentials!);
    const start = performance.now();
    await page.goto(origin + "/host");
    await expect(page.getByText("Round history")).toBeVisible();
    const loadMs = Math.round(performance.now() - start);
    const before = performance.now();
    await page.locator("summary").click();
    await expect(page.getByText("Round 500", { exact: true })).toBeVisible();
    await expect(page.getByText("5 × 1", { exact: true })).toHaveCount(500);
    const comparison = page.getByRole("table", { name: "Last two reveals" });
    await expect(comparison.getByRole("columnheader", { name: /Round 499/ })).toBeVisible();
    await expect(comparison.getByRole("columnheader", { name: /Round 500/ })).toBeVisible();
    await expect(comparison.getByRole("cell", { name: "1" })).toHaveCount(2);
    console.log(
      JSON.stringify({
        activeBytes,
        summaryBytes,
        loadMs,
        expandMs: Math.round(performance.now() - before),
      }),
    );
    expect(activeBytes).toBeLessThan(5000);
    expect(summaryBytes).toBeLessThan(100000);
  } finally {
    host.close();
    hand.close();
    await app.close();
  }
});
