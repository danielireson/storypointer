import { hostCode, invite } from "./session.ts";
import { test, expect } from "@playwright/test";
import { createApp } from "../apps/server/src/app.ts";
import { io } from "socket.io-client";
test("expiry warnings, accessible fallback and renewed seats share one room deadline", async ({
  page: host,
  browser,
}) => {
  let time = 0;
  const { app, registry } = createApp(true, { now: () => time });
  const base = await app.listen({ host: "127.0.0.1", port: 0 });
  const observer = io(base, { transports: ["websocket"] });
  const errors: string[] = [];
  host.on("pageerror", (error) => errors.push(error.message));
  await host.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (this: HTMLCanvasElement, id: string, ...rest: unknown[]) {
        if (id.includes("webgl")) return null;
        return Reflect.apply(original, this, [id, ...rest]);
      },
    });
  });
  const a = await browser.newPage();
  const b = await browser.newPage();
  try {
    await host.goto(base);
    await host.getByRole("button", { name: "Create session" }).click();
    await expect(host).toHaveURL(/\/host$/);
    const code = await hostCode(host);
    async function check() {
      await observer.timeout(5000).emitWithAck("command", {
        id: crypto.randomUUID(),
        command: { type: "join", code, name: "A" },
      });
    }
    for (const p of [a, b]) {
      await p.goto(await invite(host));
      await p.getByLabel("Your name").fill(p === a ? "A" : "B");
      if (p === b) await p.getByRole("button", { name: "Observer" }).click();
      await p.getByRole("button", { name: "Join session" }).click();
      await expect(p.getByRole("button", { name: "Leave session" })).toBeEnabled();
    }
    await a.getByRole("button", { name: "Vote 3", exact: true }).click();
    await expect(host.getByText("1 / 1 voted")).toBeVisible();
    await expect(host.locator('[data-scene="2d"]')).toBeVisible();
    time = 1500000;
    await check();
    const keep = (p: typeof host) => p.getByRole("button", { name: /Keep session open/ });
    for (const page of [a, b, host]) await expect(keep(page)).toBeVisible();
    await keep(b).click();
    for (const page of [a, b, host]) await expect(keep(page)).toHaveCount(0);
    time = 3000000;
    await check();
    await expect(keep(host)).toBeVisible();
    await a.reload();
    await expect(a.getByRole("button", { name: "Withdraw 3" })).toBeEnabled();
    time = 3300000;
    await check();
    for (const page of [a, b, host]) {
      await expect(page.getByText(/expired after inactivity/)).toBeVisible();
      await expect(page.getByRole("button")).toHaveCount(1);
      await expect(page.getByRole("button", { name: "Back to home" })).toBeVisible();
    }
    expect(registry.counts()).toEqual({ rooms: 0, connections: 0 });
    expect(errors).toEqual([]);
  } finally {
    observer.close();
    await a.close();
    await b.close();
    await app.close();
  }
});
