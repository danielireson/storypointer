import { probeGraphics } from "./webglProbe.ts";
import { chromium } from "@playwright/test";
import { io, type Socket } from "socket.io-client";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";
import { createApp } from "../apps/server/src/app.ts";
import type { Reply, Command } from "../packages/contracts/src/index.ts";
declare global {
  interface Window {
    framesSeen: number[];
    frameId: number;
    tap: number;
    feedback: number;
    ack: number;
  }
}
const interactive = process.env.MEASURE_HEADED === "1";
const native = interactive || process.env.MEASURE_NATIVE === "1";
const muted = process.env.MEASURE_MUTED === "1";
const browser = await chromium.launch({
  headless: !interactive,
  channel:
    process.env.PLAYWRIGHT_CHANNEL ??
    (existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined),
  args: native ? [] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const { app } = createApp();
const base = await app.listen({ host: "127.0.0.1", port: 0 });
const sockets: Socket[] = [];
const host = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const button = (name: string) => host.getByRole("button", { name, exact: true });
async function send(socket: Socket, command: Command, instance?: string): Promise<Reply> {
  const reply: Reply = await socket
    .timeout(15000)
    .emitWithAck("command", { command, id: crypto.randomUUID(), instance });
  assert(!reply.error, `${command.type} rejected during measurement (${reply.error})`);
  return reply;
}
async function measure(
  event: string,
  count: number,
  reduced: boolean,
  action: () => Promise<unknown>,
) {
  const initial = await host.evaluate(() => window.readGraphics?.().calls ?? 0);
  await host.evaluate(() => {
    window.framesSeen = [performance.now()];

    function sample() {
      window.framesSeen.push(performance.now());
      window.frameId = requestAnimationFrame(sample);
    }
    window.frameId = requestAnimationFrame(sample);
  });
  await action();
  await host.waitForTimeout(1150);
  const record = await host.evaluate(() => {
    cancelAnimationFrame(window.frameId);
    const times = window.framesSeen;
    const elapsed = performance.now() - times[0]!;
    times.push(performance.now());
    const gaps = times
      .slice(1)
      .map((time, i) => time - times[i]!)
      .sort((a, b) => a - b);
    const stage = document.querySelector<HTMLElement>("[data-scene]");
    const canvas = stage?.querySelector("canvas");
    return {
      mode: stage?.dataset.scene,
      pixelRatio: canvas?.clientWidth ? +(canvas.width / canvas.clientWidth).toFixed(2) : null,
      frames: times.length - 2,
      elapsedMs: Math.round(elapsed),
      worstFrameMs: Math.round(gaps.at(-1)!),
      meanFps: Math.round((1000 * (times.length - 2)) / elapsed),
      p95FrameMs: Math.round(gaps[Math.floor(gaps.length * 0.95)]!),
    };
  });
  const end = await host.evaluate(() => window.readGraphics?.());
  console.log(
    JSON.stringify({
      event,
      count,
      reduced,
      ...record,
      ...(end ? { ...end, calls: end.calls - initial } : {}),
    }),
  );
}
try {
  console.log({ chrome: browser.version(), interactive, native, muted });
  if (muted) await host.addInitScript(() => sessionStorage.setItem("storypointer:muted", "true"));
  if (process.env.MEASURE_GL) await host.addInitScript(probeGraphics);
  await host.goto(base);
  await button("Create session").click({ timeout: 120000 });
  await host.waitForURL(/\/host$/);
  const code: string = await host.evaluate(() => history.state.sessionCode);
  assert.match(code, /^[A-Z0-9]{6}$/);
  const url = base + "/join?session=" + code;
  for (let i = 0; i < 3; i++) {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
    await p.addInitScript(() => {
      document.addEventListener(
        "click",
        (e) => {
          if ((e.target as Element).closest('[aria-label="Vote 5"]'))
            window.tap = performance.now();
        },
        true,
      );
      new MutationObserver(() => {
        if (!window.tap) return;
        if (!window.feedback && document.body?.innerText.includes("Sending 5"))
          window.feedback = performance.now() - window.tap;
        if (!window.ack && document.querySelector('[aria-label="Withdraw 5"]'))
          window.ack = performance.now() - window.tap;
      }).observe(document, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      });
    });
    const start = performance.now();
    await p.goto(url);
    await p.getByLabel("Your name").fill("Member " + i);
    await p.getByRole("button", { name: "Join session" }).tap();
    const card = p.getByRole("button", { name: "Vote 5", exact: true });
    await card.waitFor();
    const joinMs = Math.round(performance.now() - start);
    await card.tap();
    await p.getByRole("button", { name: "Withdraw 5" }).waitFor();
    console.log({
      joinMs,
      ...(await p.evaluate(() => {
        const resources = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
        return {
          requests: resources.length,
          bytes: resources.reduce((n, r) => n + r.transferSize, 0),
          scene: resources.some((r) => r.name.includes("/Scene-")),
          pendingMs: window.feedback,
          ackMs: window.ack,
        };
      })),
    });
    p.once("dialog", (d) => d.accept());
    await p.getByRole("button", { name: "Leave session" }).click();
    await p.getByText("You left the session").waitFor();
    await p.close();
  }
  await host.bringToFront();
  const canvas = host.locator('[data-scene="3d"] canvas');
  await canvas.waitFor({ timeout: 60000 });
  const renderer = await canvas.evaluate((element: HTMLCanvasElement) => {
    const gl = element.getContext("webgl2");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    return gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "unavailable";
  });
  console.log({ renderer });
  if (interactive) {
    console.log("Share the host window if required. Press Enter to run the synthetic rounds.");
    await new Promise<void>((resolve) => process.stdin.once("data", () => resolve()));
    process.stdin.pause();
  }
  let instance = "";
  let round = 1;
  for (const count of [5, 12, 50]) {
    const joining = Array.from(
      { length: count - sockets.length },
      (_, i) => "Guest " + (sockets.length + i),
    );
    await Promise.all(
      joining.map(async (name) => {
        const socket = io(base, { forceNew: true, transports: ["websocket"] });
        sockets.push(socket);
        const r = await send(socket, { type: "join", code, name });
        instance = r.credentials!.instance;
      }),
    );
    await host.getByText("0 / " + count + " voted").waitFor();
    for (const reduced of count === 50 ? [false] : [false, true]) {
      await host.emulateMedia({ reducedMotion: reduced ? "reduce" : "no-preference" });
      await host.waitForTimeout(300);
      await measure("deal", count, reduced, async () => {
        await Promise.all(
          sockets.map((s, i) =>
            send(s, { type: "pick", round, value: i % 2 ? "3" : "8" }, instance),
          ),
        );
        await host.getByText(count + " / " + count + " voted").waitFor();
      });
      await measure("resize", count, reduced, async () => {
        await host.setViewportSize({ width: 1280, height: 720 });
        await host.waitForTimeout(200);
        await host.setViewportSize({ width: 1366, height: 768 });
      });
      await button("Reveal cards").click();
      await host.waitForTimeout(2800);
      await measure("reveal", count, reduced, () => button("Re-vote").waitFor());
      await button("Re-vote").click();
      await host.getByText("0 / " + count + " voted").waitFor();
      round++;
    }
  }
} finally {
  for (const s of sockets) s.close();
  await browser.close();
  await app.close();
}
