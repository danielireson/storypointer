import { blockScene } from "./fallback.ts";
import { test, expect, type Page } from "@playwright/test";

const btn = (p: Page, name: string) => p.getByRole("button", { name, exact: true });
function gate(page: Page) {
  let blocked = "";
  let release: (() => void) | undefined;
  const seen: string[] = [];
  const register = page.routeWebSocket("**/socket.io/**", (socket) => {
    const server = socket.connectToServer();
    socket.onMessage((message) => {
      if (
        typeof message === "string" &&
        message.startsWith("42") &&
        message.includes('["command",')
      ) {
        const { type } = JSON.parse(message.slice(message.indexOf("[")))[1].command;
        seen.push(type);
        if (type === blocked) {
          release = () => server.send(message);
          return;
        }
      }
      server.send(message);
    });
  });
  return {
    register,
    hold(type: string) {
      blocked = type;
    },
    async resume() {
      await expect.poll(() => !!release).toBe(true);
      blocked = "";
      release!();
      release = undefined;
    },
    seen,
  };
}
test("a slow create, join and private swap do not admit duplicate actions", async ({
  page: host,
  browser,
}) => {
  const p = await browser.newPage({ viewport: { width: 320, height: 568 } });
  await blockScene(host);
  const h = gate(host),
    v = gate(p);
  await Promise.all([h.register, v.register]);
  await host.goto("/");
  h.hold("create");
  await btn(host, "Create session").dblclick();
  await expect(btn(host, "Creating session…")).toBeDisabled();
  await h.resume();
  await expect(host).toHaveURL(/host\?room=/);
  expect(h.seen.filter((x) => x === "create")).toHaveLength(1);
  await p.goto(host.url().replace("/host?", "/join?"));
  await p.getByLabel("Your name").fill("Player");
  v.hold("join");
  await btn(p, "Join session").dblclick();
  await expect(btn(p, "Joining session…")).toBeDisabled();
  await v.resume();
  await btn(p, "Vote 3").click();
  await expect(btn(p, "Withdraw 3")).toBeEnabled();
  expect(v.seen.filter((x) => x === "join")).toHaveLength(1);
  v.hold("pick");
  await btn(p, "Vote 8").click();
  await expect(p.getByText("Sending 8…")).toBeVisible();
  await expect(btn(p, "Withdraw 3")).toHaveAttribute("aria-pressed", "true");
  await expect(btn(p, "Vote 5")).toBeDisabled();
  await v.resume();
  await expect(btn(p, "Withdraw 8")).toBeEnabled();
  await btn(host, "Reveal cards").click();
  await expect(btn(p, "Vote 8")).toBeDisabled();
  await btn(p, "Vote 5").click();
  await expect(p.getByText("5 × 1")).toBeVisible();
  await btn(host, "Re-vote").click();
  await expect(btn(p, "Vote 5")).toHaveAttribute("aria-pressed", "false");
  await expect(host.locator("[data-seat]")).not.toContainText("5");
  expect(v.seen.filter((x) => x === "pick")).toHaveLength(3);
  await p.close();
});

test("only submitting the join form checks the session and asks for a password", async ({
  page: host,
  browser,
}) => {
  await blockScene(host);
  await host.goto("/");
  await host.getByLabel("Session name").fill("Replacement table");
  await host.getByText("More options").click();
  await host.getByLabel("Session password").fill("synthetic");
  await btn(host, "Create session").click();
  await expect(host).toHaveURL(/host\?room=/);
  const code = new URL(host.url()).searchParams.get("room")!;
  const hand = await browser.newPage();
  const entry = gate(hand);
  await entry.register;
  await hand.goto("/join");

  const input = hand.getByLabel("Session code");
  await input.fill(code === "ABCD23" ? "ABCD24" : "ABCD23");
  await input.fill(code);
  await hand.getByLabel("Your name").fill("Dana");
  await expect(btn(hand, "Join session")).toBeEnabled();
  expect(entry.seen).toEqual([]);
  await expect(hand.getByLabel("Session password")).toHaveCount(0);
  await btn(hand, "Join session").click();
  await expect(hand.getByLabel("Session password")).toBeFocused();
  await expect(hand.getByRole("alert")).toHaveCount(0);
  expect(entry.seen).toEqual(["join"]);
  await hand.getByLabel("Session password").fill("synthetic");
  await input.fill("ABC");
  await expect(hand.getByLabel("Session password")).toHaveCount(0);
  await hand.close();
});
