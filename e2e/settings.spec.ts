import { invite } from "./session.ts";
import { test, expect } from "@playwright/test";
test("protected custom table validates before entry and resumes without password storage", async ({
  page: host,
  browser,
}) => {
  test.setTimeout(60000);
  await host.goto("/");
  await host.getByLabel("Session name").fill("Refinement");
  await host.getByLabel("Estimation scale").selectOption("Custom");
  const input = host.getByLabel("Custom values (comma-separated)");
  await input.fill("½, 0.5");
  await expect(host.getByRole("button", { name: "Create session" })).toBeDisabled();
  await input.fill("L, M, S");
  await host.getByText("More options").click();
  await host.getByLabel("Allow unsure votes").uncheck();
  await host.getByLabel("Session password").fill("test-only");
  await host.getByRole("button", { name: "Create session" }).click();
  await expect(host).toHaveURL(/\/host$/);
  await expect(host.locator("header").getByText("Refinement")).toBeVisible();
  await expect(host.locator("footer > [role=status]")).toHaveText("Waiting for participants");
  const link = await invite(host);
  const hand = await browser.newPage();
  await hand.goto(link);
  await expect(hand.getByLabel("Session password")).toHaveCount(0);
  await hand.getByLabel("Your name").fill("Alex");
  await hand.getByRole("button", { name: "Join session" }).click();
  await hand.getByLabel("Session password").fill("incorrect");
  await hand.getByRole("button", { name: "Join session" }).click();
  await expect(hand.getByRole("alert")).toContainText("password");
  await hand.getByLabel("Session password").fill("test-only");
  await hand.getByRole("button", { name: "Join session" }).click();
  await expect(hand.getByRole("button", { name: "Vote ?" })).toHaveCount(0);
  const identity = hand.locator("header").getByRole("status");
  await expect(identity).toHaveText("Alex");
  await expect(identity).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(host.getByText("Waiting for a vote")).toBeVisible();
  await hand.getByRole("button", { name: "Vote M" }).click();
  await expect(host.getByText("Waiting for a vote")).toHaveCount(0);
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
  await expect(host.locator("footer")).not.toContainText("Ask the team");
  await hand.close();
});
test("two voters, spectator and host see role changes on a new round", async ({
  page: host,
  browser,
}) => {
  await host.goto("/");
  await host.getByText("More options").click();
  await host.getByLabel("Reveal votes automatically").check();
  await host.getByLabel("Allow participants").check();
  await host.getByRole("button", { name: "Create session" }).click();
  await expect(host).toHaveURL(/\/host$/);
  const link = await invite(host);
  const [a, b, c] = await Promise.all(
    ["A", "B", "C"].map(async (name) => {
      const page = await browser.newPage();
      await page.goto(link);
      await page.getByLabel("Your name").fill(name);
      if (name === "C") await page.getByRole("button", { name: "Observer", exact: true }).click();
      await page.getByRole("button", { name: "Join session" }).click();
      return page;
    }),
  );
  await expect(c!.getByText("Observing")).toBeVisible();
  await expect(c!.getByRole("button", { name: "Vote 3", exact: true })).toHaveCount(0);
  await expect(b!.getByRole("button", { name: "Vote 3", exact: true })).toBeEnabled();
  await a!.getByRole("button", { name: "Vote 3", exact: true }).click();
  await expect(a!.getByRole("button", { name: "Reveal cards" })).toBeEnabled();
  await expect(c!.getByRole("button", { name: "Reveal cards" })).toHaveCount(0);
  await c!.reload();
  await expect(c!).toHaveTitle("Observer – Storypointer");
  await expect(c!.getByText("Observing")).toBeVisible();
  await b!.getByRole("button", { name: "Vote 8", exact: true }).click();
  await c!.getByRole("button", { name: "Switch to participant" }).click();
  await expect(c!.getByText(/participant next round/)).toBeVisible();
  await expect(c!.getByText("5.5")).toBeVisible();
  await host.getByRole("button", { name: "Re-vote" }).click();
  await expect(c!.getByRole("button", { name: "Vote 5", exact: true })).toBeEnabled();
  await expect(c!).toHaveTitle("Voting – Storypointer");
  await expect(host.getByText("0 / 3 voted")).toBeVisible();
  await Promise.all([a!, b!, c!].map((p) => p.close()));
});
