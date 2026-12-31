import { invite } from "./session.ts";
import { test, expect, type Page } from "@playwright/test";
import { blockScene } from "./fallback.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const shot = async (page: Page, name: string) => {
  if (process.env.CAPTURE)
    await page.screenshot({ path: "tmp/comparison-" + name + ".png", fullPage: true });
};
async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}
test("compare repeated reveals after a split vote and copy the accepted estimate", async ({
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
    for (let attempt = 1; attempt <= 2; attempt++) {
      await expect(host.getByText("5 / 5 voted")).toBeVisible();
      await button(host, "Reveal cards").click();
      await expect(button(host, "Re-vote")).toBeVisible();
      await expect(button(host, "Ask the team")).toHaveCount(0);
      await expect(button(host, "Accept estimate")).toBeEnabled();
      if (attempt === 1) {
        await first.reload();
        await expect(first.getByText("5.25")).toBeVisible();
        await expect(host.getByText("5.25")).toBeVisible();
      }
      await fits(first);
      await button(host, "Queue").click();
      await fits(host);
      await shot(host, "results");
      await button(host, "Queue").click();
      await button(host, "Re-vote").click();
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
