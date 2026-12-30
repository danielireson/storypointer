import { expect, test } from "@playwright/test";
test("serves direct browser routes and WebSocket upgrades", async ({ page, request }) => {
  for (const path of ["/", "/join", "/host"]) {
    await page.goto(path);
    await page.reload();
    await expect(page).toHaveTitle("Storypointer");
  }
  const health = await request.get("/api/health");
  expect(await health.json()).toEqual({ ok: true });
  expect(health.headers()["cache-control"]).toBe("no-store");
  expect(
    await page.evaluate(
      () =>
        new Promise<boolean>((resolve) => {
          const socket = new WebSocket("/socket.io/?EIO=4&transport=websocket");
          socket.onmessage = (event) => {
            resolve(event.data.startsWith("0{"));
            socket.close();
          };
          socket.onerror = () => resolve(false);
        }),
    ),
  ).toBe(true);
  for (const path of ["/api/unknown", "/assets/missing.js"])
    expect((await request.get(path)).status()).toBe(404);
});
