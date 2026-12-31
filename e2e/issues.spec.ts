import { invite } from "./session.ts";
import { test, expect, type Page } from "@playwright/test";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
test("import, navigate, accept, revisit, copy, resume and close", async ({
  browser,
  page: host,
}) => {
  test.setTimeout(150000);
  await host.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await host.setViewportSize({ width: 1366, height: 768 });
  const outbound: string[] = [];
  host.on("request", (r) => {
    if (r.url().includes("example.org")) outbound.push(r.url());
  });
  await host.goto("/");
  await button(host, "Create session").click();
  await expect(host).toHaveURL(/\/host$/);
  await expect(host).toHaveTitle("Host session – Storypointer");
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto(await invite(host));
  await p.getByLabel("Your name").fill("Private voter");
  await button(p, "Join session").click();
  await expect(p).toHaveTitle("Voting – Storypointer");
  await button(p, "Vote 3").click();
  await button(host, "Queue").click();
  await button(host, "Add issue").click();
  await button(host, "CSV").click();
  await host.getByLabel("CSV contents").fill("url\nhttps://example.org");
  await expect(host.getByRole("alert")).toBeVisible();
  await host.getByLabel("CSV file").setInputFiles({
    name: "issues.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("title,url\nImprove search,https://example.org\nUnvoted,"),
  });
  await button(host, "Add 2 issues").click();
  await button(host, "Move Improve search down").click();
  await expect(button(host, "Move Improve search down")).toBeDisabled();
  host.once("dialog", (d) => d.dismiss());
  await button(host, "Improve search").click();
  await expect(button(p, "Withdraw 3")).toBeVisible();
  host.once("dialog", (d) => d.accept());
  await button(host, "Improve search").click();
  await expect(p.getByRole("heading", { name: "Improve search" })).toBeVisible();
  await button(host, "Queue").click();
  await expect(host.locator("header")).not.toContainText("Improve search");
  const details = host.locator("[data-scene] #issue-details");
  await expect(details.locator("strong")).toHaveText("Improve search");
  await expect(p.getByRole("link", { name: "Open link" })).toHaveAttribute(
    "href",
    "https://example.org",
  );
  await expect(details.getByRole("link")).toHaveAttribute("href", "https://example.org");
  await expect(details.getByRole("link")).toHaveCSS("text-decoration-line", "none");
  await expect(details).toHaveCSS("row-gap", "8px");
  await details.getByRole("link").click({ trial: true });
  await button(p, "Vote 5").click();
  await button(host, "Reveal cards").click();
  await expect(host.getByLabel("Final estimate")).toHaveValue("5");
  await button(host, "Accept estimate").click();
  await expect(host.getByText("Accepted · 5")).toBeVisible();
  await button(host, "Re-vote").click();
  await button(p, "Vote 8").click();
  await button(host, "Reveal cards").click();
  await button(host, "Accept estimate").click();
  await expect(host.getByText("Accepted · 8")).toBeVisible();
  await button(host, "View summary").click();
  await expect(host.getByText("Round history")).toBeVisible();
  await expect(host).toHaveTitle("Session summary – Storypointer");
  const title = (await host.locator("h1").boundingBox())!;
  const resume = (await button(host, "Resume session").boundingBox())!;
  expect(resume.y).toBeGreaterThan(title.y + title.height);
  expect(resume.x).toBeCloseTo(title.x);
  for (const label of ["Close session", "Copy summary"]) {
    expect((await button(host, label).boundingBox())!.y).toBeCloseTo(resume.y);
  }
  await host.reload();
  await expect(host.getByText(/Improve search/)).toBeVisible();
  await host.locator("summary").filter({ hasText: "Improve search" }).click();
  await expect(host.getByText("5 × 1")).toBeVisible();
  await expect(host.getByText("8 × 1")).toBeVisible();
  if (process.env.CAPTURE) await host.screenshot({ path: "tmp/wrap.png" });
  await button(host, "Copy summary").click();
  expect(await host.evaluate(() => navigator.clipboard.readText())).toBe(
    "Improve search — 8\nUnvoted — Unresolved",
  );
  await button(host, "Resume session").click();
  await expect(host).toHaveTitle("Host session – Storypointer");
  await expect(button(p, "Vote 3")).toBeEnabled();
  expect(outbound).toEqual([]);
  await button(host, "View summary").click();
  host.once("dialog", (d) => d.accept());
  await button(host, "Close session").click();
  await expect(p.getByText("Session has ended")).toBeVisible();
  await expect(p).toHaveTitle("Session has ended – Storypointer");
  await p.close();
});
test("queue edits stay in sync between tabs and active votes stay attached to their item", async ({
  page,
  context,
  browser,
}) => {
  await page.goto("/");
  await button(page, "Create session").click();
  await expect(page).toHaveURL(/\/host$/);
  const mirror = await context.newPage();
  await mirror.goto(page.url());
  await button(mirror, "Queue").click();
  await button(page, "Queue").click();
  await button(page, "Add issue").click();
  await expect(page.getByLabel("Description")).toHaveCount(0);
  await page.getByLabel("Title").fill("Do not save");
  await button(page, "Cancel").click();
  await expect(mirror.getByText("Do not save")).toHaveCount(0);
  await button(page, "Add issue").click();
  await button(page, "Paste").click();
  await page.getByLabel("One title or URL per line").fill("First\nSecond");
  await button(page, "Add 2 issues").dblclick();
  await expect(button(mirror, "First")).toHaveCount(1);
  await button(mirror, "Move Second up").click();
  await expect(button(page, "Move First up")).toBeEnabled();
  await button(page, "First").click();
  await mirror.reload();
  await expect(mirror.locator("#issue-details strong")).toHaveText("First");
  const hand = await browser.newPage();
  await hand.goto(await invite(page));
  await hand.getByLabel("Your name").fill("Alice");
  await button(hand, "Join session").click();
  await button(hand, "Vote 8").click();
  await button(mirror, "Reveal cards").click();
  await expect(button(page, "Second")).toBeDisabled();
  await button(page, "Re-vote").click();
  await button(hand, "Vote 5").click();
  await button(mirror, "Reveal cards").click();
  await button(page, "Accept estimate").click();
  await expect(page.getByText("Accepted · 5")).toBeVisible();
  await button(page, "Second").click();
  await expect(hand.getByRole("heading", { name: "Second" })).toBeVisible();
  await expect(button(hand, "Vote 5")).toHaveAttribute("aria-pressed", "false");
  await page.locator("aside li button").filter({ hasText: "First" }).first().click();
  await expect(hand.getByText("Accepted · 5")).toBeVisible();
  await button(mirror, "View summary").click();
  const first = mirror
    .locator("summary")
    .filter({ has: mirror.getByText("First", { exact: true }) });
  await expect(first).toBeVisible();
  await expect(first).toContainText("2 reveals");
  await hand.close();
});

