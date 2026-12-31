import { hostCode, invite } from "./session.ts";
import { io } from "socket.io-client";
import type { Reply } from "../packages/contracts/src/index.ts";
import { blockScene } from "./fallback.ts";
import { expect, test, type Page } from "@playwright/test";
const button = (p: Page, name: string) => p.getByRole("button", { name, exact: true });
async function checkWidth(page: Page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(1);
}
test("peak import, full labels and tablet drawer remain usable with a missing scene", async ({
  page: host,
  browser,
}) => {
  test.setTimeout(150000);
  await host.setViewportSize({ width: 1024, height: 768 });
  await blockScene(host);
  const hand = await browser.newPage({ viewport: { width: 320, height: 568 } });
  await host.goto("/");
  const deck = Array.from({ length: 64 }, (_, i) => String(i).padStart(32, "x"));
  await host.getByLabel("Estimation scale").selectOption("Custom");
  await host.getByLabel("Custom values (comma-separated)").fill(deck.join(","));
  await button(host, "Create session").click();
  await expect(host).toHaveURL(/\/host$/);
  await button(host, "Queue").click();
  const add = button(host, "Add issue");
  await expect(button(host, "Queue")).toBeInViewport();
  await expect(button(host, "Close queue")).toHaveCount(0);
  const quick = button(host, "New quick vote");
  await expect(quick).toBeFocused();
  await expect(host.getByText("No issues in the queue")).toHaveCount(0);
  const initial = button(host, "Quick vote 1");
  await expect(initial).toHaveAttribute("aria-current", "true");
  expect((await add.boundingBox())!.y).toBeLessThan((await initial.boundingBox())!.y);
  const quickBox = (await quick.boundingBox())!;
  const addBox = (await add.boundingBox())!;
  expect(quickBox.y).toBeCloseTo(addBox.y);
  expect(quickBox.width).toBeCloseTo(addBox.width);
  expect(quickBox.x + quickBox.width).toBeLessThan(addBox.x);
  await expect(host.getByRole("heading", { name: "Quick votes" })).toHaveCount(0);
  const participants = host.getByRole("heading", { name: "Participants", exact: true });
  await expect(participants).toHaveCount(0);
  await button(host, "Add issue").click();
  const issue = button(host, "Issue");
  await expect(issue).toBeVisible();
  const modeRow = (await issue.locator("..").boundingBox())!;
  let left = modeRow.x;
  for (const mode of ["Issue", "Paste", "CSV"]) {
    const box = (await button(host, mode).boundingBox())!;
    expect(box.x).toBeCloseTo(left);
    expect(box.y).toBeCloseTo(modeRow.y);
    left = box.x + box.width + 8;
  }
  const title = "T".repeat(500);
  const input = host.getByLabel("Title", { exact: true });
  await input.fill(title + "x");
  await expect(input).toHaveValue(title);
  await button(host, "CSV").click();
  const field = host.getByLabel("CSV contents");
  const batch =
    "title,url\n" +
    [
      title + "," + "https://example.org/".padEnd(2048, "x"),
      ...Array.from({ length: 99 }, (_, i) => i + "," + "https://example.org/".padEnd(500, "a")),
    ].join("\n");
  await field.fill(batch + "\nExtra,row");
  await expect(host.getByRole("alert")).toBeVisible();
  await button(host, "Edit contents").click();
  await expect(field).toBeFocused();
  await field.fill(batch);
  await button(host, "Add 100 issues").click();
  await expect(host.locator("aside ol > li")).toHaveCount(101);
  await button(host, "98").scrollIntoViewIfNeeded();
  await expect(button(host, "98")).toBeInViewport();
  const drawer = host.getByRole("complementary");
  expect((await drawer.boundingBox())!.width).toBeGreaterThan(320);
  for (const width of [1366, 1024]) {
    await host.setViewportSize({ width, height: 768 });
    await drawer.evaluate((el) => (el.scrollTop = el.scrollHeight));
    const last = button(host, "98");
    await expect(last).toBeInViewport({ ratio: 1 });
    await last.click({ trial: true });
    const box = (await last.boundingBox())!;
    expect(box.y + box.height).toBeGreaterThan(768 - 32);
  }
  const longTitle = button(host, title).getByTitle(title);
  await expect(longTitle).toHaveCSS("white-space", "nowrap");
  await expect(longTitle).toHaveCSS("text-overflow", "ellipsis");
  expect(await longTitle.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  await button(host, title).click();
  await expect(button(host, title)).toHaveAttribute("aria-current", "true");
  await host.keyboard.press("Escape");
  await expect(button(host, "Queue")).toBeFocused();
  const panel = host.locator("header .panel.row");
  for (const width of [320, 1141, 1366, 1024]) {
    await host.setViewportSize({ width, height: 768 });
    await expect(panel).toBeInViewport({ ratio: 1 });
    const detail = host.locator("#issue-details");
    const heading = detail.locator("strong");
    await expect(heading).toHaveText(title.slice(0, 120) + "…");
    await expect(heading).toHaveAttribute("title", title);
    await expect(heading).toHaveCSS("overflow-y", "hidden");
    const lines = await heading.evaluate(
      (el) => el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight),
    );
    expect(lines).toBeGreaterThan(0.95);
    expect(lines).toBeLessThanOrEqual(4.01);
    expect(lines).toBeCloseTo(Math.round(lines), 1);
    await expect(detail.getByRole("link")).toBeInViewport({ ratio: 1 });
    expect(await detail.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    const centers = await panel.locator("strong, .pill, .mono").evaluateAll((items) =>
      items.map((item) => {
        const box = item.getBoundingClientRect();
        return box.y + box.height / 2;
      }),
    );
    expect(centers).toHaveLength(3);
    expect(Math.max(...centers) - Math.min(...centers)).toBeLessThan(1);
    await checkWidth(host);
  }
  await expect(panel.getByRole("button")).toHaveCount(0);
  await expect(host.locator("#issue-details a")).toHaveAttribute(
    "href",
    "https://example.org/".padEnd(2048, "x"),
  );
  await hand.goto(await invite(host));
  await hand.getByLabel("Your name").fill("W".repeat(40));
  await button(hand, "Join session").click();
  const privateTitle = hand.getByRole("heading", { name: title, exact: true });
  await expect(privateTitle).toHaveText(title.slice(0, 120) + "…");
  await expect(privateTitle).toHaveAttribute("title", title);
  await expect(privateTitle).toHaveCSS("-webkit-line-clamp", "4");
  await expect(privateTitle).toHaveCSS("overflow-y", "hidden");
  expect(
    await privateTitle.evaluate(
      (el) => el.clientHeight / parseFloat(getComputedStyle(el).lineHeight),
    ),
  ).toBeCloseTo(4, 1);
  await expect(hand.getByRole("link", { name: "Open link" })).toBeInViewport();
  await expect(hand.getByRole("region", { name: "Your cards" }).getByRole("button")).toHaveCount(
    65,
  );
  await checkWidth(hand);
  const label = deck.at(-1)!;
  const preview = hand.getByRole("region", { name: "Your secret pick" });
  const height = (await preview.boundingBox())!.height;
  await button(hand, "Vote " + label).click();
  await expect(button(hand, "Withdraw " + label)).toBeVisible();
  expect((await preview.boundingBox())!.height).toBe(height);
  expect(await preview.evaluate((el) => el.scrollHeight <= el.clientHeight)).toBe(true);
  await button(host, "Reveal cards").click();
  await expect(host.locator("[data-seat]")).toContainText(label);
  await checkWidth(hand);
  await checkWidth(host);
  await host.getByLabel("Final estimate").selectOption(label);
  await button(host, "Accept estimate").click();
  await expect(host.getByText("Accepted · " + label)).toBeVisible();
  await button(host, "View summary").click();
  await expect(host.locator("details")).toHaveCount(100);
  await checkWidth(host);
  await hand.close();
});

test("long estimates fit their own rows in a compact roster", async ({ page, baseURL }) => {
  await blockScene(page);
  await page.goto("/");
  await page.getByLabel("Estimation scale").selectOption("Custom");
  const label = "W".repeat(32);
  await page.getByLabel("Custom values (comma-separated)").fill("Small," + label);
  await button(page, "Create session").click();
  await expect(page).toHaveURL(/\/host$/);
  const code = await hostCode(page);
  const guests = Array.from({ length: 25 }, () => io(baseURL, { transports: ["websocket"] }));
  try {
    await Promise.all(
      guests.map(async (socket, i) => {
        const r: Reply = await socket.timeout(10000).emitWithAck("command", {
          id: crypto.randomUUID(),
          command: { type: "join", name: "W".repeat(38) + i, code },
        });
        await socket.timeout(10000).emitWithAck("command", {
          id: crypto.randomUUID(),
          instance: r.credentials!.instance,
          command: { type: "pick", round: 1, value: i % 2 ? label : "Small" },
        });
      }),
    );
    await expect(page.getByText("25 / 25 voted")).toBeVisible();
    await button(page, "Reveal cards").click();
    await expect(button(page, "Re-vote")).toBeVisible();
    await page.setViewportSize({ width: 375, height: 740 });
    const roster = page.getByRole("list", { name: "Table roster" });
    const issue = page.locator("[data-scene] #issue-details");
    const bounds = (await roster.boundingBox())!;
    const details = (await issue.boundingBox())!;
    expect(details.y + details.height).toBeLessThanOrEqual(bounds.y + 1);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(
      (await page.locator("footer").boundingBox())!.y,
    );
    expect(await roster.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
    await button(page, "Queue").click();
    for (const width of [1280, 1366, 1920]) {
      await page.setViewportSize({ width, height: 720 });
      const seats = page.locator("[data-seat]");
      await expect(seats).toHaveCount(25);
      expect(
        await seats.evaluateAll((rows) =>
          rows.every((row) => {
            const rect = row.getBoundingClientRect();
            return Array.from(row.children).every((el) => {
              const child = el.getBoundingClientRect();
              return (
                child.bottom <= rect.bottom &&
                child.right <= rect.right &&
                el.scrollWidth <= el.clientWidth + 1 &&
                el.scrollHeight <= el.clientHeight + 1
              );
            });
          }),
        ),
      ).toBe(true);
    }
  } finally {
    guests.forEach((socket) => socket.close());
  }
});

test("small touch controllers preserve bottom insets and zoom while voting", async ({
  page: host,
  browser,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "The inset override uses Chrome DevTools.");
  await blockScene(host);
  await host.goto("/");
  await button(host, "Create session").click();
  await expect(host).toHaveURL(/\/host$/);
  const hand = await browser.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  });
  try {
    const cdp = await hand.context().newCDPSession(hand);
    await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { bottom: 34 } });
    await hand.goto(await invite(host));
    const name = hand.getByLabel("Your name");
    await name.tap();
    await hand.setViewportSize({ width: 320, height: 272 });
    await name.fill("Touch");
    await name.scrollIntoViewIfNeeded();
    await expect(name).toBeFocused();
    await expect(name).toBeInViewport({ ratio: 1 });
    await button(hand, "Join session").tap();
    await hand.setViewportSize({ width: 320, height: 568 });
    await button(hand, "Vote 3").tap();
    await expect(button(hand, "Withdraw 3")).toBeVisible();
    await expect(hand.locator("main")).toHaveCSS("padding-bottom", "34px");
    await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
    await expect.poll(() => hand.evaluate(() => visualViewport?.scale)).toBeCloseTo(2);
    await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 });
    await button(hand, "Vote 8").tap();
    await expect(button(hand, "Withdraw 8")).toBeVisible();
    await checkWidth(hand);
    await button(host, "Reveal cards").click();
    await expect(hand.getByText("8 × 1")).toBeVisible();
    await checkWidth(hand);
  } finally {
    await hand.close();
  }
});

