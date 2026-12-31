import { invite } from "./session.ts";
import { blockScene } from "./fallback.ts";
import { test, expect, type Page } from "@playwright/test";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
async function interrupt(page: Page) {
  let pending = "";
  const sent: string[] = [];
  let breaks = 0;
  await page.routeWebSocket("**/socket.io/**", (ws) => {
    const server = ws.connectToServer();
    let cut = false;
    ws.onMessage((data) => {
      if (typeof data === "string" && data.startsWith("42") && data.includes('"command"')) {
        const command = JSON.parse(data.slice(data.indexOf("[")))[1].command;
        sent.push(command.type);
        if (command.type === pending) cut = true;
      }
      server.send(data);
    });
    server.onMessage((data) => {
      if (cut && typeof data === "string" && data.startsWith("43")) {
        cut = false;
        pending = "";
        breaks++;
        void server.close();
        void ws.close();
      } else ws.send(data);
    });
  });
  return {
    drop: (type: string) => {
      pending = type;
    },
    sent,
    count: () => breaks,
  };
}
test("recovers an interrupted first reply, latest pick and missed reveal without duplicates", async ({
  page: host,
  browser,
}) => {
  await blockScene(host);
  const h = await interrupt(host);
  await host.goto("/");
  h.drop("create");
  await button(host, "Create session").click();
  await expect(host).toHaveURL(/\/host$/);
  expect(h.sent).toEqual(["create", "recover"]);
  const hand = await browser.newPage();
  const p = await interrupt(hand);
  await hand.goto(await invite(host));
  await hand.getByLabel("Your name").fill("Rin");
  p.drop("join");
  await button(hand, "Join session").click();
  await expect.poll(() => p.sent.includes("recover")).toBe(true);
  await expect(button(hand, "Vote 5")).toBeEnabled();
  expect(p.sent.filter((x) => x === "join")).toHaveLength(1);
  await expect(host.locator("[data-seat]")).toHaveCount(1);
  p.drop("pick");
  await button(hand, "Vote 5").click();
  await expect.poll(() => p.sent.includes("resume")).toBe(true);
  await expect(button(hand, "Withdraw 5")).toBeEnabled();
  expect(p.count()).toBe(2);
  expect(p.sent.filter((x) => x === "pick")).toHaveLength(1);
  await button(host, "Reveal cards").click();
  await hand.context().setOffline(true);
  await expect(host.getByText("100%")).toBeVisible();
  await hand.context().setOffline(false);
  await hand.reload();
  await expect(hand.getByText("100%")).toBeVisible();
  await expect(host.locator("[data-seat]")).toHaveCount(1);
  await hand.close();
});
test("storage denial allows voting and stale credentials are cleared on return", async ({
  page: host,
  browser,
}) => {
  await blockScene(host);
  await host.goto("/");
  await button(host, "Create session").click();
  await expect(host).toHaveURL(/\/host$/);
  const url = await invite(host);
  const p = await browser.newPage();
  await p.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("Blocked");
      },
    }),
  );
  await p.goto(url);
  await p.getByLabel("Your name").fill("Sam");
  await button(p, "Join session").click();
  await expect(p.getByText(/Storage unavailable/)).toBeVisible();
  await button(p, "Vote 5").click();
  await expect(button(p, "Withdraw 5")).toBeVisible();
  const other = await browser.newContext();
  const first = await other.newPage();
  await first.goto(url);
  await first.getByLabel("Your name").fill("Kim");
  await button(first, "Join session").click();
  await expect(button(first, "Vote 3")).toBeEnabled();
  expect(await first.evaluate(() => history.state)).toBeNull();
  await first.close();
  host.once("dialog", (d) => d.accept());
  await button(host, "View summary").click();
  host.once("dialog", (d) => d.accept());
  await button(host, "Close session").click();
  await expect(p.getByText("Session has ended")).toBeVisible();
  const returned = await other.newPage();
  await returned.goto(url);
  await expect(returned.getByText("Session has ended")).toBeVisible();
  expect(await returned.evaluate(() => localStorage.length)).toBe(0);
  await other.close();
  await p.close();
});

