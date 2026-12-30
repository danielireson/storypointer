import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { io, type Socket } from "socket.io-client";
import { reply, snapshot, type Command, type View } from "@storypointer/contracts";
import { createApp } from "../src/app.ts";
import { randomUUID } from "node:crypto";

let time = 0,
  origin: string,
  server: ReturnType<typeof createApp>;
const sockets: Socket[] = [];
beforeEach(async () => {
  time = 0;
  let counter = 0;
  const codes = ["ABC234", "ABC234", "XYZ345", "ABC234"];
  server = createApp(false, { now: () => time, code: () => codes[counter++] ?? "TEST99" });
  origin = await server.app.listen({ port: 0, host: "127.0.0.1" });
});
afterEach(async () => {
  for (const s of sockets.splice(0)) s.close();
  await server.app.close();
});

function client() {
  const socket = io(origin, { transports: ["websocket"], forceNew: true, reconnection: false });
  sockets.push(socket);
  const views: View[] = [];
  socket.on("view", (data) => views.push(snapshot.parse(data)));
  async function send(command: Command, id: string = randomUUID()) {
    const instance = views.at(-1)?.instance;
    return reply.parse(
      await socket.timeout(3000).emitWithAck("command", { id, instance, command }),
    );
  }
  return {
    socket,
    views,
    send,
    get current() {
      return views.at(-1)!;
    },
  };
}
async function table() {
  const host = client(),
    a = client(),
    b = client();
  const { credentials } = await host.send({ type: "create" });
  const code = credentials!.code;
  const first = await a.send({ type: "join", code, name: " Alice " });
  await b.send({ type: "join", code, name: "Bob" });
  return { host, a, b, code, credentials: first.credentials! };
}
it("isolates rooms, connections and revocation even when a code is recycled", async () => {
  const { host, a, b, code, credentials } = await table();
  const other = client();
  const next = (await other.send({ type: "create" })).credentials!;
  expect(next.code).not.toBe(code);
  expect(other.current.seats).toHaveLength(0);
  expect(
    (await client().send({ type: "resume", credentials: { ...credentials, code: next.code } }))
      .error,
  ).toBe("ended");
  const tab = client();
  await tab.send({ type: "resume", credentials });
  expect(tab.current.self).toBe(a.current.self);
  a.socket.close();
  expect((await tab.send({ type: "close" })).error).toBe("denied");
  expect((await b.send({ type: "remove", seat: tab.current.self })).error).toBe("denied");
  await host.send({ type: "remove", seat: tab.current.self });
  expect((await tab.send({ type: "keep" })).error).toBe("denied");
  expect((await client().send({ type: "resume", credentials })).error).toBe("ended");
  expect((await client().send({ type: "join", code, name: "Alice" })).credentials).toBeDefined();
  await host.send({ type: "close" });
  expect(server.registry.counts()).toEqual({ rooms: 1, connections: 1 });
  expect((await client().send({ type: "create" })).credentials!.code).toBe(code);
  expect((await client().send({ type: "resume", credentials })).error).toBe("ended");
});
it("serialises conflicting joins and validates shape and bounds", async () => {
  const { code, host } = await table();
  const results = await Promise.all(
    ["  Kate ", "kATE"].map((name) => client().send({ type: "join", code, name })),
  );
  expect(results.filter((r) => r.error === "taken")).toHaveLength(1);
  for (const name of [" ", "x".repeat(41)])
    expect((await client().send({ type: "join", code, name })).error).toBe("invalid");
  expect((await client().send({ type: "join", code, name: "x".repeat(40) })).error).toBeUndefined();
  const bad = await host.socket.emitWithAck("command", {
    id: randomUUID(),
    command: { type: "close", secret: "untrusted" },
  });
  expect(bad).toEqual({ id: null, error: "invalid" });
});
it("protects unrevealed assignments across retries, resume, and cutoff", async () => {
  const { host, a, b, credentials, code } = await table();
  const id = randomUUID();
  await a.send({ type: "pick", round: 1, value: "89" }, id);
  await a.send({ type: "pick", round: 1, value: "3" });
  await a.send({ type: "pick", round: 1, value: "89" }, id);
  expect(a.current.pick).toBe("3");
  await b.send({ type: "pick", round: 1, value: "5" });
  await b.send({ type: "withdraw", round: 1 });
  a.socket.close();
  const again = client();
  await again.send({ type: "resume", credentials });
  expect(again.current.pick).toBe("3");
  const reveal = randomUUID();
  await host.send({ type: "reveal", round: 1 }, reveal);
  await host.send({ type: "reveal", round: 1 }, reveal);
  expect(host.current.deadline).toBe(3000);
  const late = client();
  await late.send({ type: "join", code, name: "Late" });
  expect((await late.send({ type: "pick", round: 1, value: "1" })).error).toBe("denied");
  time = 2999;
  await b.send({ type: "pick", round: 1, value: "8" });
  expect((await again.send({ type: "withdraw", round: 1 })).error).toBe("denied");
  for (const v of [...host.views, ...late.views, ...b.views]) {
    expect(v.result).toBeNull();
    expect(v.pick === null || (v.self === b.current.self && ["5", "8"].includes(v.pick))).toBe(
      true,
    );
    expect(JSON.stringify(v)).not.toContain(credentials.token);
  }
  time = 3000;
  expect((await b.send({ type: "pick", round: 1, value: "21" })).error).toBe("denied");
  expect(b.current.result).toMatchObject({
    mean: 5.5,
    agreement: 50,
    low: "3",
    high: "8",
    suggestion: "5",
  });
  await host.send({ type: "revote", round: 1 });
  expect(host.current.round).toBe(2);
  expect((await b.send({ type: "pick", round: 1, value: "8" })).error).toBe("stale");
  expect(b.current.pick).toBeNull();
});
it("warns without resetting idle activity and expires before processing a command", async () => {
  const { host, a, credentials } = await table();
  time = 1500000;
  await client().send({ type: "resume", credentials });
  await expect.poll(() => a.current.warning).toBe(true);
  await a.send({ type: "keep" });
  expect(a.current.warning).toBe(false);
  time += 1800000;
  expect((await host.send({ type: "keep" })).error).toBe("ended");
  expect(server.registry.counts()).toEqual({ rooms: 0, connections: 0 });
});
it("allows shared-network bursts and resets its limit", async () => {
  const { code } = await table();
  const guest = client();
  for (let i = 0; i < 598; i++) {
    const response = await guest.send({ type: "lookup", code });
    expect(response.room?.code).toBe(code);
  }
  expect((await guest.send({ type: "lookup", code })).error).toBe("limited");
  time += 60000;
  expect((await guest.send({ type: "lookup", code })).room?.code).toBe(code);
});
it("releases all tabs on departure and defends the frozen roster", async () => {
  const { host, a, b, credentials, code } = await table();
  const tab = client();
  await tab.send({ type: "resume", credentials });
  expect((await a.send({ type: "pick", value: "999", round: 1 })).error).toBe("invalid");
  await a.send({ type: "pick", value: "8", round: 1 });
  await host.send({ type: "reveal", round: 1 });
  await tab.send({ type: "leave" });
  await expect.poll(() => host.current.phase).toBe("voting");
  expect((await a.send({ type: "keep" })).error).toBe("denied");
  expect((await client().send({ type: "join", code, name: "alice" })).error).toBeUndefined();
  await b.send({ type: "pick", value: "3", round: 1 });
  const replies = await Promise.all([
    host.send({ type: "reveal", round: 1 }),
    host.send({ type: "reveal", round: 1 }),
  ]);
  expect(replies.filter((r) => r.error)).toHaveLength(1);
  time = 3001;
  expect((await b.send({ type: "pick", round: 1, value: "5" })).error).toBe("denied");
  expect(b.current.result?.votes.map((v) => v.value)).toEqual(["3", null]);
});
it("limits creation per address", async () => {
  for (let i = 0; i < 30; i++) {
    const host = client();
    expect((await host.send({ type: "create" })).credentials).toBeDefined();
    await host.send({ type: "close" });
  }
  expect((await client().send({ type: "create" })).error).toBe("limited");
});
it("accepts the transport boundary and drops oversized packets without reflecting input", async () => {
  // Socket.IO event prefix 42, acknowledgement number, then the JSON event array.
  for (const bytes of [65535, 65536, 65537]) {
    const { socket } = client();
    const message = { id: randomUUID(), command: { type: "lookup", code: "ABC234" }, extra: "" };
    const base = Buffer.byteLength("420" + JSON.stringify(["command", message]));
    message.extra = "x".repeat(bytes - base);
    const result = await new Promise<unknown>((resolve) => {
      socket.once("disconnect", () => resolve("disconnected"));
      socket.emit("command", message, resolve);
    });
    expect(result).toEqual(bytes > 65536 ? "disconnected" : { id: null, error: "invalid" });
  }
});
it("does not extend room life on disconnect, resume or a duplicate action", async () => {
  const { host, a, b, credentials } = await table();
  const id = randomUUID();
  await a.send({ type: "pick", round: 1, value: "5" }, id);
  time = 1499999;
  await a.send({ type: "pick", round: 1, value: "5" }, id);
  expect(a.current.warning).toBe(false);
  host.socket.close();
  a.socket.close();
  b.socket.close();
  await expect.poll(() => server.registry.counts().connections).toBe(0);
  time = 1500000;
  const tab = client();
  await tab.send({ type: "resume", credentials });
  expect(tab.current.warning).toBe(true);
  expect(tab.current.expires).toBe(1800000);
  tab.socket.close();
  await expect.poll(() => server.registry.counts().connections).toBe(0);
  time = 1800000;
  expect((await client().send({ type: "resume", credentials })).error).toBe("ended");
  expect(server.registry.counts()).toEqual({ rooms: 0, connections: 0 });
});
it("releases live ownership across repeated terminal transitions", async () => {
  for (let iteration = 0; iteration < 10; iteration++) {
    const host = client();
    const ticket = (await host.send({ type: "create" })).credentials!;
    const guest = client();
    await guest.send({ type: "join", code: ticket.code, name: "Guest" });
    await guest.send({ type: "pick", value: "21", round: 1 });
    await host.send({ type: "reveal", round: 1 });
    if (iteration % 2 === 0) {
      await guest.send({ type: "leave" });
      await host.send({ type: "close" });
    } else {
      time += 1800000;
      expect((await host.send({ type: "keep" })).error).toBe("ended");
    }
    expect(server.registry.counts()).toEqual({ rooms: 0, connections: 0 });
    expect((await guest.send({ type: "resume", credentials: ticket })).error).toBe("ended");
    guest.socket.close();
    host.socket.close();
  }
});
it("never includes raw user data in transport errors or diagnostics", async () => {
  const logs = [
    vi.spyOn(server.app.log, "info"),
    vi.spyOn(server.app.log, "warn"),
    vi.spyOn(server.app.log, "error"),
  ];
  const { a, credentials } = await table();
  const rejected = await a.socket.emitWithAck("command", {
    id: randomUUID(),
    command: {
      type: "join",
      code: credentials.code,
      name: "Sensitive test marker",
      token: credentials.token,
    },
  });
  expect(rejected).toEqual({ id: null, error: "invalid" });
  for (const log of logs) {
    expect(log.mock.calls).toHaveLength(0);
    log.mockRestore();
  }
  expect(Object.keys(server.registry.counts()).sort()).toEqual(["connections", "rooms"]);
});
it("defers auto reveal without a host and applies pending roles on re-vote", async () => {
  const host = client(),
    a = client(),
    b = client(),
    observer = client();
  const { credentials } = await host.send({
    type: "create",
    settings: { title: "", cards: ["1", "2"], utilities: true, wider: true, auto: true },
  });
  const code = credentials!.code;
  await a.send({ type: "join", code, name: "A" });
  await b.send({ type: "join", code, name: "B" });
  await observer.send({ type: "join", code, name: "Observer", spectator: true });
  expect(observer.current.seats).toHaveLength(2);
  for (const cmd of [
    { type: "pick", round: 1, value: "1" },
    { type: "reveal", round: 1 },
    { type: "revote", round: 1 },
    { type: "remove", seat: a.current.self },
    { type: "close" },
  ] as const) {
    expect((await observer.send(cmd)).error).toBe("denied");
  }
  await a.send({ type: "pick", round: 1, value: "1" });
  expect(a.current.canReveal).toBe(true);
  expect(a.current.phase).toBe("voting");
  host.socket.close();
  await expect.poll(() => a.current.hostPresent).toBe(false);
  await b.send({ type: "pick", round: 1, value: "2" });
  expect((await a.send({ type: "reveal", round: 1 })).error).toBe("denied");
  expect(a.current.phase).toBe("voting");
  const returned = client();
  await returned.send({ type: "resume", credentials: credentials! });
  expect(returned.current.phase).toBe("countdown");
  await b.send({ type: "switch", round: 1, spectator: true });
  await observer.send({ type: "switch", round: 1, spectator: false });
  expect(observer.current.role).toBe("spectator");
  expect(observer.current.nextRole).toBe("player");
  expect(observer.views.every((v) => v.pick === null && v.result === null)).toBe(true);
  time = 3000;
  await returned.send({ type: "keep" });
  expect(returned.current.result?.votes).toHaveLength(2);
  await returned.send({ type: "revote", round: 1 });
  await expect.poll(() => observer.current.role).toBe("player");
  expect(b.current.role).toBe("spectator");
  expect(b.current.pick).toBeNull();
  expect(observer.current.canVote).toBe(true);
});
it("permits manual reveal while auto is on, and switching away withdraws a vote", async () => {
  const h = client(),
    p = client(),
    q = client();
  const { credentials } = await h.send({
    type: "create",
    settings: { title: "", cards: ["3"], utilities: false, auto: true, wider: true },
  });
  const code = credentials!.code;
  await p.send({ type: "join", code, name: "P" });
  await q.send({ type: "join", code, name: "Q" });
  await q.send({ type: "pick", round: 1, value: "3" });
  await q.send({ type: "switch", round: 1, spectator: true });
  expect(q.current.pick).toBeNull();
  expect(q.current.phase).toBe("voting");
  await q.send({ type: "switch", round: 1, spectator: false });
  await p.send({ type: "pick", round: 1, value: "3" });
  expect((await p.send({ type: "reveal", round: 1 })).error).toBeUndefined();
  expect(p.current.phase).toBe("countdown");
  expect((await p.send({ type: "close" })).error).toBe("denied");
});
it("keeps timer authority with the host across disconnects and expiry", async () => {
  const { host, a, b } = await table();
  await b.send({ type: "switch", spectator: true, round: 1 });
  const command = { type: "timer", action: "start", seconds: 5 } as const;
  for (const user of [a, b]) expect((await user.send(command)).error).toBe("denied");
  await host.send(command);
  const expires = host.current.expires;
  host.socket.close();
  await vi.waitFor(() => expect(a.current.hostPresent).toBe(false));
  time = 5001;
  await a.send(command);
  expect(a.current.timer.expired).toBe(true);
  expect(a.current.expires).toBe(expires);
  expect(a.current.phase).toBe("voting");
});
it("bounds transient reactions per actor and room, including retries and seat reuse", async () => {
  const { host, a, b, code } = await table();
  await b.send({ type: "switch", spectator: true, round: 1 });
  const prop = { type: "react", round: 1, kind: "coffee", target: a.current.self } as const;
  const events: unknown[] = [];
  host.socket.on("reaction", (e) => events.push(e));
  const other = vi.fn();
  a.socket.on("reaction", other);
  expect((await host.send(prop)).error).toBe("denied");
  expect((await a.send({ ...prop, target: b.current.self })).error).toBe("denied");
  time = 1500;
  const id = randomUUID();
  expect((await b.send(prop, id)).error).toBeUndefined();
  await vi.waitFor(() => expect(events).toHaveLength(1));
  expect(events[0]).toEqual({
    id: expect.any(String),
    instance: a.current.instance,
    round: 1,
    kind: "coffee",
    target: prop.target,
  });
  time = 2000;
  await b.send(prop, id);
  expect((await b.send(prop)).error).toBe("limited");
  await vi.waitFor(() => expect(host.current.expires).toBe(1801500));
  expect(events).toHaveLength(1);
  expect(other).not.toHaveBeenCalled();
  expect(JSON.stringify(host.current)).not.toContain("coffee");
  await host.send({ type: "remove", seat: prop.target! });
  await vi.waitFor(() => expect(host.current.seats).toHaveLength(0));
  expect((await a.send(prop)).error).toBe("denied");
  time = 4000;
  const group = Array.from({ length: 6 }, () => client());
  await Promise.all(
    group.map((c, i) => c.send({ type: "join", name: i ? "Guest" + i : "Alice", code })),
  );
  expect((await b.send(prop)).error).toBe("denied");
  const burst = await Promise.all(group.map((c) => c.send({ ...prop, target: null })));
  expect(burst.filter((x) => x.error === "limited")).toHaveLength(2);
  await vi.waitFor(() => expect(events).toHaveLength(5));
  time = 5600;
  expect((await b.send({ ...prop, target: null })).error).toBeUndefined();
});