test("the private pick and deck stay in place when selecting, swapping and withdrawing", async ({
  page: host,
  context,
}) => {
  await blockScene(host);
  await host.goto("/");
  await button(host, "Create session").click();
  const hand = await context.newPage();
  await hand.goto(await invite(host));
  await hand.getByLabel("Your name").fill("Robin");
  await button(hand, "Join session").click();
  const pick = hand.getByRole("region", { name: "Your secret pick" });
  const deck = hand.getByRole("region", { name: "Your cards" });
  await expect(deck).toBeVisible();
  await hand.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [667, 320],
    [1280, 1024],
  ] as const) {
    await hand.setViewportSize({ width, height });
    const layout = async () =>
      Promise.all(
        [pick, deck].map((el) =>
          el.evaluate((node) => {
            const rect = node.getBoundingClientRect();
            return [rect.y + scrollY, rect.height];
          }),
        ),
      );
    const before = await layout();
    for (const [name, next] of [
      ["Vote 3", "Withdraw 3"],
      ["Vote 8", "Withdraw 8"],
      ["Withdraw 8", "Vote 8"],
    ] as const) {
      await button(hand, name).click();
      await expect(button(hand, next)).toBeEnabled();
      expect(await layout(), width + "px: " + name).toEqual(before);
      expect(await pick.evaluate((el) => el.scrollHeight <= el.clientHeight)).toBe(true);
    }
  }
});
