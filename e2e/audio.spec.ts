import { invite } from "./session.ts";
import { blockScene } from "./fallback.ts";
import { test, expect } from "@playwright/test";
declare global {
  interface Window {
    probe: {
      starts: number;
      closed: number;
      suspended: boolean;
      hidden: boolean;
      celebrations: number;
    };
  }
}
test("cues skip hidden and suspended audio, stop after mute and never replay", async ({
  page: host,
  browser,
}) => {
  test.setTimeout(150000);
  await blockScene(host);
  await host.addInitScript(() => {
    const probe = (window.probe = {
      starts: 0,
      closed: 0,
      suspended: true,
      hidden: false,
      celebrations: 0,
    });
    Object.defineProperty(document, "hidden", { get: () => probe.hidden });
    Object.defineProperty(window, "AudioContext", {
      value: class {
        get state() {
          return probe.suspended ? "suspended" : "running";
        }
        sampleRate = 48000;
        currentTime = 0;
        resume() {
          return Promise.reject(new Error("User gesture required"));
        }
        close() {
          probe.closed++;
          return Promise.resolve();
        }
        createBuffer() {
          return { getChannelData: () => new Float32Array(7200) };
        }
        createBufferSource() {
          return {
            connect() {},
            stop() {},
            start(delay: number) {
              document.body.dataset.delays ??= "";
              document.body.dataset.delays += delay + ",";
              probe.starts++;
            },
          };
        }
      },
    });
    const observer = new MutationObserver((records) => {
      for (const record of records)
        for (const node of record.addedNodes)
          if (node instanceof HTMLElement && node.matches("[class*=confetti]"))
            probe.celebrations++;
    });
    observer.observe(document, { childList: true, subtree: true });
  });
  const probe = () => host.evaluate(() => window.probe);
  const press = (name: string) => host.getByRole("button", { name, exact: true }).click();
  await host.goto("/");
  await press("Create session");
  await expect(host).toHaveURL(/\/host$/);
  await press("Start timer");
  const guests = await Promise.all(
    ["Pat", "Alex"].map(async (name) => {
      const guest = await browser.newPage();
      await guest.goto(await invite(host));
      await guest.getByLabel("Your name").fill(name);
      await guest.getByRole("button", { name: "Join session" }).click();
      await expect(guest.getByRole("button", { name: "Vote 3", exact: true })).toBeEnabled();
      return guest;
    }),
  );
  const vote = (i: number, action = "Vote 3") =>
    guests[i]!.getByRole("button", { name: action, exact: true }).click();
  const progress = (n: number) => expect(host.getByText(n + " / 2 voted")).toBeVisible();
  await vote(0);
  await progress(1);
  expect((await probe()).starts).toBe(0);
  await host.evaluate(() => {
    window.probe.suspended = false;
    window.probe.hidden = true;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await vote(1);
  await progress(2);
  expect((await probe()).starts).toBe(0);
  await host.evaluate(() => (window.probe.hidden = false));
  const toggleSounds = async () => {
    const settings = host.getByRole("button", { name: "Set discussion timer" });
    await settings.click();
    await host.getByRole("checkbox", { name: "Table sounds" }).click();
    await settings.click();
  };
  await toggleSounds();
  await vote(1, "Withdraw 3");
  await progress(1);
  expect((await probe()).starts).toBe(0);
  await toggleSounds();
  await vote(1);
  await expect.poll(async () => (await probe()).starts).toBe(1);
  await press("Reveal cards");
  await expect(host.getByText("Everyone agrees")).toBeVisible();
  await expect.poll(probe).toMatchObject({ starts: 2, celebrations: 1 });
  await press("Re-vote");
  await expect(host.locator("[class*=confetti]")).toHaveCount(0);
  await vote(0, "Vote ?");
  await progress(1);
  await press("Reveal cards");
  await expect(host.getByText("Let’s discuss")).toBeVisible();
  await expect.poll(probe).toMatchObject({ starts: 4, celebrations: 1 });
  await expect(host.locator("body")).toHaveAttribute("data-delays", "0.19,0.48,0.19,0.15,");
  host.once("dialog", (d) => d.accept());
  await press("View summary");
  host.once("dialog", (d) => d.accept());
  await press("Close session");
  await expect.poll(async () => (await probe()).closed).toBe(3);
  await Promise.all(guests.map((g) => g.close()));
});

test("the host chimes once on timer expiry and respects the sound setting", async ({ page }) => {
  await blockScene(page);
  await page.addInitScript(() => {
    const played: number[] = [];
    Object.defineProperty(window, "AudioContext", {
      value: class {
        state = "running";
        sampleRate = 44100;
        createBuffer(_channels: number, length: number) {
          const samples = new Float32Array(length);
          return { getChannelData: () => samples };
        }
        createBufferSource() {
          return {
            buffer: null as null | { getChannelData: () => Float32Array },
            connect() {},
            start() {
              const samples = this.buffer!.getChannelData();
              if (samples.some((v) => Math.abs(v) > 0.01)) played.push(samples.length);
              document.body.dataset.sounds = JSON.stringify(played);
            },
          };
        }
        async close() {}
      },
    });
  });
  const press = (name: string) => page.getByRole("button", { name, exact: true }).click();
  const edit = () => page.getByRole("button", { name: "Set discussion timer" }).click();
  const expiry = page.getByText("Discussion time is up");
  await page.goto("/");
  await press("Create session");
  await expect(page).toHaveURL(/\/host$/);
  await expect(page.getByRole("button", { name: /mute|volume/i })).toHaveCount(0);
  await edit();
  await page.getByLabel("Discussion seconds").fill("1");
  await press("Set timer");
  await press("Start timer");
  await expect(expiry).toBeVisible();
  const played = JSON.stringify([Math.ceil(44100 * 0.65)]);
  await expect(page.locator("body")).toHaveAttribute("data-sounds", played);
  await edit();
  await page.getByLabel("Table sounds").uncheck();
  await press("Set timer");
  await expect(expiry).toHaveCount(0);
  await press("Start timer");
  await expect(expiry).toBeVisible();
  await expect(page.locator("body")).toHaveAttribute("data-sounds", played);
  await page.reload();
  await edit();
  await expect(expiry).toHaveCount(0);
  await expect(page.getByLabel("Table sounds")).not.toBeChecked();
  await page.getByLabel("Table sounds").check();
  await edit();
  await expect(page.locator("body")).not.toHaveAttribute("data-sounds", /.+/);
});
