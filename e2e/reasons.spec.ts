import { hostCode } from "./session.ts";
import { test, expect } from "@playwright/test";
import { io, type Socket } from "socket.io-client";
import type { Command, Reply } from "../packages/contracts/src/index.ts";

test("a delayed receipt cannot contradict published totals at a full table", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(240000);
  const sockets: Socket[] = [];
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  let dropped = false;
  await page.routeWebSocket("**/socket.io/**", (socket) => {
    const server = socket.connectToServer();
    let receipt = "";
    socket.onMessage((message) => {
      if (typeof message === "string" && message.includes('"action":"publish"')) {
        const frame = /^42(\d+)\[/.exec(message);
        if (frame) receipt = "43" + frame[1] + "[";
      }
      server.send(message);
    });
    server.onMessage((message) => {
      if (receipt && typeof message === "string" && message.startsWith(receipt)) {
        dropped = true;
        receipt = "";
        return;
      }
      socket.send(message);
    });
  });
  await page.goto("/");
  await button("Create session").click();
  await expect(page).toHaveURL(/\/host$/);
  const code = await hostCode(page);
  let instance: string | undefined;
  async function send(socket: Socket, command: Command) {
    const reply: Reply = await socket
      .timeout(15000)
      .emitWithAck("command", { id: crypto.randomUUID(), instance, command });
    expect(reply.error).toBeUndefined();
    return reply;
  }
  try {
    for (let round = 1; round <= 2; round++) {
      const size = round === 1 ? 5 : 50;
      while (sockets.length < size) {
        const socket = io(baseURL, { forceNew: true, transports: ["websocket"] });
        sockets.push(socket);
        const reply = await send(socket, { type: "join", name: "Seat " + sockets.length, code });
        instance = reply.credentials!.instance;
      }
      await Promise.all(
        sockets.map((s, i) => send(s, { type: "pick", round, value: i % 2 ? "3" : "8" })),
      );
      await expect(page.getByText(size + " / " + size + " voted")).toBeVisible();
      await button("Reveal cards").click();
      await button("Ask the team").click();
      const labels = ["scope", "dependencies", "risk", "testing", "context"] as const;
      await Promise.all(
        sockets.map((s, i) => send(s, { type: "reason", round, value: labels[i % 5]! })),
      );
      await expect(page.getByText(size + " responses")).toBeVisible();
      dropped = false;
      await button("Reveal reasons").click();
      await expect(page.getByRole("article")).toHaveCount(5);
      await expect.poll(() => dropped).toBe(true);
      await expect(button("Re-vote")).toBeEnabled();
      await expect(page.getByText(/No confirmation received/)).toHaveCount(0);
      await button("Queue").click();
      await expect(page.getByText("What do we need to know?")).toBeInViewport();
      await expect(button("Re-vote")).toBeInViewport();
      await expect(page.getByText("Dependencies", { exact: true })).toBeVisible();
      expect(
        await page
          .getByText("Dependencies", { exact: true })
          .evaluate(
            (el) => el.clientHeight <= Math.ceil(parseFloat(getComputedStyle(el).lineHeight)),
          ),
      ).toBe(true);
      if (process.env.CAPTURE)
        await page.screenshot({ path: "tmp/discussion-" + size + ".png", fullPage: true });
      await button("Queue").click();
      if (round === 1) await button("Re-vote").click();
    }
    page.once("dialog", (d) => d.accept());
    await button("View summary").click();
    page.once("dialog", (d) => d.accept());
    await button("Close session").click();
  } finally {
    for (const socket of sockets) socket.close();
  }
});
