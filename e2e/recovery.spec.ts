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
  await host.route("**/Scene-*.js", (route) => route.abort());
  const h = await interrupt(host);
  await host.goto("/");
  h.drop("create");
  await button(host, "Create table").click();
  await expect(host).toHaveURL(/host\?room=/);
  expect(h.sent).toEqual(["create", "recover"]);
  const hand = await browser.newPage();
  const p = await interrupt(hand);
  await hand.goto(host.url().replace("/host?", "/join?"));
  await hand.getByLabel("Your name").fill("Rin");
  p.drop("join");
  await button(hand, "Join table").click();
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
  await host.route("**/Scene-*.js", (route) => route.abort());
  await host.goto("/");
  await button(host, "Create table").click();
  await expect(host).toHaveURL(/host\?room=/);
  const url = host.url().replace("/host?", "/join?");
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
  await button(p, "Join table").click();
  await expect(p.getByText(/Storage unavailable/)).toBeVisible();
  await button(p, "Vote 5").click();
  await expect(button(p, "Withdraw 5")).toBeVisible();
  const other = await browser.newContext();
  const first = await other.newPage();
  await first.goto(url);
  await first.getByLabel("Your name").fill("Kim");
  await button(first, "Join table").click();
  await expect(button(first, "Vote 3")).toBeEnabled();
  expect(await first.evaluate(() => history.state)).toBeNull();
  await first.close();
  host.once("dialog", (d) => d.accept());
  await button(host, "Close room").click();
  await expect(p.getByText("This room has ended")).toBeVisible();
  const returned = await other.newPage();
  await returned.goto(url);
  await expect(returned.getByText("This room has ended")).toBeVisible();
  expect(await returned.evaluate(() => localStorage.length)).toBe(0);
  await other.close();
  await p.close();
});