it("accepts only a live, unclaimed entry secret and never replays it in views", async () => {
  const original = client();
  const entry = await new Promise<string>((resolve) => original.socket.once("entry", resolve));
  const { credentials } = await original.send({ type: "create" });
  expect(JSON.stringify(original.views)).not.toContain(entry);
  original.socket.close();
  time = 9000;
  expect((await client().send({ type: "recover", secret: "A".repeat(43) })).error).toBe("ended");
  const host = client();
  expect((await host.send({ type: "recover", secret: entry })).credentials).toEqual(credentials);
  expect(host.current.expires).toBe(1800000);
  host.socket.emit("claimed");
  await host.send({ type: "keep" });
  expect((await client().send({ type: "recover", secret: entry })).error).toBe("ended");
  const seat = client();
  const claim = await new Promise<string>((resolve) => seat.socket.once("entry", resolve));
  await seat.send({ type: "join", code: host.current.code, name: "First" });
  await host.send({ type: "remove", seat: seat.current.self! });
  expect((await client().send({ type: "recover", secret: claim })).error).toBe("ended");
});

it("reschedules an early wake until the authoritative deadline", async () => {
  const { host, a } = await table();
  await a.send({ type: "pick", round: 1, value: "5" });
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    await host.send({ type: "reveal", round: 1 });
    const revision = host.current.revision;
    time = 2999;
    await vi.advanceTimersByTimeAsync(3000);
    expect(host.current.revision).toBe(revision);
    time = 3000;
    await vi.advanceTimersByTimeAsync(1);
  } finally {
    vi.useRealTimers();
  }
  await vi.waitFor(() => expect(host.current.phase).toBe("revealed"));
});
it("accepts the exact issue byte budget without erasing history on oversized retries", async () => {
  const { host, a } = await table();
  await a.send({ type: "pick", round: 1, value: "5" });
  await host.send({ type: "reveal", round: 1 });
  time = 3000;
  await host.send({ type: "accept", round: 1, value: "5" });
  const rows = Array.from({ length: 100 }, (_, i) => ({
    title: "Work " + i,
    url: "",
    description: "x".repeat(550),
  }));
  rows[0]!.description += "x".repeat(60000 - Buffer.byteLength(JSON.stringify(rows)));
  expect((await host.send({ type: "add", rows, queueVersion: 0 })).error).toBeUndefined();
  const revision = host.current.revision;
  time = 3100;
  rows[0]!.description += "x";
  expect((await host.send({ type: "add", rows, queueVersion: 1 })).error).toBe("invalid");
  await host.send({ type: "navigate", target: "summary", confirmed: false, round: 1, revision });
  expect(host.current.summary?.items).toHaveLength(101);
  expect(host.current.summary?.total).toBe(5);
});
it("keeps pending roles on a cancelled countdown and admits new voters", async () => {
  const { host, a, b, code, credentials } = await table();
  time = 100;
  await b.send({ type: "pick", round: 1, value: "3" });
  await host.send({ type: "reveal", round: 1 });
  time = 500;
  await a.send({ type: "switch", round: 1, spectator: true });
  expect(a.current.expires).toBe(1800500);
  const tab = client(),
    late = client();
  await tab.send({ type: "resume", credentials });
  expect(tab.current.nextRole).toBe("spectator");
  expect(tab.current.canVote).toBe(true);
  await late.send({ type: "join", code, name: "Later" });
  expect(late.current.canVote).toBe(false);
  time = 600;
  await b.send({ type: "leave" });
  await vi.waitFor(() => expect(late.current.canVote).toBe(true));
  expect(late.current.expires).toBe(1800600);
  expect(tab.current.nextRole).toBe("spectator");
  expect(tab.current.role).toBe("player");
  await late.send({ type: "pick", round: 1, value: "8" });
  await host.send({ type: "reveal", round: 1 });
  time = 3600;
  await host.send({ type: "keep" });
  expect(host.current.result?.votes).toHaveLength(2);
  await host.send({ type: "revote", round: 1 });
  await vi.waitFor(() => expect(a.current.role).toBe("spectator"));
  expect(tab.current.nextRole).toBeNull();
});
it("keeps facilitator commands private and denies forged role and room changes", async () => {
  const { host, a, b } = await table();
  await b.send({ type: "switch", round: 1, spectator: true });
  await a.send({ type: "pick", round: 1, value: "5" });
  const requests: Command[] = [
    { type: "remove", seat: a.current.self },
    { type: "revote", round: 1 },
    { type: "timer", action: "start" },
    { type: "add", queueVersion: 0, rows: [{ title: "Title", url: "", description: "" }] },
    { type: "move", queueVersion: 0, target: 2, delta: 1 },
    {
      type: "navigate",
      round: 1,
      target: "summary",
      revision: a.current.revision,
      confirmed: true,
    },
    { type: "accept", round: 1, value: "5" },
    { type: "reveal", round: 1 },
    { type: "close" },
  ];
  time = 123;
  for (const participant of [a, b]) {
    for (const cmd of requests) expect((await participant.send(cmd)).error).toBeDefined();
  }
  for (const denied of [host, b])
    expect((await denied.send({ type: "pick", round: 1, value: "3" })).error).toBe("denied");
  for (const actor of [host, a, b]) {
    const reply = await actor.socket.emitWithAck("command", {
      id: randomUUID(),
      instance: host.current.instance,
      command: { type: "keep", role: "host", settings: { auto: true } },
    });
    expect(reply).toEqual({ id: null, error: "invalid" });
  }
  expect(a.current.pick).toBe("5");
  expect(host.current.expires).toBe(1800000);
  expect(host.current.queue).toEqual([]);
});
it("orders a last vote, manual request and disconnect into one reveal", async () => {
  const host = client(),
    a = client(),
    b = client();
  const { credentials } = await host.send({
    type: "create",
    settings: { title: "", auto: true, wider: true, cards: ["3", "5"], utilities: false },
  });
  const code = credentials!.code;
  await a.send({ type: "join", code, name: "A" });
  await b.send({ type: "join", code, name: "B" });
  await a.send({ type: "pick", round: 1, value: "3" });
  await Promise.all([
    b.send({ type: "pick", round: 1, value: "5" }),
    host.send({ type: "reveal", round: 1 }),
  ]);
  b.socket.close();
  await vi.waitFor(() => expect(host.current.seats.at(-1)?.online).toBe(false));
  expect(host.current.deadline).toBe(3000);
  time = 3000;
  await host.send({ type: "keep" });
  expect(host.current.result?.mean).toBe(4);
  await host.send({
    type: "navigate",
    round: 1,
    revision: host.current.revision,
    target: "summary",
    confirmed: true,
  });
  expect(host.current.summary?.items[0]?.attempts).toHaveLength(1);
});

