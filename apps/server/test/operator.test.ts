import { expect, it, vi } from "vitest";
import { io } from "socket.io-client";
import { createApp } from "../src/app.ts";
import { inspect, readCounts } from "../src/operator.ts";
import type { Command, Reply } from "@storypointer/contracts";
it("inspects live room counts only through local IPC, including fully disconnected rooms", async () => {
  let now = 0;
  const { app, registry } = createApp(false, { now: () => now });
  const origin = await app.listen({ host: "127.0.0.1", port: 0 });
  const port = Number(new URL(origin).port);
  const close = await inspect(port, registry.counts);
  const socket = io(origin, { transports: ["websocket"], reconnection: false });
  const send = (command: Command, instance?: string): Promise<Reply> =>
    socket.timeout(3000).emitWithAck("command", { id: crypto.randomUUID(), instance, command });
  try {
    expect(await readCounts(port)).toEqual({ rooms: 0, connections: 0 });
    expect((await fetch(origin + "/api/counts")).status).toBe(404);
    const { credentials } = await send({ type: "create" });
    expect(await readCounts(port)).toEqual({ rooms: 1, connections: 1 });
    socket.disconnect();
    await vi.waitFor(async () =>
      expect(await readCounts(port)).toEqual({ rooms: 1, connections: 0 }),
    );
    socket.connect();
    await send({ type: "resume", credentials: credentials! });
    await send({ type: "close" }, credentials!.instance);
    expect(await readCounts(port)).toEqual({ rooms: 0, connections: 0 });
    const next = await send({ type: "create" });
    now = 1800000;
    await send({ type: "keep" }, next.credentials!.instance);
    expect(await readCounts(port)).toEqual({ rooms: 0, connections: 0 });
    const final = await send({ type: "create" });
    expect(final.credentials).toBeDefined();
    const ended = new Promise((resolve) => socket.once("ended", resolve));
    registry.stop();
    expect(await ended).toBe("restart");
    expect((await send({ type: "create" })).error).toBe("ended");
  } finally {
    socket.close();
    await close();
    await app.close();
  }
  await expect(readCounts(port)).rejects.toThrow();
});
