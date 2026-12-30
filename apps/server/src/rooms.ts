import { createHmac, timingSafeEqual, randomBytes, randomInt, randomUUID } from "node:crypto";
import type { Server, Socket } from "socket.io";
import { request, type Reply } from "@storypointer/contracts";
import {
  act,
  reconsider,
  advance,
  depart,
  idle,
  project,
  start,
  type Room,
} from "@storypointer/game";

type Member = {
  entry?: string;
  delivered?: number;
  nextReaction?: number;
  actor: string;
  token: string;
  sockets: Set<Socket>;
  receipts: Map<string, Reply>;
};
type Live = {
  broadcast?: NodeJS.Immediate;
  effects: number[];
  verifier?: Buffer;
  state: Room;
  members: Map<string, Member>;
  timer?: NodeJS.Timeout;
};
type Binding = { live: Live; member: Member };
export interface Options {
  now?: () => number;
  code?: () => string;
}
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function newCode() {
  return Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
}
export function installRooms(io: Server, { now = Date.now, code = newCode }: Options = {}) {
  // Ephemeral verifier. Neither the secret nor the digest leaves this process.
  let stopping = false;
  const secret = randomBytes(32);
  const digest = (instance: string, password: string) =>
    createHmac("sha256", secret).update(instance).update(password).digest();
  const rooms = new Map<string, Live>();
  const bindings = new Map<Socket, Binding>();
  // A transport can disappear after the room mutation and before its first reply.
  // Only the original client knows its server-issued entry secret.
  const entries = new Map<string, Binding>();
  function forget(m: Member) {
    if (m.entry) entries.delete(m.entry);
    m.entry = undefined;
  }
  const limits = new Map<string, { until: number; count: number }>();
  function allow(key: string, max: number, time: number) {
    let bucket = limits.get(key);
    if (!bucket || time >= bucket.until) {
      for (const [k, b] of limits) if (time >= b.until) limits.delete(k);
      bucket = { until: time + 60000, count: 0 };
      limits.set(key, bucket);
    }
    return ++bucket.count <= max;
  }
  function revoke(l: Live, m: Member, reason: string) {
    for (const s of m.sockets) {
      bindings.delete(s);
      s.emit("ended", reason);
    }
    forget(m);
    m.sockets.clear();
    m.receipts.clear();
    l.members.delete(m.actor);
  }
  function close(l: Live, reason: string) {
    clearTimeout(l.timer);
    clearImmediate(l.broadcast);
    rooms.delete(l.state.code);
    for (const m of l.members.values()) revoke(l, m, reason);
  }
  function deliver(r: Room, m: Member, time: number) {
    if (!m.sockets.size || m.delivered === r.revision) return;
    const view = project(r, m.actor, time);
    for (const socket of m.sockets) socket.emit("view", view);
    m.delivered = r.revision;
  }
  function broadcast(l: Live, time: number) {
    clearImmediate(l.broadcast);
    l.broadcast = undefined;
    for (const member of l.members.values()) deliver(l.state, member, time);
  }
  function publish(l: Live, time: number, activity = false, sender?: Member) {
    const r = l.state;
    if (activity) {
      r.expires = time + idle;
      r.warning = false;
    }
    reconsider(r, time);
    r.revision++;
    // In larger rooms one poll cycle may contain dozens of simultaneous votes.
    // Send the actor's snapshot before its ack. Other recipients need only
    // the latest complete view from this turn. Always flush deadlines immediately.
    if (sender && l.members.size > 13 && !r.deadline && !r.summaryOpen) {
      deliver(r, sender, time);
      l.broadcast ??= setImmediate(() => {
        l.broadcast = undefined;
        const current = now();
        if (rooms.get(r.code) === l && tick(l, current)) broadcast(l, current);
      });
    } else broadcast(l, time);
    clearTimeout(l.timer);
    const due = Math.min(
      r.timer.end ?? Infinity,
      r.deadline ?? Infinity,
      r.expires - (r.warning ? 0 : 300000),
    );
    // Node timers can wake before the wall-clock deadline. Keep the same
    // deadline pending instead of leaving a countdown frozen at zero.
    function wake() {
      if (rooms.get(r.code) !== l) return;
      const current = now();
      if (current < due) l.timer = setTimeout(wake, Math.max(1, due - current)).unref();
      else tick(l, current);
    }
    l.timer = setTimeout(wake, Math.max(1, due - now())).unref();
  }
  function tick(l: Live, time: number) {
    if (time >= l.state.expires) {
      close(l, "expired");
      return false;
    }
    if (advance(l.state, time)) publish(l, time);
    return true;
  }
  function bind(socket: Socket, l: Live, actor: string, existing?: Member) {
    const m = existing ?? {
      actor,
      token: randomBytes(32).toString("base64url"),
      sockets: new Set<Socket>(),
      receipts: new Map<string, Reply>(),
    };
    l.members.set(actor, m);
    m.sockets.add(socket);
    bindings.set(socket, { live: l, member: m });
    if (actor === l.state.host) l.state.hostPresent = true;
    else l.state.seats.get(actor)!.online = true;
    return m;
  }
  // All room mutations complete synchronously before another command can enter.
  function handle(socket: Socket, data: unknown): Reply {
    const parsed = request.safeParse(data);
    if (!parsed.success) return { id: null, error: "invalid" };
    const { id, command: c, instance } = parsed.data;
    if (stopping) return { id, error: "ended" };
    const time = now();
    const binding = bindings.get(socket);
    if (binding) {
      const { live: l, member: m } = binding;
      if (!tick(l, time)) return { id, error: "ended" };
      const r = l.state;
      if (instance !== r.id && c.type !== "create" && c.type !== "join")
        return { id, error: "stale" };
      const key = ("round" in c ? c.round : "room") + ":" + id;
      const cached = m.receipts.get(key);
      if (cached) return cached;
      if (instance !== r.id) return { id, error: "stale" };
      const response: Reply = { id };
      if (c.type === "close") {
        if (r.host !== m.actor) return { id, error: "denied" };
        close(l, "closed");
        return response;
      }
      if (c.type === "leave" || c.type === "remove") {
        const target = c.type === "remove" ? l.members.get(c.seat) : m;
        if (!target || target.actor === r.host || (c.type === "remove" && m.actor !== r.host))
          return { id, error: "denied" };
        depart(r, target.actor);
        revoke(l, target, c.type === "leave" ? "left" : "removed");
      } else {
        const error = act(r, m.actor, c, time);
        if (error) response.error = error;
        else if (c.type === "react") {
          l.effects = l.effects.filter((end) => end > time);
          if ((m.nextReaction ?? 0) > time || l.effects.length >= 4) response.error = "limited";
          else {
            m.nextReaction = time + 1500;
            l.effects.push(time + 1100);
            const event = {
              id: randomUUID(),
              instance: r.id,
              round: c.round,
              kind: c.kind,
              target: c.target,
            };
            for (const host of l.members.get(r.host)!.sockets)
              host.volatile.emit("reaction", event);
          }
        }
      }
      if (!response.error)
        publish(
          l,
          time,
          true,
          ["react", "pick", "withdraw", "reason"].includes(c.type) ? m : undefined,
        );
      m.receipts.set(key, response);
      if (m.receipts.size > 256) m.receipts.delete(m.receipts.keys().next().value!);
      return response;
    }
    if (
      c.type !== "create" &&
      c.type !== "join" &&
      c.type !== "resume" &&
      c.type !== "recover" &&
      c.type !== "lookup"
    )
      return { id, error: "denied" };
    const creating = c.type === "create";
    if (
      !allow(
        socket.handshake.address + (creating ? ":create" : ":entry"),
        creating ? 30 : 600,
        time,
      )
    )
      return { id, error: "limited" };
    if (c.type === "recover") {
      const entry = entries.get(c.secret);
      if (!entry || !tick(entry.live, time)) return { id, error: "ended" };
      const { live, member } = entry;
      bind(socket, live, member.actor, member);
      publish(live, time, false, member);
      return {
        id,
        credentials: { code: live.state.code, instance: live.state.id, token: member.token },
      };
    }
    let live: Live;
    const actor = randomUUID();
    if (creating) {
      let candidate = code();
      while (rooms.has(candidate)) candidate = code();
      const instance = randomUUID();
      live = {
        state: start(instance, candidate, actor, time, c.settings, !!c.password),
        effects: [],
        members: new Map(),
        verifier: c.password ? digest(instance, c.password) : undefined,
      };
      rooms.set(candidate, live);
    } else {
      const found = rooms.get(c.type === "resume" ? c.credentials.code : c.code);
      if (!found || !tick(found, time)) return { id, error: "ended" };
      live = found;
      const r = live.state;
      if (c.type === "lookup")
        return { id, room: { code: r.code, deck: r.deck, title: r.title, protected: r.locked } };
      if (c.type === "resume") {
        const member = [...live.members.values()].find((m) => m.token === c.credentials.token);
        if (r.id !== c.credentials.instance || !member) return { id, error: "ended" };
        forget(member);
        bind(socket, live, member.actor, member);
        publish(live, time, false, member);
        return { id };
      }
      if (live.verifier && !timingSafeEqual(live.verifier, digest(r.id, c.password ?? "")))
        return { id, error: "password" };
      if ([...r.seats.values()].some((s) => s.name.toLowerCase() === c.name.toLowerCase()))
        return { id, error: "taken" };
      r.seats.set(actor, {
        id: actor,
        name: c.name,
        spectator: c.spectator,
        online: true,
        pick: null,
      });
    }
    const member = bind(socket, live, actor);
    const response = {
      id,
      credentials: { code: live.state.code, instance: live.state.id, token: member.token },
    };
    if (socket.data.entry) {
      const secret: string = socket.data.entry;
      delete socket.data.entry;
      member.entry = secret;
      entries.set(secret, { live, member });
    }
    member.receipts.set("room:" + id, response);
    publish(live, time, true, member);
    return response;
  }
  io.use((_, next) => next(stopping ? new Error("ended") : undefined));
  io.on("connection", (socket) => {
    socket.data.entry = randomBytes(32).toString("base64url");
    socket.emit("entry", socket.data.entry);
    socket.on("claimed", () => {
      const binding = bindings.get(socket);
      if (binding) forget(binding.member);
    });
    socket.on("command", (data: unknown, ack: unknown) => {
      if (typeof ack === "function") ack(handle(socket, data));
    });
    socket.on("disconnect", () => {
      const binding = bindings.get(socket);
      if (!binding) return;
      const { live: l, member: m } = binding;
      bindings.delete(socket);
      m.sockets.delete(socket);
      const time = now();
      if (!tick(l, time) || m.sockets.size) return;
      if (l.state.host === m.actor) l.state.hostPresent = false;
      else l.state.seats.get(m.actor)!.online = false;
      publish(l, time, false, m);
    });
  });
  return {
    counts: () => ({ rooms: rooms.size, connections: bindings.size }),
    stop() {
      stopping = true;
      for (const l of rooms.values()) close(l, "restart");
      limits.clear();
    },
  };
}
