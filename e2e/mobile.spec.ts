import { expect, test, type Page } from "@playwright/test";
const action = (p: Page, name: string) => p.getByRole("button", { name, exact: true });
const widths = [320, 375, 390, 430];
async function inspect(p: Page, label: string) {
  await p.evaluate(() => document.fonts.ready);
  const metrics = await p.evaluate(() => ({
    width: innerWidth,
    overflow: document.documentElement.scrollWidth - innerWidth,
    clipped: [...document.querySelectorAll("button,input,select")]
      .filter((el) => {
        const box = el.getBoundingClientRect();
        return box.width > 0 && (box.left < -1 || box.right > innerWidth + 1);
      })
      .map((el) => el.getAttribute("aria-label") || el.textContent),
  }));
  if (process.env.CAPTURE)
    await p.screenshot({
      path: "tmp/mobile-" + label + "-" + metrics.width + ".png",
      fullPage: false,
    });
  expect.soft(metrics.overflow, label).toBeLessThanOrEqual(0);
  expect.soft(metrics.clipped, label).toEqual([]);
}
test("a touch host and private hand can finish a round at phone widths", async ({
  browser,
  browserName,
}) => {
  test.setTimeout(240000);
  const host = await browser.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    isMobile: browserName !== "firefox",
    reducedMotion: "reduce",
  });
  const hand = await browser.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    isMobile: browserName !== "firefox",
    reducedMotion: "reduce",
  });
  try {
    await host.goto("/");
    await inspect(host, "home");
    await expect(action(host, "Create table")).toBeInViewport({ ratio: 1 });
    await expect(action(host, "Join table")).toBeInViewport({ ratio: 1 });
    await action(host, "Create table").tap();
    await expect(host).toHaveURL(/host\?room=/);
    await expect(host.getByText("Join table", { exact: true })).toBeVisible();
    await inspect(host, "invite");
    const code = new URL(host.url()).searchParams.get("room")!;
    await hand.goto("/join");
    await hand.getByLabel("Room code").fill(code.toLowerCase());
    await hand.getByLabel("Your name").fill("River");
    await expect(action(hand, "Join table")).toBeEnabled();
    await inspect(hand, "join");
    await action(hand, "Join table").tap();
    await action(hand, "Vote 3").tap();
    await expect(action(hand, "Withdraw 3")).toBeVisible();
    for (const width of widths) {
      await hand.setViewportSize({ width, height: width === 320 ? 568 : 780 });
      await inspect(hand, "hand");
      expect(
        await hand
          .getByRole("region", { name: "Your cards" })
          .getByRole("button")
          .evaluateAll(
            (nodes) =>
              nodes.length > 0 &&
              nodes.every(
                (el) =>
                  el.getBoundingClientRect().width >= 44 && el.getBoundingClientRect().height >= 44,
              ),
          ),
      ).toBe(true);
    }
    await hand.setViewportSize({ width: 667, height: 320 });
    await hand.evaluate(() => scrollTo(0, 0));
    await inspect(hand, "landscape");
    await expect(action(hand, "Vote 5")).toBeInViewport({ ratio: 1 });
    await action(hand, "Vote 5").tap();
    await expect(action(hand, "Withdraw 5")).toBeVisible();
    await hand.reload();
    await expect(action(hand, "Withdraw 5")).toBeVisible();
    await action(host, "Queue").tap();
    await action(host, "Add issue").tap();
    await host
      .getByLabel("Title", { exact: true })
      .fill("Review a long ticket with the team on a phone");
    await inspect(host, "editor");
    await action(host, "Save issue").tap();
    await action(host, "Close queue").tap();
    await action(host, "Reveal cards").tap();
    await expect(action(host, "Re-vote")).toBeVisible();
    for (const width of widths) {
      await host.setViewportSize({ width, height: width === 320 ? 568 : 780 });
      await host.evaluate(() => scrollTo(0, 0));
      await inspect(host, "host");
      await expect(action(host, "Accept estimate")).toBeInViewport({ ratio: 1 });
      const seat = host.locator("[data-seat]").first();
      expect(
        await seat.evaluate((el) => {
          const [name, card] = Array.from(el.children, (c) => c.getBoundingClientRect());
          return name!.right <= card!.left || name!.bottom <= card!.top;
        }),
      ).toBe(true);
    }
    await action(host, "Accept estimate").tap();
    await expect(host.getByText("Accepted · 5")).toBeVisible();
    await action(host, "Summary").tap();
    await inspect(host, "summary");
    host.once("dialog", (d) => d.accept());
    await action(host, "Close room").tap();
    await expect(hand.getByText("This room has ended")).toBeVisible();
  } finally {
    await Promise.all([host.close(), hand.close()]);
  }
});
