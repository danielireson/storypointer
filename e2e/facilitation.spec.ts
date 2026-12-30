import { test, expect } from "@playwright/test";
test("timer and consensus cues remain independent from voting and host mute", async ({
  page: host,
  browser,
}) => {
  await host.goto("/");
  await host.getByRole("button", { name: "Create table" }).click();
  await expect(host).toHaveURL(/host\?room=/);
  await host.getByRole("button", { name: "Mute", exact: true }).click();
  const [a, b] = await Promise.all(
    ["Sam", "Kim"].map(async (name) => {
      const page = await browser.newPage();
      await page.goto(host.url().replace("/host?", "/join?"));
      await page.getByLabel("Your name").fill(name);
      await page.getByRole("button", { name: "Join table" }).click();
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

test("spectator reactions work in reduced motion without changing the estimate", async ({
  page: host,
  browser,
}) => {
  await host.emulateMedia({ reducedMotion: "reduce" });
  await host.addInitScript(() => {
    Object.defineProperty(window, "AudioContext", { value: undefined });
  });
  await host.goto("/");
  await host.getByRole("button", { name: "Create table" }).click();
  await expect(host).toHaveURL(/host\?room=/);
  await host.getByRole("button", { name: "Mute", exact: true }).click();
  const link = host.url().replace("/host?", "/join?");
  const members = await Promise.all(
    ["Ada", "Mo", "Observer"].map(async (name) => {
      const p = await browser.newPage({ viewport: { width: 320, height: 568 } });
      await p.goto(link);
      await p.getByLabel("Your name").fill(name);
      if (name === "Observer")
        await p.getByRole("button", { name: "Spectator", exact: true }).click();
      await p.getByRole("button", { name: "Join table" }).click();
      if (name !== "Observer") await p.getByRole("button", { name: "Vote 5", exact: true }).click();
      return p;
    }),
  );
  const watcher = members[2]!;
  await expect(host.getByText("2 / 2 voted")).toBeVisible();
  await host.getByRole("button", { name: "Start timer" }).click();
  const select = watcher.getByLabel("Reaction target");
  await expect(select.locator("option")).toHaveCount(3);
  await select.selectOption({ label: "Ada" });
  await host.bringToFront();
  // Read both properties on insertion. The short-lived cue can disappear
  // between two browser round trips on a busy host.
  await host.evaluate(() => {
    const observer = new MutationObserver(() => {
      const effect = document.querySelector('[data-prop="heart"]');
      if (!effect) return;
      observer.disconnect();
      document.documentElement.dataset.heart = JSON.stringify([
        effect.textContent,
        getComputedStyle(effect).animationName,
      ]);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
  await watcher.getByRole("button", { name: "Send heart" }).press("Enter");
  const effect = host.locator('[data-prop="heart"]');
  await expect(host.locator("html")).toHaveAttribute("data-heart", JSON.stringify(["Ada", "none"]));
  await expect(effect).toHaveCount(0);
  await host.getByRole("button", { name: "Reveal cards" }).click();
  await expect(watcher.getByRole("button", { name: "Send star" })).toBeDisabled();
  await expect(host.getByText("Everyone agrees")).toBeVisible();
  await host.getByRole("button", { name: "Accept estimate" }).click();
  await host.getByRole("button", { name: "Summary" }).click();
  await expect(host.getByText("100%")).toBeVisible();
  await expect(host.getByRole("button", { name: "Unmute" })).toBeVisible();
  await expect(host.locator("[data-prop]")).toHaveCount(0);
  await Promise.all(members.map((p) => p.close()));
});
