import { discuss, discussionView, respond, forgetResponse, type Discussion } from "./discussion.ts";
import { newTimer, control, expire } from "./timer.ts";
import { initialHistory, addFreehand, append, summarise } from "./history.ts";
import {
  defaults,
  resolveDeck,
  decimalNumber,
  decimalUnits,
  type Settings,
} from "@storypointer/contracts";
import type { Command, Failure, Result, View } from "@storypointer/contracts";
export const fibonacci = resolveDeck(defaults);
export const idle = 30 * 60_000;
export type Seat = {
  spectator?: boolean;
  pending?: boolean;
  id: string;
  name: string;
  online: boolean;
  pick: string | null;
};
export function start(
  id: string,
  code: string,
  host: string,
  now: number,
  config: Settings = defaults,
  locked = false,
) {
  return {
    id,
    code,
    host,
    timer: newTimer(),
    hostPresent: true,
    seats: new Map<string, Seat>(),
    deck: resolveDeck(config),
    title: config.title,
    locked,
    auto: config.auto,
    wider: config.wider,
    round: 1,
    revision: 0,
    deadline: null as number | null,
    roster: new Set<string>(),
    result: null as Result | null,
    discussion: null as Discussion,
    queueVersion: 0,
    ...initialHistory(),
    expires: now + idle,
    warning: false,
  };
}
export type Room = ReturnType<typeof start>;
const ordinary = (label: string) => label !== "?";

