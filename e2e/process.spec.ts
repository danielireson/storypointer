import { invite } from "./session.ts";
import { blockScene } from "./fallback.ts";
import { test, expect } from "@playwright/test";
import { spawn, type ChildProcess } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import { readCounts } from "../apps/server/src/operator.ts";
test("active tabs end cleanly on termination and after a forced process replacement", async ({
  page: host,
  browser,
}) => {
  test.setTimeout(150000);
  const reservation = createServer();
  reservation.listen(0, "127.0.0.1");
  await once(reservation, "listening");
  const address = reservation.address();
  if (!address || typeof address === "string") throw Error("No port");
  const { port } = address;
  reservation.close();
  await once(reservation, "close");
  const url = "http://127.0.0.1:" + port;
  let proc: ChildProcess | undefined;
  let output = 0;
  async function boot() {
    proc = spawn(process.execPath, ["apps/server/dist/index.js"], {
      env: { ...process.env, FORCE_COLOR: undefined, PORT: String(port) },
      stdio: ["ignore", "pipe", "pipe"],
    });
    for (const stream of [proc.stdout, proc.stderr])
      stream?.on("data", (chunk) => (output += chunk.length));
    await expect
      .poll(async () => {
        try {
          return await readCounts(port);
        } catch {
          return null;
        }
      })
      .toEqual({ rooms: 0, connections: 0 });
  }
  async function stop(signal: NodeJS.Signals) {
    const done = once(proc!, "exit");
    proc!.kill(signal);
    const [code, reason] = await done;
    proc = undefined;
    if (signal === "SIGKILL") expect(reason).toBe(signal);
    else expect(code).toBe(0);
  }
  const hand = await browser.newPage();
  await blockScene(host);
  try {
    await boot();
    for (const signal of ["SIGKILL", "SIGTERM"] as const) {
      await host.goto(url);
      await host.getByRole("button", { name: "Create session" }).click();
      await expect(host).toHaveURL(/\/host$/);
      await hand.goto(await invite(host));
      await hand.getByLabel("Your name").fill("Local");
      await hand.getByRole("button", { name: "Join session" }).click();
      await hand.getByRole("button", { name: "Vote 3", exact: true }).click();
      await expect(host.getByText("1 / 1 voted")).toBeVisible();
      expect(await readCounts(port)).toEqual({ rooms: 1, connections: 2 });
      await stop(signal);
      await expect(readCounts(port)).rejects.toThrow();
      if (signal === "SIGKILL") await boot();
      for (const page of [host, hand]) {
        await expect(page.getByText("Session has ended")).toBeVisible();
        expect(await page.evaluate(() => localStorage.length)).toBe(0);
      }
    }
    expect(output).toBe(0);
  } finally {
    if (proc) await stop("SIGKILL");
    await hand.close();
  }
});
