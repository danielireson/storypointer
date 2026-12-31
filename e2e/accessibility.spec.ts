import { invite } from "./session.ts";
import { blockScene } from "./fallback.ts";
import { test, expect, type Page, type Locator } from "@playwright/test";
import type axe from "axe-core";
async function audit(page: Page, state: string) {
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  const issues = await page.evaluate(async () => {
    const result = await (window as unknown as { axe: typeof axe }).axe.run({
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    });
    return result.violations.map((v) => [
      v.id,
      v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary]),
    ]);
  });
  expect.soft(issues, state).toEqual([]);
}
async function tab(page: Page, control: Locator) {
  await expect(control).toBeEnabled();
  for (let i = 0; i < 55; i++) {
    if (await control.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error("Keyboard cannot reach " + control.toString());
}
const button = (p: Page, name: string) => p.getByRole("button", { name, exact: true });
async function press(page: Page, name: string) {
  await tab(page, button(page, name));
  await page.keyboard.press("Enter");
}
test("keyboard-only estimation and WCAG checks across primary views", async ({
  page: host,
  browser,
  browserName,
}) => {
  test.setTimeout(180000);
  await blockScene(host);
  if (browserName === "chromium")
    await host.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await host.goto("/");
  await expect(button(host, "Create session")).toBeEnabled();
  await audit(host, "Entry");
  await press(host, "Create session");
  await expect(host).toHaveURL(/\/host$/);
  await expect(host.locator('[data-scene="2d"]')).toBeVisible();
  const hand = await browser.newPage({ viewport: { width: 320, height: 568 } });
  await hand.goto(await invite(host));
  await expect(button(hand, "Join session")).toBeEnabled();
  await audit(hand, "Join");
  await tab(hand, hand.getByLabel("Your name"));
  await hand.keyboard.type("Leslie");
  await hand.keyboard.press("Enter");
  await press(hand, "Vote 3");
  await expect(button(hand, "Withdraw 3")).toBeVisible();
  await audit(hand, "Private hand");
  await press(hand, "Vote 8");
  await press(hand, "Withdraw 8");
  await expect(button(host, "Reveal cards")).toBeDisabled();
  await press(host, "Queue");
  await press(host, "Add issue");
  await expect(host.getByLabel("Title", { exact: true })).toBeFocused();
  await host.keyboard.type("One");
  await press(host, "Save issue");
  await expect(button(host, "Add issue")).toBeFocused();
  await press(host, "Add issue");
  await press(host, "CSV");
  await tab(host, host.getByLabel("CSV contents"));
  await host.keyboard.insertText("title\nTwo\nThree");
  await press(host, "Add 2 issues");
  await press(host, "Move Two up");
  await expect(button(host, "Move Two up")).toBeDisabled();
  await press(host, "Two");
  await expect(hand.getByRole("heading", { name: "Two" })).toBeVisible();
  await audit(host, "Queue");
  await press(host, "Queue");
  await press(hand, "Vote 5");
  await press(host, "Reveal cards");
  await expect(button(host, "Accept estimate")).toBeEnabled();
  await audit(host, "Revealed table");
  await press(host, "Accept estimate");
  await expect(host.getByText("Accepted · 5")).toBeVisible();
  await press(host, "View summary");
  await expect(host.getByText("Round history")).toBeVisible();
  await expect(hand.getByRole("status").filter({ hasText: "Summary" })).toBeVisible();
  await expect(hand.getByText("Voting open")).toHaveCount(0);
  await audit(host, "Summary");
  await press(host, "Copy summary");
  if (browserName === "chromium")
    expect(await host.evaluate(() => navigator.clipboard.readText())).toContain("Two — 5");
  await press(host, "Resume session");
  await expect(button(hand, "Vote 3")).toBeEnabled();
  await press(host, "View summary");
  host.once("dialog", (d) => d.accept());
  await press(host, "Close session");
  await expect(hand.getByText("Session has ended")).toBeVisible();
  await hand.close();
});
