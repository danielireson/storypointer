import { expect, test } from "@playwright/test";
import { createApp } from "../apps/server/src/app.ts";
import type { io } from "socket.io-client";
declare global {
  interface Window {
    io: typeof io;
    connections: number;
  }
}
test("Socket.IO reconnects in a browser after process replacement", async ({ page }) => {
  let { app } = createApp(false);
  const origin = await app.listen({ host: "127.0.0.1", port: 0 });
  try {
    await page.goto(origin + "/api/health");
    await page.addScriptTag({ path: "node_modules/socket.io-client/dist/socket.io.min.js" });
    await page.evaluate(() => {
      window.connections = 0;
      window
        .io({ transports: ["websocket"], reconnectionDelay: 100 })
        .on("connect", () => window.connections++);
    });
    await expect.poll(() => page.evaluate(() => window.connections)).toBe(1);
    await app.close();
    app = createApp(false).app;
    await app.listen({ host: "127.0.0.1", port: Number(new URL(origin).port) });
    await expect.poll(() => page.evaluate(() => window.connections)).toBe(2);
  } finally {
    await app.close();
  }
});