test("host and mobile player see a centered status while restoring a table", async ({
  page: host,
  browser,
}) => {
  await blockScene(host);
  await host.goto("/");
  await button(host, "Create session").click();
  await expect(host).toHaveURL(/\/host$/);
  const hand = await browser.newPage({
    viewport: { width: 320, height: 568 },
    reducedMotion: "reduce",
  });
  await hand.goto(await invite(host));
  await hand.getByLabel("Your name").fill("Rin");
  await button(hand, "Join session").click();
  await expect(button(hand, "Vote 5")).toBeEnabled();
  for (const page of [host, hand]) {
    const gate = Promise.withResolvers<void>();
    await page.routeWebSocket("**/socket.io/**", async (ws) => {
      await gate.promise;
      ws.connectToServer();
    });
    await page.reload();
    const status = page.getByRole("status").filter({ hasText: "Returning to the session" });
    await expect(status).toBeInViewport();
    await expect(status.locator("img")).toHaveCSS(
      "animation-name",
      page === host ? "deal-card" : "none",
    );
    await expect(status.locator("span")).toHaveClass("visually-hidden");
    await expect(page.locator(".brand")).toHaveCount(0);
    const box = await status.boundingBox();
    const viewport = page.viewportSize()!;
    expect(Math.abs(box!.x + box!.width / 2 - viewport.width / 2)).toBeLessThan(2);
    expect(Math.abs(box!.y + box!.height / 2 - viewport.height / 2)).toBeLessThan(2);
    gate.resolve();
    await expect(status).toBeHidden();
  }
  await expect(button(hand, "Vote 5")).toBeEnabled();
  await expect(host.locator("[data-seat]")).toHaveCount(1);
  await hand.close();
});

async function controlConnection(page: Page) {
  await blockScene(page);
  const disconnect = Promise.withResolvers<() => void>();
  const reconnect = Promise.withResolvers<void>();
  let first = true;
  await page.routeWebSocket("**/socket.io/**", async (ws) => {
    if (!first) await reconnect.promise;
    first = false;
    const server = ws.connectToServer();
    disconnect.resolve(() => {
      void server.close();
      void ws.close();
    });
  });
  return { disconnect, reconnect };
}

test("the host reconnecting notice replaces the waiting message above the controls", async ({
  page,
}) => {
  const { disconnect, reconnect } = await controlConnection(page);
  await page.goto("/");
  await page.getByLabel("Session name").fill("Planning");
  await button(page, "Create session").click();
  const notice = page.locator("footer > [role=status]");
  await expect(notice).toHaveText("Waiting for participants");
  await expect(page.locator("header .panel strong")).toHaveText("Planning");
  await expect(page.locator("[data-scene] #issue-details strong")).toHaveText("Quick vote 1");
  (await disconnect.promise)();
  await expect(notice).toHaveText("Reconnecting…");
  await expect(page.getByText("Waiting for participants")).toHaveCount(0);
  reconnect.resolve();
  await expect(notice).toHaveText("Waiting for participants");
  await button(page, "View summary").click();
  page.once("dialog", (d) => d.accept());
  await button(page, "Close session").click();
});

test("summary actions have icons and reconnecting shows an inline alert until recovery", async ({
  page,
}) => {
  const { disconnect, reconnect } = await controlConnection(page);
  await page.goto("/");
  await button(page, "Create session").click();
  await button(page, "View summary").click();
  const resume = button(page, "Resume session");
  const close = button(page, "Close session");
  for (const action of [resume, close])
    await expect(action.locator('svg[aria-hidden="true"]')).toBeVisible();
  (await disconnect.promise)();
  const alert = page.getByRole("alert");
  await expect(alert).toHaveClass("inline-alert");
  await expect(alert).toHaveText("Reconnecting…");
  await expect(alert.locator("svg")).toBeVisible();
  await expect(resume).toBeDisabled();
  await expect(close).toBeDisabled();
  reconnect.resolve();
  await expect(alert).toHaveCount(0);
  await expect(resume).toBeEnabled();
  await expect(close).toBeEnabled();
});
