import { test, expect } from "@playwright/test";
import { blockScene } from "./fallback.ts";
import { hostCode } from "./session.ts";

test("only /join reads the session parameter", async ({ page }) => {
  for (const path of ["/?session=ABC234", "/host?session=ABC234", "/join?room=ABC234"]) {
    await page.goto(path);
    await expect(page.getByLabel("Session code")).toHaveValue("");
  }
  await page.goto("/join?session=abc234");
  await expect(page.getByLabel("Session code")).toHaveValue("ABC234");
  await page.getByRole("link", { name: /Storypointer/ }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByLabel("Session code")).toHaveValue("");
});

test("host tabs keep independent sessions without exposing codes in the URL", async ({
  context,
  page: first,
}) => {
  const second = await context.newPage();
  for (const [index, host] of [first, second].entries()) {
    await blockScene(host);
    await host.goto("/");
    await host.getByLabel("Session name").fill("Team " + index);
    await host.getByRole("button", { name: "Create session" }).click();
    await expect(host).toHaveURL("/host");
    await expect(host.locator("header")).toContainText("Team " + index);
  }
  const code = await hostCode(first);
  await first.reload();
  await expect(first.locator("header")).toContainText("Team 0");
  const other = await context.newPage();
  await blockScene(other);
  await other.goto("/host?session=" + code);
  await expect(other).toHaveURL("/host");
  await expect(other.locator("header")).toContainText("Team 1");
  await other.getByRole("link", { name: /Storypointer/ }).click();
  await expect(other).toHaveURL("/");
  await expect(second.getByRole("button", { name: "View summary" })).toBeEnabled();
});

test("short pages center vertically and overflowing forms start at the top", async ({
  page,
  context,
}) => {
  async function centered(view: typeof page) {
    await view.evaluate(() => document.fonts.ready);
    const box = (await view.locator("main").boundingBox())!;
    expect(box.y).toBeGreaterThan(0);
    expect(box.y * 2 + box.height).toBeCloseTo(view.viewportSize()!.height, 0);
  }
  await blockScene(page);
  await page.setViewportSize({ width: 1280, height: 1440 });
  await page.goto("/");
  const create = page.getByRole("button", { name: "Create session" });
  await expect(create).toBeEnabled();
  await centered(page);
  await page.getByText("More options").click();
  await page.setViewportSize({ width: 375, height: 568 });
  await expect(page.locator("header .brand")).toBeInViewport({ ratio: 1 });
  await create.scrollIntoViewIfNeeded();
  await expect(create).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 1280, height: 1100 });
  await create.click();
  const code = await hostCode(page);
  const hand = await context.newPage();
  await hand.setViewportSize({ width: 390, height: 900 });
  await hand.goto("/join?session=" + code);
  await expect(hand.getByLabel("Session code")).toHaveValue(code);
  await centered(hand);
  await hand.getByLabel("Your name").fill("Alex");
  await hand.getByRole("button", { name: "Join session" }).click();
  await expect(hand.getByRole("button", { name: "Vote 5", exact: true })).toBeVisible();
  await centered(hand);
  await page.getByRole("button", { name: "View summary" }).click();
  await expect(page.getByRole("button", { name: "Resume session" })).toBeVisible();
  await centered(page);
});
