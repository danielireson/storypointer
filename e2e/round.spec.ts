import { hostCode, invite } from "./session.ts";
import { expect, test, type Page } from "@playwright/test";
import type { View } from "../packages/contracts/src/index.ts";
const btn = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
async function shot(page: Page, name: string) {
  if (process.env.CAPTURE) await page.screenshot({ path: "tmp/" + name + ".png", fullPage: true });
}
function listen(page: Page) {
  const views: View[] = [];
  page.on("websocket", (ws) =>
    ws.on("framereceived", ({ payload }) => {
      if (typeof payload === "string" && payload.startsWith('42["view",'))
        views.push(JSON.parse(payload.slice(2))[1]);
    }),
  );
  return views;
}
test("quick vote from shared link and manual entry through closure", async ({
  browser,
  page: host,
  browserName,
  baseURL,
}) => {
  test.setTimeout(180000);
  await host.setViewportSize({ width: 1366, height: 768 });
  const a = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const b = await browser.newPage({ viewport: { width: 320, height: 568 } });
  const shared = listen(host),
    alice = listen(a),
    bob = listen(b);
  const requests: string[] = [];
  a.on("request", (request) => requests.push(request.url()));
  await host.goto("/");
  await expect(btn(host, "Create session")).toBeEnabled();
  const label = host.getByText("Marcus", { exact: true });
  await expect(label).toBeVisible();
  expect(await label.evaluate((el) => el.getBoundingClientRect().height)).toBeLessThan(32);
  await shot(host, "desktop");
  await btn(host, "Create session").click();
  await expect(host).toHaveURL(/\/host$/);
  const code = await hostCode(host);
  const link = baseURL + "/join?session=" + code;
  if (browserName === "chromium") {
    await host.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    const session = host.locator("header .panel");
    await session.waitFor();
    await host.locator("header").evaluate(async (header) => {
      await Promise.all(header.getAnimations().map((animation) => animation.finished));
    });
    const before = await session.boundingBox();
    expect(Math.abs(before!.x + before!.width / 2 - 1366 / 2)).toBeLessThan(1);
    await btn(host, "Copy join link").click();
    await expect(btn(host, "Copied")).toBeVisible();
    expect(await session.boundingBox()).toEqual(before);
    expect(await host.evaluate(() => navigator.clipboard.readText())).toBe(link);
    await expect(btn(host, "Copy join link")).toBeVisible({ timeout: 6000 });
  }
  await a.goto(link);
  await expect(a.getByLabel("Session code")).toHaveValue(code);
  await expect(btn(a, "Join session")).toBeEnabled();
  await shot(a, "join");
  await a.getByLabel("Your name").fill("Alice");
  await a.getByLabel("Your name").press("Enter");
  await expect(btn(a, "Vote 3")).toBeEnabled();
  await b.goto("/");
  await b.getByLabel("Session code").fill(code);
  await b.getByLabel("Your name").fill("alice");
  await btn(b, "Join session").click();
  await expect(b.getByRole("alert")).toContainText("already in use");
  await expect(b.getByLabel("Your name")).toHaveValue("alice");
  await b.getByLabel("Your name").fill("Bob");
  await btn(b, "Join session").click();
  await btn(a, "Vote 3").click();
  await btn(b, "Vote 8").click();
  await expect(b).toHaveURL(link);
  await expect(host.getByText("2 / 2 voted")).toBeVisible({ timeout: 15000 });
  await shot(host, "table");
  await shot(a, "hand");
  await shot(b, "narrow");
  await a.reload();
  await expect(btn(a, "Withdraw 3")).toHaveAttribute("aria-pressed", "true");
  await host.reload();
  await expect(btn(host, "Reveal cards")).toBeEnabled();
  for (const [views, own] of [
    [shared, null],
    [alice, "3"],
    [bob, "8"],
  ] as const) {
    expect(views.length).toBeGreaterThan(0);
    for (const v of views) {
      expect(v.pick === null || v.pick === own).toBe(true);
      expect(v.result).toBeNull();
      expect(v.seats.every((p) => !("pick" in p))).toBe(true);
    }
  }
  expect(requests.filter((u) => /Host-|Scene-|three|table3d/.test(u))).toEqual([]);
  await btn(host, "Reveal cards").click();
  for (const p of [host, a, b]) {
    await expect(p.getByText("5.5", { exact: true })).toBeVisible();
    await expect(p.getByText("50%", { exact: true })).toBeVisible();
  }
  await host.evaluate(async () => {
    await Promise.all(document.getAnimations().map((a) => a.finished));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  await shot(host, "revealed");
  await shot(a, "hand-result");
  await shot(b, "narrow-result");
  await btn(host, "Re-vote").click();
  await btn(a, "Vote 5").click();
  await expect(btn(a, "Withdraw 5")).toBeVisible();
  await a.reload();
  await btn(a, "Withdraw 5").click();
  await expect(btn(host, "Reveal cards")).toBeDisabled();
  await btn(a, "Vote 8").click();
  await btn(host, "Reveal cards").click();
  await expect(host.getByText(/Abstained: Bob/)).toBeVisible();
  if (browserName === "chromium") {
    await btn(host, "Accept estimate").click();
    await expect(host.getByText("Accepted · 8")).toBeVisible();
    await btn(host, "Queue").click();
    await btn(host, "Add issue").click();
    await host.getByLabel("Title", { exact: true }).fill("Delivery");
    await btn(host, "Save issue").click();
    await btn(host, "Delivery").click();
    await expect(a.getByRole("heading", { name: "Delivery" })).toBeVisible();
    await btn(host, "Queue").click();
    await btn(a, "Vote 5").click();
    await btn(b, "Vote 5").click();
    await expect(host.getByText("2 / 2 voted")).toBeVisible();
    await btn(host, "Reveal cards").click();
    await btn(host, "Accept estimate").click();
    await expect(host.getByText("Accepted · 5")).toBeVisible();
    await btn(host, "View summary").click();
    await expect(host.getByText("13", { exact: true })).toBeVisible();
    await expect(host.getByText("50%", { exact: true })).toBeVisible();
    await btn(host, "Copy summary").click();
    expect(await host.evaluate(() => navigator.clipboard.readText())).toBe(
      "Quick vote 1 — 8\nDelivery — 5",
    );
  }
  host.once("dialog", (d) => d.accept());
  await btn(host, "Close session").click();
  for (const p of [host, a, b]) {
    await expect(p.getByText("Session has ended")).toBeVisible();
    expect(
      await p.evaluate(() =>
        Object.keys(localStorage).filter((k) => k.startsWith("storypointer:")),
      ),
    ).toEqual([]);
  }
  await a.goto(link);
  await a.getByLabel("Your name").fill("Alice");
  await btn(a, "Join session").click();
  await expect(a.getByRole("alert")).toContainText("unavailable");
  await a.close();
  await b.close();
});
test("host and controller in the same browser stay separate", async ({ page: host, context }) => {
  await host.goto("/");
  await btn(host, "Create session").click();
  await expect(host).toHaveURL(/\/host$/);
  const hand = await context.newPage();
  await hand.goto(await invite(host));
  await hand.getByLabel("Your name").fill("Facilitator");
  await btn(hand, "Join session").click();
  await btn(hand, "Vote 89").click();
  await expect(btn(host, "Reveal cards")).toBeEnabled();
  await host.reload();
  await expect(btn(host, "Reveal cards")).toBeEnabled();
  expect(await host.locator("body").ariaSnapshot()).not.toMatch(/\b89\b/);
  await hand.reload();
  await expect(btn(hand, "Withdraw 89")).toBeEnabled();
});
test("guest retry, clipboard fallback and narrow keyboard entry", async ({
  page: host,
  browser,
}) => {
  await host.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await host.goto("/");
  await btn(host, "Create session").click();
  await btn(host, "Copy join link").click();
  const link = await host.getByRole("textbox", { name: "Copy join link" }).inputValue();
  const hand = await browser.newPage({ viewport: { width: 320, height: 568 } });
  await hand.goto("/join");
  await hand.getByLabel("Session code").fill("X");
  await hand.getByLabel("Your name").fill("M".repeat(40));
  await btn(hand, "Join session").click();
  await expect(hand.getByRole("alert")).toHaveText("Enter a six-character code");
  await hand.getByLabel("Session code").fill(new URL(link).searchParams.get("session")!);
  await hand.getByLabel("Your name").press("Enter");
  await expect(btn(hand, "Vote 3")).toBeEnabled();
  expect(await hand.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
  await hand.close();
});
test("shared tabs, offline host and a late player recover the authoritative result", async ({
  page: host,
  browser,
  context,
}) => {
  test.setTimeout(100000);
  await host.goto("/");
  await btn(host, "Create session").click();
  await expect(host).toHaveURL(/\/host$/);
  const url = host.url(),
    link = await invite(host);
  const second = await context.newPage();
  await second.goto(url);
  await expect(btn(second, "Reveal cards")).toBeVisible();
  const alice = await browser.newContext();
  const hand = await alice.newPage();
  await hand.goto(link);
  await hand.getByLabel("Your name").fill("Alice");
  await btn(hand, "Join session").click();
  await btn(hand, "Vote 3").click();
  await expect(btn(hand, "Withdraw 3")).toBeVisible();
  const other = await alice.newPage();
  await other.goto(link);
  await btn(other, "Vote 5").click();
  await expect(btn(hand, "Withdraw 5")).toBeVisible();
  await host.close();
  await other.close();
  await expect(btn(second, "Reveal cards")).toBeEnabled();
  await second.close();
  const alert = hand.getByRole("alert");
  await expect(alert).toHaveText("Waiting for the host to return");
  await expect(alert).toHaveClass("inline-alert");
  await expect(alert.locator("svg")).toBeVisible();
  await btn(hand, "Vote 8").click();
  const back = await context.newPage();
  await back.goto(url);
  await expect(alert).toHaveCount(0);
  const bob = await browser.newPage();
  await bob.goto(link);
  await bob.getByLabel("Your name").fill("Bob");
  await expect(btn(bob, "Join session")).toBeEnabled();
  await btn(back, "Reveal cards").click();
  await expect(btn(back, "Revealing…")).toBeVisible();
  await back.close();
  await btn(bob, "Join session").click();
  await expect(bob.getByText("You can vote next round")).toBeVisible();
  await hand.close();
  await expect(bob.getByText("100%")).toBeVisible();
  const recovered = await alice.newPage();
  await recovered.goto(link);
  await expect(recovered.getByText("100%")).toBeVisible();
  const returned = await context.newPage();
  await returned.goto(url);
  await btn(returned, "Re-vote").click();
  await expect(btn(bob, "Vote 3")).toBeEnabled();
  await expect(btn(recovered, "Vote 3")).toBeEnabled();
  await alice.close();
  await bob.close();
});
test("failed swap retains accepted card and a transport break restores it", async ({
  page: host,
  browser,
}) => {
  const hand = await browser.newPage();
  const events = listen(host);
  let drop = () => {};
  await hand.routeWebSocket("**/socket.io/**", (ws) => {
    const remote = ws.connectToServer();
    drop = () => void remote.close();
    ws.onMessage((data) => {
      if (
        typeof data === "string" &&
        data.includes('"type":"pick"') &&
        data.includes('"value":"8"')
      ) {
        remote.send(data.replace('"value":"8"', '"value":"bad"'));
      } else remote.send(data);
    });
  });
  await host.goto("/");
  await btn(host, "Create session").click();
  await expect(host).toHaveURL(/\/host$/);
  await hand.goto(await invite(host));
  await hand.getByLabel("Your name").fill("Alice");
  await btn(hand, "Join session").click();
  await btn(hand, "Vote 3").click();
  await btn(hand, "Vote 8").click();
  await expect(hand.getByRole("alert")).toHaveText("Check your session code and details.");
  await expect(btn(hand, "Withdraw 3")).toHaveAttribute("aria-pressed", "true");
  drop();
  await expect
    .poll(() => events.some((v) => v.seats.some((p) => p.name === "Alice" && !p.online)), {
      timeout: 15000,
    })
    .toBe(true);
  await expect(host.getByText("Alice", { exact: true })).toBeVisible({ timeout: 10000 });
  await expect(btn(hand, "Withdraw 3")).toBeEnabled();
  await hand.close();
});

test("new quick votes keep separate history while re-votes stay on the same item", async ({
  page: host,
  browser,
}) => {
  await host.setViewportSize({ width: 320, height: 568 });
  await host.goto("/");
  await btn(host, "Create session").click();
  await expect(host).toHaveURL(/\/host$/);
  const header = host.locator("header");
  await expect(header).not.toContainText("Quick vote 1");
  const active = host.locator("[data-scene] #issue-details");
  await expect(active).toHaveText("Quick vote 1");
  await expect(header.getByText("Voting ad-hoc")).toHaveCount(0);
  const hand = await browser.newPage();
  try {
    await hand.goto(await invite(host));
    await hand.getByLabel("Your name").fill("Dana");
    await btn(hand, "Join session").click();
    const reveal = async (value: string) => {
      await btn(hand, "Vote " + value).click();
      await btn(host, "Reveal cards").click();
      await expect(btn(host, "Re-vote")).toBeVisible();
    };
    await reveal("3");
    const next = btn(host, "New quick vote");
    const retry = btn(host, "Re-vote");
    expect((await next.boundingBox())!.y).toBe((await retry.boundingBox())!.y);
    host.once("dialog", (dialog) => dialog.dismiss());
    await next.click();
    await expect(retry).toBeVisible();
    await retry.click();
    await expect(hand.getByRole("heading", { name: "Quick vote 1" })).toBeVisible();
    await reveal("5");
    await btn(host, "Accept estimate").click();
    await expect(host.getByText("Accepted · 5")).toBeVisible();
    await expect(header.locator(".pill")).toHaveText("Revealed");
    await next.click();
    await expect(hand.getByRole("heading", { name: "Quick vote 2" })).toBeVisible();
    await expect(btn(host, "Reveal cards")).toBeDisabled();
    await reveal("8");
    await btn(host, "Accept estimate").click();
    await expect(host.getByText("Accepted · 8")).toBeVisible();
    await btn(host, "Queue").click();
    const queue = host.getByRole("complementary", { name: "Queue" });
    const cards = queue.locator("ol li");
    await expect(cards).toHaveCount(2);
    await expect(cards.first()).toContainText("Quick vote 1");
    await expect(cards.last()).toContainText("Quick vote 2");
    await queue.getByRole("button", { name: "New quick vote" }).click();
    await expect(active).toHaveText("Quick vote 3");
    await expect(cards).toHaveCount(3);
    await btn(host, "Queue").click();
    await btn(host, "View summary").click();
    const items = host.locator("details > summary");
    await expect(items).toHaveCount(2);
    await expect(items.nth(0)).toContainText("Quick vote 1 · 2 reveals");
    await expect(items.nth(1)).toContainText("Quick vote 2 · 1 reveal");
  } finally {
    await hand.close();
  }
});
