// Synthetic loopback traffic only. Advance game deadlines without accelerating network timings.
import assert from "node:assert/strict";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { setTimeout as wait } from "node:timers/promises";
import { io, type Socket } from "socket.io-client";
import { createApp } from "../apps/server/src/app.ts";
import type { Command, Credentials, Reply, View } from "../packages/contracts/src/index.ts";
let now = 0;
let nextCode = 0;
const { app, registry } = createApp(false, {
  now: () => now,
  code: () => ["AAAAAA", "BBBBBB", "CCCCCC"][nextCode++ % 3]!,
});
const base = await app.listen({ port: 0, host: "127.0.0.1" });
const loop = monitorEventLoopDelay({ resolution: 10 });
const sockets = new Set<Socket>();
const timings: number[] = [];
let peak = 0,
  received = 0,
  maxView = 0;
function sample() {
  global.gc?.();
  return Math.round(process.memoryUsage().heapUsed / 1048576);
}
const initial = sample();
function client() {
  const socket = io(base, { transports: ["websocket"], forceNew: true, reconnection: false });
  sockets.add(socket);
  let v: View;
  let ticket: Credentials;
  let props = 0;
  socket.on("reaction", () => {
    props++;
  });
  socket.on("view", (next: View) => {
    v = next;
    const bytes = Buffer.byteLength(JSON.stringify(v));
    received += bytes;
    maxView = Math.max(bytes, maxView);
    if (!v.result) {
      if (v.role !== "player") assert.equal(v.pick, null);
      assert(v.seats.every((p) => !("pick" in p)));
    }
    if (v.role !== "host") assert(!v.summary && !v.queue.length);
  });
  async function request(command: Command) {
    const id = crypto.randomUUID();
    const r: Reply = await socket
      .timeout(15000)
      .emitWithAck("command", { id, instance: v?.instance, command });
    assert.equal(r.id, id);
    return r;
  }
  async function send(command: Command) {
    const start = performance.now();
    const r = await request(command);
    if (command.type === "pick") timings.push(performance.now() - start);
    if (command.type !== "react" && command.type !== "keep") assert.equal(r.error, undefined);
    if (r.credentials) {
      ticket = r.credentials;
      socket.emit("claimed");
    }
    return r;
  }
  return {
    request,
    send,
    get view() {
      return v;
    },
    get ticket() {
      return ticket;
    },
    get props() {
      return props;
    },
    close() {
      sockets.delete(socket);
      socket.close();
    },
  };
}
async function room(count: number, spectators: number) {
  const host = client();
  await host.send({ type: "create" });
  const code = host.view.code;
  const players = await Promise.all(
    Array.from({ length: count }, async (_, i) => {
      const p = client();
      await p.send({ type: "join", code, name: "Member " + i, spectator: i >= count - spectators });
      return p;
    }),
  );
  await host.send({
    type: "add",
    queueVersion: 0,
    rows: Array.from({ length: 100 }, (_, i) => ({
      title: "Issue " + i,
      url: "",
      description: "a".repeat(200),
    })),
  });
  const votes = players.slice(0, count - spectators);
  const burst = await Promise.all(
    players.map((p) => p.send({ type: "react", round: 1, kind: "star", target: null })),
  );
  assert.equal(burst.filter((r) => !r.error).length, 4);
  const extra = client();
  await extra.send({ type: "resume", credentials: host.ticket });
  await Promise.all(
    players.slice(0, 8).map(async (p) => {
      const tab = client();
      await tab.send({ type: "resume", credentials: p.ticket });
      tab.close();
    }),
  );
  return { host, extra, players, votes };
}
try {
  loop.enable();
  const groups = await Promise.all([room(12, 0), room(50, 0), room(50, 15)]);
  peak = sample();
  for (let round = 1; round <= 4; round++) {
    await Promise.all(
      groups.map(async ({ host, extra, votes }) => {
        if (round > 1) {
          const results = await Promise.all(
            [host, extra].map((tab) => tab.request({ type: "revote", round: round - 1 })),
          );
          assert.equal(results.filter((r) => r.error === "stale").length, 1);
          assert.equal(results.filter((r) => !r.error).length, 1);
        }
        await Promise.all(
          votes.map((p, i) => p.send({ type: "pick", round, value: i % 2 ? "5" : "3" })),
        );
        const attempts = await Promise.all(
          [host, extra].map((tab) => tab.request({ type: "reveal", round })),
        );
        assert.equal(attempts.filter((r) => r.error === "denied").length, 1);
        assert.equal(attempts.filter((r) => !r.error).length, 1);
        assert.equal(host.view.phase, "countdown");
      }),
    );
    now += 3000;
    await Promise.all(
      groups.flatMap(({ votes }) =>
        votes.map(async (p) => {
          const response = await p.request({ type: "pick", round, value: "89" });
          assert.equal(response.error, "denied");
        }),
      ),
    );
    for (const { host, votes } of groups) {
      await host.send({ type: "keep" });
      assert.equal(host.view.result?.votes.filter((v) => v.value).length, votes.length);
      assert(!host.view.result?.votes.some((v) => v.value === "89"));
      assert(host.props <= 4);
    }
    peak = Math.max(peak, sample());
  }
  for (const { host } of groups) {
    await host.send({
      type: "navigate",
      round: 4,
      revision: host.view.revision,
      confirmed: true,
      target: "summary",
    });
    assert.equal(host.view.summary?.items[0]?.attempts.length, 4);
  }
  const active = registry.counts();
  now += 1800000;
  for (const { host } of groups) await host.send({ type: "keep" });
  assert.deepEqual(registry.counts(), { rooms: 0, connections: 0 });
  const replacement = client();
  await replacement.send({ type: "create" });
  const previous = groups.find((g) => g.host.ticket.code === replacement.ticket.code)!;
  assert.notEqual(previous.host.ticket.instance, replacement.ticket.instance);
  await Promise.all(
    [previous.host, ...previous.players].map(async (old) => {
      const tab = client();
      const reply = await tab.request({ type: "resume", credentials: old.ticket });
      assert.equal(reply.error, "ended");
      assert.equal(tab.view, undefined);
      tab.close();
    }),
  );
  assert.deepEqual(registry.counts(), { rooms: 1, connections: 1 });
  await replacement.send({ type: "close" });
  assert.deepEqual(registry.counts(), { rooms: 0, connections: 0 });
  for (const s of sockets) s.close();
  sockets.clear();
  groups.splice(0);
  await wait(250);
  loop.disable();
  timings.sort((a, b) => a - b);
  console.log(
    JSON.stringify({
      active,
      afterExpiry: registry.counts(),
      votes: timings.length,
      ackMs: {
        median: Math.round(timings[Math.floor(timings.length / 2)]!),
        p95: Math.round(timings[Math.floor(timings.length * 0.95)]!),
      },
      maxView,
      received,
      loopP99Ms: Math.round(loop.percentile(99) / 1e6),
      heapMiB: { initial, peak, final: sample() },
    }),
  );
} finally {
  for (const s of sockets) s.close();
  await app.close();
}
