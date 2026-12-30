import { test, expect } from "@playwright/test";
test("timer and consensus cues remain independent from voting and host mute", async ({
  page: host,
  browser,
}) => {
  await host.goto("/");
  await host.getByRole("button", { name: "Create session" }).click();
  await expect(host).toHaveURL(/host\?room=/);
  await host.getByRole("button", { name: "Mute", exact: true }).click();
  const [a, b] = await Promise.all(
    ["Sam", "Kim"].map(async (name) => {
      const page = await browser.newPage();
      await page.goto(host.url().replace("/host?", "/join?"));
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
  await expect(host.getByRole("button", { name: "Reveal cards" })).toBeEnabled();
  await host.getByRole("button", { name: "Reset timer" }).click();
  await host.getByRole("button", { name: "Reveal cards" }).click();
  await expect(host.getByText("Everyone agrees")).toBeVisible();
  await expect(host.getByRole("button", { name: "Unmute" })).toBeVisible();
  await host.reload();
  await expect(host.getByRole("button", { name: "Unmute" })).toBeVisible();
  await expect(host.getByText("Everyone agrees")).toBeVisible();
  await expect(host.locator("[class*=confetti]")).toHaveCount(0);
  await host.getByRole("button", { name: "Re-vote" }).click();
  await expect(a!.getByRole("button", { name: "Vote 3", exact: true })).toBeEnabled();
  await a!.close();
  await b!.close();
});
