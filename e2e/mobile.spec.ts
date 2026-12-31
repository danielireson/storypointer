import { hostCode } from "./session.ts";
import { expect, test, type Page } from "@playwright/test";
test.use({ hasTouch: true });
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
    await expect(
      host.getByText("Create a session, invite your team", { exact: false }),
    ).toBeInViewport({ ratio: 1 });
    await expect(action(host, "Join session")).toBeInViewport({ ratio: 1 });
    await action(host, "Create session").scrollIntoViewIfNeeded();
    await expect(action(host, "Create session")).toBeInViewport({ ratio: 1 });
    await action(host, "Create session").tap();
    await expect(host).toHaveURL(/\/host$/);
    await expect(action(host, "Copy join link")).toBeInViewport({ ratio: 1 });
    await inspect(host, "invite");
    const code = await hostCode(host);
    await hand.goto("/join");
    await hand.getByLabel("Session code").fill(code.toLowerCase());
    await hand.getByLabel("Your name").fill("River");
    await expect(action(hand, "Join session")).toBeEnabled();
    await inspect(hand, "join");
    await action(hand, "Join session").tap();
    await expect(host.locator("[data-seat] button")).toHaveCount(0);
    await action(hand, "Vote 3").tap();
    await expect(hand.locator("header .brand")).toHaveCSS("flex-direction", "row");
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
    await action(host, "Queue").tap();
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
    await action(host, "View summary").tap();
    await inspect(host, "summary");
    host.once("dialog", (d) => d.accept());
    await action(host, "Close session").tap();
    await expect(hand.getByText("Session has ended")).toBeVisible();
  } finally {
    await Promise.all([host.close(), hand.close()]);
  }
});

test("a pasted code, password retry and reconnect preserve a private phone vote", async ({
  page: host,
  browser,
  browserName,
}) => {
  test.setTimeout(200000);
  await host.setViewportSize({ width: 390, height: 844 });
  await host.goto("/");
  const password = "practice-room";
  await host.getByText("More options").click();
  await host.getByLabel("Session password").fill(password);
  await host.getByLabel("Estimation scale").selectOption("Custom");
  const labels = Array.from({ length: 64 }, (_, i) => "Size " + i);
  await host.getByLabel("Custom values (comma-separated)").fill(labels.join(","));
  await action(host, "Create session").click();
  await expect(host).toHaveURL(/\/host$/);
  const code = await hostCode(host);
  const hand = await browser.newPage({
    hasTouch: true,
    isMobile: browserName !== "firefox",
    viewport: { width: 320, height: 568 },
  });
  try {
    let connections = 0;
    let drop = () => {};
    await hand.routeWebSocket("**/socket.io/**", (socket) => {
      const server = socket.connectToServer();
      connections++;
      drop = () => {
        void server.close();
        void socket.close();
      };
    });
    await hand.goto("/join");
    const field = hand.getByLabel("Session code");
    await field.tap();
    const pasted = " " + code.toLowerCase() + "\n";
    if (browserName === "chromium") {
      await hand.context().grantPermissions(["clipboard-read", "clipboard-write"]);
      await hand.evaluate((value) => navigator.clipboard.writeText(value), pasted);
      await field.press("ControlOrMeta+v");
    } else
      await field.evaluate((el, text) => {
        const paste = new Event("paste", { bubbles: true, cancelable: true });
        Object.defineProperty(paste, "clipboardData", { value: { getData: () => text } });
        el.dispatchEvent(paste);
      }, pasted);
    await expect(field).toHaveValue(code);
    await hand.getByLabel("Your name").fill("River");
    await action(hand, "Join session").tap();
    const secret = hand.getByLabel("Session password");
    await secret.tap();
    await hand.setViewportSize({ width: 320, height: 272 });
    await secret.fill("wrong");
    await secret.scrollIntoViewIfNeeded();
    await expect(secret).toBeInViewport({ ratio: 1 });
    await action(hand, "Join session").tap();
    await expect(hand.getByRole("alert")).toHaveText("Incorrect password");
    await secret.fill(password);
    await action(hand, "Join session").tap();
    await hand.setViewportSize({ width: 320, height: 568 });
    await action(hand, "Vote Size 63").tap();
    const pick = action(hand, "Withdraw Size 63");
    await expect(pick).toBeEnabled();
    await inspect(hand, "long-deck");
    await host.bringToFront();
    const previous = connections;
    drop();
    await expect.poll(() => connections).toBeGreaterThan(previous);
    await hand.bringToFront();
    await expect(pick).toBeEnabled();
    await expect(host.getByText("1 / 1 voted")).toBeVisible();
    expect(await hand.evaluate(() => JSON.stringify(localStorage))).not.toContain(password);
    await action(host, "Reveal cards").tap();
    await expect(hand.getByText("Size 63 × 1")).toBeVisible();
    host.once("dialog", (d) => d.accept());
    await action(host, "View summary").tap();
    host.once("dialog", (d) => d.accept());
    await action(host, "Close session").tap();
  } finally {
    await hand.close();
  }
});

test("mobile host centers the brand and keeps every toolbar action on one line", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => {
    let copied = false;
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async () => {
          if (copied) throw new Error("Clipboard denied");
          copied = true;
        },
      },
    });
  });
  await page.goto("/");
  await action(page, "Create session").tap();
  await page.getByRole("button", { name: /Set discussion timer/ }).tap();
  await page.getByLabel("Discussion seconds").fill("3600");
  await action(page, "Set timer").tap();
  await expect(page.getByText("60:00")).toBeVisible();
  const check = async () => {
    const header = page.locator("header");
    await expect(header.getByRole("button").first()).toHaveCSS("transform", "none");
    const brand = header.locator(".brand");
    await expect(brand).toHaveCSS("text-align", "center");
    await expect(brand).toHaveCSS("flex-direction", "column");
    await expect(brand.locator("img")).toBeVisible();
    const box = (await brand.boundingBox())!;
    const width = page.viewportSize()!.width;
    expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(1);
    const controls = await header.getByRole("button").evaluateAll((nodes) =>
      nodes.map((node) => {
        const { x, y, width, height, right } = node.getBoundingClientRect();
        return { x, y, width, height, right };
      }),
    );
    expect(controls).toHaveLength(5);
    for (const control of controls) {
      expect(control.x).toBeGreaterThanOrEqual(0);
      expect(control.right).toBeLessThanOrEqual(width);
      expect(control.width).toBeGreaterThanOrEqual(44);
      expect(control.height).toBe(44);
      expect(control.y).toBe(controls[0]!.y);
    }
  };
  for (const width of [320, 360, 375, 390, 400, 430, 600, 667, 720]) {
    await page.setViewportSize({ width, height: width === 667 ? 320 : 740 });
    await check();
  }
  await page.setViewportSize({ width: 320, height: 568 });
  await action(page, "Copy join link").tap();
  await expect(action(page, "Copied")).toBeVisible();
  await check();
  await action(page, "Copied").tap();
  await expect(page.getByRole("textbox", { name: "Copy join link" })).toBeInViewport();
  await check();
});
