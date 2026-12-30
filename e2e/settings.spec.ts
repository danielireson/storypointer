import { test, expect } from "@playwright/test";
test("protected custom table validates before entry and resumes without password storage", async ({
  page: host,
  browser,
}) => {
  test.setTimeout(60000);
  await host.goto("/");
  await host.getByLabel("Session name").fill("Refinement");
  await host.getByLabel("Voting deck").selectOption("Custom");
  const input = host.getByLabel("Comma-separated cards");
  await input.fill("½, 0.5");
  await expect(host.getByRole("button", { name: "Create table" })).toBeDisabled();
  await input.fill("L, M, S");
  await host.getByLabel("Include ?").uncheck();
  await host.getByLabel("Set password").fill("test-only");
  await host.getByRole("button", { name: "Create table" }).click();
  await expect(host).toHaveURL(/host\?room=/);
  const link = host.url().replace("/host?", "/join?");
  const hand = await browser.newPage();
  await hand.goto(link);
  await expect(hand.getByText("Refinement")).toBeVisible();
  await hand.getByLabel("Your name").fill("Alex");
  await hand.getByLabel("Room password").fill("incorrect");
  await hand.getByRole("button", { name: "Join table" }).click();
  await expect(hand.getByRole("alert")).toContainText("password");
  await hand.getByLabel("Room password").fill("test-only");
  await hand.getByRole("button", { name: "Join table" }).click();
  await expect(hand.getByRole("button", { name: "Vote ?" })).toHaveCount(0);
  await hand.getByRole("button", { name: "Vote M" }).click();
  await expect(hand.getByRole("button", { name: "Withdraw M" })).toBeVisible();
  await hand.reload();
  await expect(hand.getByRole("button", { name: "Withdraw M" })).toBeVisible();
  for (const p of [host, hand]) {
    expect(p.url()).not.toContain("test-only");
    expect(await p.evaluate(() => JSON.stringify(localStorage))).not.toContain("test-only");
  }
  await host.getByRole("button", { name: "Reveal cards" }).click();
  await expect(hand.getByText("100%")).toBeVisible({ timeout: 10000 });
  await expect(hand.getByText("Average")).toHaveCount(0);
  await hand.close();
});
