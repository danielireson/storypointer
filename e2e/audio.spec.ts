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
            start() {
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
  await expect(host).toHaveURL(/host\?room=/);
  await press("Start timer");
  const guests = await Promise.all(
    ["Pat", "Alex"].map(async (name) => {
      const guest = await browser.newPage();
      await guest.goto(host.url().replace("/host?", "/join?"));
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
  await press("Mute");
  await vote(1, "Withdraw 3");
  await progress(1);
  expect((await probe()).starts).toBe(0);
  await press("Unmute");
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
  host.once("dialog", (d) => d.accept());
  await press("Close session");
  await expect.poll(async () => (await probe()).closed).toBe(3);
  await Promise.all(guests.map((g) => g.close()));
});