it("keeps discussion private across tabs and resumes until one aggregate reveal", async () => {
  const host = client(),
    second = client(),
    a = client(),
    b = client(),
    c = client(),
    spectator = client(),
    late = client();
  const owner = (await host.send({ type: "create" })).credentials!;
  const code = owner.code;
  const credentials = (await a.send({ type: "join", code, name: "A" })).credentials!;
  await b.send({ type: "join", code, name: "B" });
  await c.send({ type: "join", code, name: "C" });
  await spectator.send({ type: "join", code, name: "Observer", spectator: true });
  await a.send({ type: "pick", round: 1, value: "3" });
  await host.send({ type: "reveal", round: 1 });
  time = 3000;
  const open = { type: "discussion", action: "open", round: 1 } as const;
  const publish = { ...open, action: "publish" } as const;
  const choose = { type: "reason", round: 1, value: "risk" } as const;
  expect((await host.send(open)).error).toBeUndefined();
  await late.send({ type: "join", code, name: "Late" });
  for (const peer of [host, spectator, late])
    expect((await peer.send(choose)).error).toBe("denied");
  expect((await a.send(publish)).error).toBe("denied");
  const id = randomUUID();
  expect(await a.send(choose, id)).toEqual({ id });
  const mirror = client();
  await mirror.send({ type: "resume", credentials });
  expect(mirror.current.discussion).toMatchObject({ choice: "risk" });
  await mirror.send({ ...choose, value: "context" });
  await a.send(choose, id);
  await a.send({ type: "keep" });
  expect(a.current.discussion).toMatchObject({ choice: "context", count: 1 });
  a.socket.close();
  mirror.socket.close();
  const restored = client();
  await restored.send({ type: "resume", credentials });
  expect(restored.current.discussion).toMatchObject({ choice: "context" });
  await b.send({ ...choose, value: "scope" });
  await c.send({ ...choose, value: "testing" });
  await c.send({ ...choose, value: null });
  await second.send({ type: "resume", credentials: owner });
  expect(second.current.discussion).toEqual({
    state: "collecting",
    count: 2,
    choice: null,
    eligible: false,
  });
  const expiry = second.current.expires;
  time += 100;
  expect((await second.send(publish)).error).toBe("denied");
  expect(
    await host.socket.emitWithAck("command", {
      instance: owner.instance,
      id: randomUUID(),
      command: { ...choose, value: "secret" },
    }),
  ).toEqual({ id: null, error: "invalid" });
  const observer = client();
  await observer.send({ type: "resume", credentials: owner });
  expect(observer.current.expires).toBe(expiry);
  for (const peer of [host, observer, second, b, c, spectator, late]) {
    expect(JSON.stringify(peer.views)).not.toMatch(/"(risk|context)"/);
  }
  await c.send({ ...choose, value: "scope" });
  const [published, swap] = await Promise.all([
    host.send(publish),
    c.send({ ...choose, value: "testing" }),
  ]);
  expect(published.error).toBeUndefined();
  const totals = swap.error
    ? [{ reason: "scope", count: 2 }]
    : [
        { reason: "scope", count: 1 },
        { reason: "testing", count: 1 },
      ];
  expect(host.current.discussion).toEqual({
    state: "published",
    totals: [...totals, { reason: "context", count: 1 }],
  });
  expect((await second.send(publish)).error).toBe("denied");
  expect((await restored.send(choose)).error).toBe("denied");
  await host.send({ type: "remove", seat: b.current.self });
  expect(host.current.discussion).toMatchObject({ state: "published" });
  await host.send({ type: "revote", round: 1 });
  expect((await c.send(choose)).error).toBe("stale");
  expect(c.current.discussion.state).toBe("unavailable");
  await host.send({ type: "close" });
  const replacement = client();
  expect((await replacement.send({ type: "create" })).credentials!.code).toBe(code);
  expect(replacement.current.discussion.state).toBe("unavailable");
  expect((await client().send({ type: "resume", credentials })).error).toBe("ended");
});

