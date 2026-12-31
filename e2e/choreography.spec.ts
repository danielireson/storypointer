import { hostCode } from "./session.ts";
import { expectTable3D } from "./scene.ts";
import { test, expect } from "@playwright/test";
import { io, type Socket } from "socket.io-client";
import type { Command, Reply } from "../packages/contracts/src/index.ts";

test("six seats deal, reveal a split and agree on the second attempt", async ({
  page,
  baseURL,
}, info) => {
  test.setTimeout(120000);
  const sockets: Socket[] = [];
  const capture = async (name: string, delay = 0) => {
    if (!process.env.CAPTURE) return;
    if (delay) await page.waitForTimeout(delay);
    await page.screenshot({ path: info.outputPath(name + ".png") });
  };
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await page.getByLabel("Session name").fill("Refinement");
  await button("Create session").click();
  await expectTable3D(page);
  const code = await hostCode(page);
  let instance = "";
  async function send(socket: Socket, command: Command) {
    const result: Reply = await socket.timeout(12000).emitWithAck("command", {
      id: crypto.randomUUID(),
      ...(instance && command.type !== "join" ? { instance } : {}),
      command,
    });
    expect(result.error).toBeUndefined();
    return result;
  }
  try {
    for (const name of ["Maya", "Finn", "Ada", "Luca", "Zoe", "Sam"]) {
      const socket = io(baseURL, { transports: ["websocket"], forceNew: true });
      sockets.push(socket);
      const reply = await send(socket, { type: "join", name, code });
      instance = reply.credentials!.instance;
    }
    await expect(page.getByText("0 / 6 voted")).toBeVisible();
    await capture("01-rest", 650);
    const values = ["3", "5", "5", "8", "13", "?"];
    const pick = (i: number, round = 1) =>
      send(sockets[i]!, { type: "pick", round, value: round === 1 ? values[i]! : "5" });
    // Sample WebGL at a known instant, independent of screenshot and GPU latency.
    // The room and the countdown continue to use real server time.
    const freeze = async () =>
      process.env.CAPTURE
        ? await page.evaluateHandle(() => {
            const start = performance.now();
            let offset = 0;
            performance.now = () => start + offset;
            return (ms: number | null) => {
              if (ms === null) Reflect.deleteProperty(performance, "now");
              else offset = ms;
            };
          })
        : null;
    const step = await freeze();
    await pick(3);
    await expect(page.getByText("1 / 6 voted")).toBeVisible();
    if (step) {
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
      await step.evaluate((advance) => advance(85));
      await capture("02-deal", 150);
      await step.evaluate((advance) => advance(null));
      await step.dispose();
    }
    await pick(0);
    await Promise.all([pick(5), pick(1), pick(4)]);
    await capture("03-burst", 180);
    await pick(2);
    await expect(page.getByText("6 / 6 voted")).toBeVisible();
    await capture("04-backs", 750);
    const celebrations = await page.evaluateHandle(() => {
      let count = 0;
      const observer = new MutationObserver((records) => {
        for (const r of records)
          for (const node of r.addedNodes)
            if (node instanceof HTMLElement && node.matches("[class*=confetti]")) count++;
      });
      observer.observe(document.body, { childList: true, subtree: true });
      return () => count;
    });
    await button("Reveal cards").click();
    const turn = await freeze();
    await capture("05-countdown", 2450);
    await expect(button("Re-vote")).toBeVisible();
    if (turn) {
      await expect
        .poll(() =>
          page
            .locator("[data-seat]")
            .evaluateAll(
              (nodes) =>
                nodes.filter((el) =>
                  (el as HTMLElement).style.getPropertyValue("--plane").startsWith("matrix("),
                ).length,
            ),
        )
        .toBe(6);
      for (const ms of [135, 210, 300, 480]) {
        await turn.evaluate((advance, t) => advance(t), ms);
        await capture("06-flip-" + ms, 120);
        const top = await page
          .locator("[data-seat] [title]")
          .evaluateAll((labels) => Math.min(...labels.map((el) => el.getBoundingClientRect().top)));
        const header = await page.locator("header").boundingBox();
        expect(top).toBeGreaterThanOrEqual(header!.y + header!.height);
        const printed = await page
          .locator("[data-seat]")
          .evaluateAll((nodes) =>
            nodes.map((el) => (el as HTMLElement).style.getPropertyValue("--print")),
          );
        expect(printed).toEqual(Array(6).fill(ms > 210 ? "1" : "0"));
      }
      await turn.evaluate((advance) => advance(null));
      await turn.dispose();
    }
    const results = page.locator(".results");
    await expect(results.getByText("6.8", { exact: true })).toBeVisible();
    await expect(results.getByText("33%")).toBeVisible();
    await expect(page.getByLabel("Final estimate")).toHaveValue("8");
    const seats = page.locator("[data-seat]");
    await expect(seats.nth(0)).toContainText("Low");
    await expect(seats.nth(4)).toContainText("High");
    await expect(seats.nth(5)).toContainText("?");
    await capture("07-split", 1300);
    await button("Re-vote").click();
    await expect(page.getByText("0 / 6 voted")).toBeVisible();
    await capture("08-collect", 80);
    await Promise.all(sockets.map((_, i) => pick(i, 2)));
    await expect(page.getByText("6 / 6 voted")).toBeVisible();
    await button("Reveal cards").click();
    const agreement = await freeze();
    await expect(results.getByText("Everyone agrees")).toBeVisible();
    if (agreement) {
      await expect
        .poll(() =>
          seats.evaluateAll(
            (nodes) =>
              nodes.filter((el) => (el as HTMLElement).style.getPropertyValue("--print") === "0")
                .length,
          ),
        )
        .toBe(6);
      await agreement.evaluate((advance) => advance(765));
      await expect
        .poll(() =>
          seats.evaluateAll(
            (nodes) =>
              nodes.filter((el) => (el as HTMLElement).style.getPropertyValue("--print") === "1")
                .length,
          ),
        )
        .toBe(6);
      await capture("09-consensus");
      await agreement.evaluate((advance) => advance(null));
      await agreement.dispose();
    }
    await expect(page.locator('[class*="confetti"]')).toHaveCount(0);
    expect(await celebrations.evaluate((read) => read())).toBe(1);
    await capture("10-settled", 250);
    await button("Accept estimate").click();
    await expect(page.getByText("Accepted · 5")).toBeVisible();
    await capture("11-accepted", 180);
    await expect(page.locator('[data-scene="3d"]')).toBeVisible();
    await button("View summary").click();
    await expect(page.locator("summary")).toHaveCount(1);
    await expect(page.locator("summary")).toContainText("Quick vote 1 · 2 reveals");
  } finally {
    sockets.forEach((s) => s.close());
  }
});