export function calculate(deck: string[], votes: Result["votes"], round: number): Result {
  const submitted = votes.flatMap((v) => (v.value === null ? [] : [v.value]));
  const cards = deck.filter(ordinary);
  const units = new Map(cards.map((label) => [label, decimalUnits(label)]));
  const numeric = ![...units.values()].includes(null);
  const distribution = deck
    .map((label) => ({ label, count: submitted.filter((v) => v === label).length }))
    .filter((d) => d.count);
  const ranked = distribution.filter((d) => ordinary(d.label));
  if (numeric) ranked.sort((a, b) => Number(units.get(a.label)! - units.get(b.label)!));
  const best = Math.max(0, ...ranked.map((d) => d.count));
  let mean: number | null = null;
  let suggestion: string | null = null;
  if (numeric && ranked.length) {
    const count = ranked.reduce((n, d) => n + d.count, 0);
    const total = ranked.reduce((n, d) => n + units.get(d.label)! * BigInt(d.count), 0n);
    mean = decimalNumber(total) / count;
    // Compare distances before division so a decimal midpoint always ties.
    let nearest: bigint | undefined;
    for (const label of cards) {
      const value = units.get(label)!;
      const delta = value * BigInt(count) - total;
      const distance = delta < 0n ? -delta : delta;
      if (
        nearest === undefined ||
        distance < nearest ||
        (distance === nearest && value > units.get(suggestion!)!)
      ) {
        nearest = distance;
        suggestion = label;
      }
    }
  }
  return {
    round,
    votes,
    distribution,
    mean,
    suggestion,
    agreement: !best
      ? null
      : best === submitted.length
        ? 100
        : Math.min(99, Math.round((100 * best) / submitted.length)),
    consensus: best >= 2 && best === submitted.length,
    low: ranked.length > 1 ? ranked[0]!.label : null,
    high: ranked.length > 1 ? ranked.at(-1)!.label : null,
  };
}
function eligible(room: Room, s: Seat) {
  if (s.spectator) return false;
  return room.deadline !== null ? room.roster.has(s.id) : s.online || s.pick !== null;
}
function revealable(room: Room) {
  return (
    !room.summaryOpen &&
    room.hostPresent &&
    !room.result &&
    room.deadline === null &&
    [...room.seats.values()].some((s) => s.pick !== null)
  );
}
function authorisedReveal(r: Room, actor: string) {
  const seat = r.seats.get(actor);
  return revealable(r) && (actor === r.host || (r.wider && !!seat?.online && !seat.spectator));
}
export function reconsider(room: Room, time: number) {
  if (!room.auto || !revealable(room)) return;
  if ([...room.seats.values()].every((s) => !eligible(room, s) || s.pick !== null))
    act(room, room.host, { type: "reveal", round: room.round }, time);
}
export function advance(room: Room, now: number) {
  let changed = expire(room.timer, now);
  if (!room.warning && now >= room.expires - 300000) {
    room.warning = true;
    changed = true;
  }
  if (room.deadline !== null && now >= room.deadline) {
    const ballots = [...room.roster].map((id) => {
      const { name, pick } = room.seats.get(id)!;
      return { id, name, value: pick };
    });
    room.result = calculate(room.deck, ballots, room.round);
    room.attempts.push(room.result);
    room.attemptItems.set(room.round, room.active);
    room.deadline = null;
    changed = true;
  }
  return changed;
}
export function depart(room: Room, id: string) {
  room.seats.delete(id);
  room.roster.delete(id);
  forgetResponse(room, id);
  if (room.deadline !== null && ![...room.seats.values()].some((s) => s.pick !== null))
    room.deadline = null;
}
function fresh(room: Room) {
  room.discussion = null;
  for (const s of room.seats.values()) {
    s.pick = null;
    s.spectator = s.pending ?? s.spectator;
    s.pending = undefined;
  }
  room.result = null;
  room.roster.clear();
  room.round++;
}
export function act(room: Room, actor: string, c: Command, now: number): Failure | undefined {
  if ("round" in c && room.round !== c.round) return "stale";
  const seat = room.seats.get(actor);
  if (room.summaryOpen && c.type !== "navigate" && c.type !== "keep") return "denied";
  switch (c.type) {
    case "discussion":
      return discuss(room, actor, c.action);
    case "reason":
      return respond(room, actor, c.value);
    case "timer":
      if (actor !== room.host) return "denied";
      return control(room.timer, c.action, now, c.seconds);
    case "add":
      if (actor !== room.host) return "denied";
      if (c.queueVersion !== room.queueVersion) return "stale";
      append(room, c.rows);
      room.queueVersion++;
      return;
    case "removeIssue": {
      if (actor !== room.host) return "denied";
      if (c.queueVersion !== room.queueVersion || c.revision !== room.revision) return "stale";
      const index = room.queue.indexOf(c.target);
      if (index < 0) return "invalid";
      const active = room.active === c.target;
      if (active && room.deadline !== null) return "denied";
      room.queue.splice(index, 1);
      room.queueVersion++;
      // Keep the metadata for revealed attempts, including accepted estimates.
      if (![...room.attemptItems.values()].includes(c.target)) room.items.delete(c.target);
      if (active) {
        const next = room.queue[index] ?? room.queue[index - 1];
        if (next === undefined) addFreehand(room);
        else room.active = next;
        fresh(room);
      }
      return;
    }
    case "move": {
      if (actor !== room.host) return "denied";
      if (c.queueVersion !== room.queueVersion) return "stale";
      const from = room.queue.indexOf(c.target);
      const to = from + c.delta;
      if (from < 0 || to < 0 || to >= room.queue.length) return "invalid";
      room.queue.splice(from, 1);
      room.queue.splice(to, 0, c.target);
      room.queueVersion++;
      return;
    }
    case "accept": {
      if (actor !== room.host || !room.result) return "denied";
      const item = room.items.get(room.active)!;
      if (item.acceptedRound === room.round) return "stale";
      if (!ordinary(c.value) || !room.deck.includes(c.value)) return "invalid";
      if (room.discussion?.state === "collecting") room.discussion = null;
      item.accepted = c.value;
      item.acceptedRound = room.round;
      return;
    }
    case "navigate": {
      if (actor !== room.host || room.deadline !== null) return "denied";
      if (c.revision !== room.revision) return "stale";
      if (room.summaryOpen !== (c.target === "resume")) return "denied";
      const undecided = room.result
        ? room.items.get(room.active)!.acceptedRound !== room.round
        : [...room.seats.values()].some((p) => p.pick !== null);
      if (!room.summaryOpen && undecided && !c.confirmed) return "denied";
      if (c.target === "summary") {
        room.discussion = null;
        room.summaryOpen = true;
        room.result = null;
        for (const s of room.seats.values()) s.pick = null;
        return;
      }
      if (typeof c.target === "number") {
        if (!room.queue.includes(c.target) || c.target === room.active) return "invalid";
        room.active = c.target;
      } else if (c.target === "freehand") {
        addFreehand(room);
        room.queueVersion++;
      }
      room.summaryOpen = false;
      fresh(room);
      return;
    }
    case "switch":
      if (!seat?.online) return "denied";
      if (room.deadline !== null || room.result)
        seat.pending = c.spectator === !!seat.spectator ? undefined : c.spectator;
      else {
        seat.spectator = c.spectator;
        seat.pending = undefined;
        if (c.spectator) seat.pick = null;
      }
      return;
    case "keep":
      return;
    case "reveal":
      if (!authorisedReveal(room, actor)) return "denied";
      room.roster = new Set(
        [...room.seats.values()].filter((s) => eligible(room, s)).map((s) => s.id),
      );
      room.deadline = now + 3000;
      return;
    case "revote":
      if (actor !== room.host || !room.result) return "denied";
      fresh(room);
      return;
    case "pick":
    case "withdraw":
      if (!seat?.online || room.result || !eligible(room, seat)) return "denied";
      if (c.type === "pick") {
        if (!room.deck.includes(c.value)) return "invalid";
        seat.pick = c.value;
      } else {
        if (room.deadline !== null || seat.pick === null) return "denied";
        seat.pick = null;
      }
      return;
    default:
      return "invalid";
  }
}
export function project(r: Room, actor: string, serverTime: number): View {
  const self = r.seats.get(actor);
  return {
    instance: r.id,
    code: r.code,
    title: r.title,
    protected: r.locked,
    revision: r.revision,
    serverTime,
    deck: r.deck,
    expires: r.expires,
    timer: { ...r.timer },
    warning: r.warning,
    hostPresent: r.hostPresent,
    round: r.round,
    deadline: r.deadline,
    active: { ...r.items.get(r.active)! },
    queueVersion: r.queueVersion,
    queue: actor === r.host ? r.queue.map((id) => ({ ...r.items.get(id)! })) : [],
    summary: r.summaryOpen && actor === r.host ? summarise(r, r.deck) : null,
    phase: r.summaryOpen
      ? "summary"
      : r.result
        ? "revealed"
        : r.deadline !== null
          ? "countdown"
          : "voting",
    self: actor,
    role: r.host === actor ? "host" : self?.spectator ? "spectator" : "player",
    nextRole: self?.pending === undefined ? null : self.pending ? "spectator" : "player",
    spectators: [...r.seats.values()]
      .filter((s) => s.spectator)
      .map(({ id, name, online }) => ({ id, name, online })),
    auto: r.auto,
    wider: r.wider,
    pick: r.result ? null : (self?.pick ?? null),
    canVote: !r.summaryOpen && !!self?.online && !r.result && eligible(r, self),
    canReveal: authorisedReveal(r, actor),
    seats: [...r.seats.values()]
      .filter((s) => !s.spectator)
      .map((s) => ({
        id: s.id,
        name: s.name,
        online: s.online,
        voted: s.pick !== null,
        eligible: eligible(r, s),
      })),
    discussion: discussionView(r, actor),
    result: r.result,
  };
}