it("survives host absence and timer expiry but discards choices on removal and room expiry", async () => {
  const host = client(),
    a = client(),
    b = client(),
    c = client();
  const owner = (await host.send({ type: "create" })).credentials!;
  for (const [i, p] of [a, b, c].entries())
    await p.send({ type: "join", name: "Member " + i, code: owner.code });
  await a.send({ type: "pick", round: 1, value: "5" });
  await host.send({ type: "reveal", round: 1 });
  time = 3000;
  await host.send({ type: "discussion", round: 1, action: "open" });
  await host.send({ type: "timer", action: "start", seconds: 2 });
  await c.send({ type: "reason", round: 1, value: "risk" });
  host.socket.close();
  await vi.waitFor(() => expect(a.current.hostPresent).toBe(false));
  time = 5000;
  await a.send({ type: "reason", round: 1, value: "scope" });
  expect(a.current.timer.expired).toBe(true);
  expect(a.current.discussion).toMatchObject({ state: "collecting", count: 2, choice: "scope" });
  const back = client();
  await back.send({ type: "resume", credentials: owner });
  expect(back.current.discussion).toEqual({
    state: "collecting",
    count: 2,
    choice: null,
    eligible: false,
  });
  await back.send({ type: "remove", seat: c.current.self });
  expect(back.current.discussion.state).toBe("unavailable");
  expect((await back.send({ type: "discussion", round: 1, action: "open" })).error).toBe("denied");
  const extra = client();
  await extra.send({ type: "join", name: "New", code: owner.code });
  await back.send({ type: "revote", round: 1 });
  await a.send({ type: "pick", round: 2, value: "8" });
  await back.send({ type: "reveal", round: 2 });
  time += 3000;
  await back.send({ type: "discussion", round: 2, action: "open" });
  await extra.send({ type: "reason", round: 2, value: "testing" });
  expect(extra.current.discussion).toMatchObject({ choice: "testing" });
  time = extra.current.expires;
  expect((await extra.send({ type: "keep" })).error).toBe("ended");
  expect(server.registry.counts()).toEqual({ rooms: 0, connections: 0 });
  expect((await client().send({ type: "resume", credentials: owner })).error).toBe("ended");
});
