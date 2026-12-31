import { invite } from "./session.ts";
import { test, expect, type Page } from "@playwright/test";
import { blockScene } from "./fallback.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const shot = async (page: Page, name: string) => {
  if (process.env.CAPTURE)
    await page.screenshot({ path: "tmp/discussion-" + name + ".png", fullPage: true });
};
async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}
test("players privately flag scope and a minority dependency across reveals", async ({
  page: host,
  browser,
  browserName,
}) => {
  test.setTimeout(360000);
  if (browserName === "chromium")
    await host.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await host.setViewportSize({ width: 1280, height: 720 });
  await blockScene(host);
  await host.goto("/");
  await button(host, "Create session").click();
  await expect(host).toHaveURL(/\/host$/);
  const hands: Page[] = [];
  try {
    const link = await invite(host);
    const votes = ["3", "5", "5", "8", "?"];
    await Promise.all(
      votes.map(async (value, i) => {
        const hand = await browser.newPage({
          viewport: { width: i === 0 ? 320 : 390, height: i === 0 ? 568 : 844 },
          hasTouch: true,
          reducedMotion: "reduce",
        });
        hands[i] = hand;
        await hand.goto(link);
        await hand.getByLabel("Your name").fill("Player " + i);
        await button(hand, "Join session").click();
        await button(hand, "Vote " + value).click();
      }),
    );
    const first = hands[0]!;
    for (const scope of [3, 4]) {
      await expect(host.getByText("5 / 5 voted")).toBeVisible();
      await button(host, "Reveal cards").click();
      await button(host, "Ask the team").click();
      await expect(button(host, "Reveal reasons")).toBeDisabled();
      await button(first, "Dependencies").tap();
      await expect(button(first, "Dependencies")).toHaveAttribute("aria-pressed", "true");
      await first.reload();
      await expect(button(first, "Dependencies")).toHaveAttribute("aria-pressed", "true");
      await button(first, "Clear choice").tap();
      await expect(host.getByText(/0 responses/)).toBeVisible();
      await Promise.all(hands.map((h, i) => button(h, i < scope ? "Scope" : "Dependencies").tap()));
      await expect(host.getByText("5 responses")).toBeVisible();
      await fits(first);
      await first.evaluate(() => scrollTo(0, 0));
      await expect(button(first, "Clear choice")).toBeInViewport({ ratio: 1 });
      await shot(first, "phone");
      await host.reload();
      await expect(host.getByText("5 responses")).toBeVisible();
      await expect(host.getByText("Dependencies", { exact: true })).toHaveCount(0);
      await button(host, "Reveal reasons").focus();
      await host.keyboard.press("Enter");
      const board = host.getByRole("region", { name: "Reasons" });
      await expect(board.getByRole("article")).toHaveCount(2);
      await expect(board.getByRole("article").first()).toContainText("Scope" + scope);
      await expect(board.getByRole("article").last()).toContainText("Dependencies" + (5 - scope));
      await expect(first.getByText("What needs to happen first?")).toBeVisible();
      await first.reload();
      await expect(first.getByText("What needs to happen first?")).toBeVisible();
      await expect(button(first, "Scope")).toHaveCount(0);
      await fits(first);
      await button(host, "Queue").click();
      await fits(host);
      await shot(host, "results");
      await button(host, "Queue").click();
      await button(host, "Re-vote").click();
      await expect(board).toHaveCount(0);
      await Promise.all(hands.map((h) => button(h, "Vote 5").tap()));
    }
    await expect(host.getByText("5 / 5 voted")).toBeVisible();
    await button(host, "Reveal cards").click();
    await button(host, "Accept estimate").click();
    await expect(host.getByText("Accepted · 5")).toBeVisible();
    await button(host, "View summary").click();
    await expect(host.getByText(/3 reveals/)).toBeVisible();
    await host.locator("summary").click();
    const comparison = host.getByRole("table", { name: "Last two reveals" });
    await expect(comparison.getByRole("columnheader", { name: /Round 3/ })).toBeVisible();
    await host.setViewportSize({ width: 320, height: 568 });
    await fits(host);
    await shot(host, "comparison");
    if (browserName === "chromium") {
      await button(host, "Copy summary").click();
      expect(await host.evaluate(() => navigator.clipboard.readText())).toBe("Quick vote 1 — 5");
    }
    host.once("dialog", (d) => d.accept());
    await button(host, "Close session").click();
    await expect(first.getByText("Session has ended")).toBeVisible();
  } finally {
    await Promise.all(hands.map((p) => p.close()));
  }
});
