import { it, expect } from "vitest";
import { io } from "socket.io-client";
import { randomUUID } from "node:crypto";
import { defaults, presets, type View, type Command, type Reply } from "@storypointer/contracts";
import { createApp } from "../src/app.ts";
it("guards custom and preset decks, removed participants and password recovery", async () => {
  let time = 0;
  const { app } = createApp(false, { now: () => time });
  const origin = await app.listen({ host: "127.0.0.1", port: 0 });
  const connections = new Set<ReturnType<typeof io>>();
  function browser() {
    const socket = io(origin, { transports: ["websocket"] });
    connections.add(socket);
    let current: View | undefined;
    const messages: string[] = [];
    socket.on("view", (data) => {
      current = data;
      messages.push(JSON.stringify(data));
    });
    return {
      get view() {
        return current!;
      },
      messages,
      send(command: Command): Promise<Reply> {
        return socket
          .timeout(3000)
          .emitWithAck("command", { command, id: randomUUID(), instance: current?.instance });
      },
    };
  }
  try {
    const password = "synthetic-test";
    for (const cards of [...Object.values(presets), ["large", "medium", "small"]]) {
      const host = browser(),
        a = browser(),
        b = browser();
      const { credentials } = await host.send({
        type: "create",
        password,
        settings: { ...defaults, title: "Refinement", cards, utilities: false },
      });
      const code = credentials!.code;
      const join = { type: "join", code, name: "Anna", password } as const;
      expect((await a.send({ type: "join", code, name: "Anna" })).error).toBe("password");
      expect(a.messages).toEqual([]);
      expect((await a.send({ ...join, password: "invalid" })).error).toBe("password");
      const saved = (await a.send(join)).credentials!;
      expect(a.view).toMatchObject({ code, title: "Refinement", deck: cards, protected: true });
      expect((await b.send({ type: "resume", credentials: saved })).error).toBeUndefined();
      expect(b.view.self).toEqual(a.view.self);
      expect((await b.send({ type: "pick", value: "?", round: 1 })).error).toBe("invalid");
      expect((await a.send({ type: "pick", value: cards[0]!, round: 1 })).error).toBeUndefined();
      await host.send({ type: "reveal", round: 1 });
      time += 3000;
      await host.send({ type: "keep" });
      expect(host.view.result?.distribution).toEqual([{ label: cards[0], count: 1 }]);
      expect(host.view.result?.consensus).toBe(false);
      await host.send({ type: "remove", seat: a.view.self });
      expect((await b.send({ type: "resume", credentials: saved })).error).toBe("ended");
      expect((await a.send({ ...join, password: "" })).error).toBe("password");
      expect((await a.send(join)).credentials?.token).not.toBe(saved.token);
      expect([host, a, b].every((p) => p.messages.every((m) => !m.includes(password)))).toBe(true);
      await host.send({ type: "close" });
    }
  } finally {
    connections.forEach((s) => s.close());
    await app.close();
  }
});
