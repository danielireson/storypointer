import { invite } from "./session.ts";
import { test, expect } from "@playwright/test";
test("timer expiry sits above the host actions and remains independent from voting", async ({
  page: host,
  browser,
}) => {
  await host.goto("/");
  await host.getByRole("button", { name: "Create session" }).click();
  await expect(host).toHaveURL(/\/host$/);
  const [a, b] = await Promise.all(
    ["Sam", "Kim"].map(async (name) => {
      const page = await browser.newPage();
      await page.goto(await invite(host));
      await page.getByLabel("Your name").fill(name);
      await page.getByRole("button", { name: "Join session" }).click();
      await page.getByRole("button", { name: "Vote 3", exact: true }).click();
      return page;
    }),
  );
  await expect(host.getByText("2 / 2 voted")).toBeVisible();
  await host.getByRole("button", { name: "Set discussion timer" }).click();
  await host.getByLabel("Discussion seconds").fill("1");
  await host.getByRole("button", { name: "Set timer", exact: true }).click();
  await host.getByRole("button", { name: "Start timer" }).click();
  await expect(a!.getByText("Discussion time is up")).toBeVisible();
  const expiry = host.getByText("Discussion time is up");
  await expect(expiry).toBeVisible();
  await expect(host.locator("footer > [role=status]")).toHaveText("Discussion time is up");
  const actions = await host.locator("footer > .panel").last().boundingBox();
  const message = await expiry.boundingBox();
  expect(message!.y + message!.height).toBeLessThan(actions!.y);
  expect(Math.abs(message!.x + message!.width / 2 - actions!.x - actions!.width / 2)).toBeLessThan(
    2,
  );
  if (process.env.CAPTURE) await host.screenshot({ path: "tmp/revision-expiry.png" });
  await expect(host.getByRole("button", { name: "Reveal cards" })).toBeEnabled();
  await expect(expiry).toHaveCount(0, { timeout: 5000 });
  await expect(a!.getByText("Discussion time is up")).toHaveCount(0);
  await host.getByRole("button", { name: "Reveal cards" }).click();
  await expect(host.getByText("Everyone agrees")).toBeVisible();
  await host.reload();
  await expect(host.getByText("Everyone agrees")).toBeVisible();
  await expect(host.locator("[class*=confetti]")).toHaveCount(0);
  await host.getByRole("button", { name: "Re-vote" }).click();
  await expect(a!.getByRole("button", { name: "Vote 3", exact: true })).toBeEnabled();
  await a!.close();
  await b!.close();
});