test("quick votes can be moved and removed on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await page.getByLabel("Session name").fill("Planning");
  await button(page, "Create session").click();
  await expect(page.locator("header .panel strong")).toHaveText("Planning");
  const active = page.locator("#issue-details strong");
  await expect(active).toHaveText("Quick vote 1");
  const summary = button(page, "View summary");
  await expect(summary.locator('svg[aria-hidden="true"]')).toBeVisible();
  expect(await summary.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await button(page, "Queue").click();
  const cards = page.locator("aside ol li");
  await expect(cards).toHaveCount(1);
  const quick = button(page, "New quick vote");
  const add = button(page, "Add issue");
  for (const action of [quick, add]) {
    await expect(action.locator('svg[aria-hidden="true"]')).toBeVisible();
    expect(await action.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
  const quickBox = (await quick.boundingBox())!;
  const addBox = (await add.boundingBox())!;
  expect(quickBox.y).toBeCloseTo(addBox.y);
  expect(quickBox.width).toBeCloseTo(addBox.width);
  expect(quickBox.height).toBe(44);
  await quick.click();
  await expect(active).toHaveText("Quick vote 2");
  await button(page, "Move Quick vote 2 up").click();
  await expect(active).toHaveText("Quick vote 2");
  await expect(cards.first()).toHaveText("Quick vote 2");
  const remove = button(page, "Remove Quick vote 2 from queue");
  page.once("dialog", (d) => d.dismiss());
  await remove.click();
  await expect(cards).toHaveCount(2);
  page.once("dialog", (d) => d.accept());
  await remove.click();
  await expect(active).toHaveText("Quick vote 1");
  page.once("dialog", (d) => d.accept());
  await button(page, "Remove Quick vote 1 from queue").click();
  await expect(active).toHaveText("Quick vote 3");
  await expect(cards).toHaveCount(1);
  expect(await page.locator("aside").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.reload();
  await expect(active).toHaveText("Quick vote 3");
});

test("adding issues scrolls the queue to the newest card without changing the active issue", async ({
  page,
}) => {
  await page.goto("/");
  await button(page, "Create session").click();
  await button(page, "Queue").click();
  const queue = page.getByRole("complementary", { name: "Queue" });
  async function expectLast(title: string) {
    await expect(button(page, title)).toBeInViewport({ ratio: 1 });
    await expect
      .poll(() => queue.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop))
      .toBeLessThan(1);
  }
  await button(page, "Add issue").click();
  await button(page, "Paste").click();
  await page
    .getByLabel("One title or URL per line")
    .fill(Array.from({ length: 30 }, (_, i) => "Task " + (i + 1)).join("\n"));
  await button(page, "Add 30 issues").click();
  await expectLast("Task 30");
  await button(page, "Add issue").click();
  await page.getByLabel("Title", { exact: true }).fill("Last issue");
  await button(page, "Save issue").click();
  await expectLast("Last issue");
  await expect(button(page, "Quick vote 1")).toHaveAttribute("aria-current", "true");
  await button(page, "New quick vote").click();
  await expectLast("Quick vote 2");
  await button(page, "Task 1").click();
  await expect(button(page, "Task 1")).toHaveAttribute("aria-current", "true");
  await expect(button(page, "Task 1")).toBeInViewport({ ratio: 1 });
});
