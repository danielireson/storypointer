import { it, expect } from "vitest";
import { act, advance, start, project } from "@storypointer/game";
import type { Command } from "@storypointer/contracts";
function room() {
  const r = start("test", "ABC123", "host", 0);
  for (const name of ["Alice", "Bob"])
    r.seats.set(name, { id: name, name, online: true, pick: null });
  const host = (command: Command) => act(r, "host", command, 0);
  const rows = ["A", "B", "C"].map((title) => ({ title, url: "", description: "" }));
  expect(host({ type: "add", rows, queueVersion: 0 })).toBeUndefined();
  const go = (target: number | "summary" | "resume" | "freehand", confirmed = false) =>
    host({ type: "navigate", round: r.round, revision: r.revision, target, confirmed });
  const vote = (name: string, value: string) =>
    act(r, name, { type: "pick", value, round: r.round }, 0);
  const reveal = (a: string, b: string) => {
    expect(vote("Alice", a)).toBeUndefined();
    expect(vote("Bob", b)).toBeUndefined();
    expect(host({ type: "reveal", round: r.round })).toBeUndefined();
    advance(r, 3000);
  };
  const accept = (value: string) => host({ type: "accept", round: r.round, value });
  return { r, host, go, vote, reveal, accept, rows };
}
it("uses only the latest accepted estimate and first reveal per item", () => {
  const { r, host, go, reveal, accept } = room();
  expect(go(2)).toBeUndefined();
  reveal("3", "3");
  expect(accept("3")).toBeUndefined();
  expect(accept("8")).toBe("stale");
  host({ type: "revote", round: r.round });
  reveal("5", "8");
  expect(r.items.get(2)?.accepted).toBe("3");
  expect(accept("8")).toBeUndefined();
  expect(go(3)).toBeUndefined();
  reveal("3", "5");
  expect(accept("5")).toBeUndefined();
  expect(go("summary")).toBeUndefined();
  const summary = project(r, "host", 0).summary!;
  expect(summary.total).toBe(13);
  expect(summary.consensus).toBe(0.5);
  expect(summary.items.map((i) => i.attempts.length)).toEqual([2, 1, 0]);
  expect(summary.text).toBe("A — 8\nB — 5\nC — Unresolved");
  expect(project(r, "Bob", 0).summary).toBeNull();
  expect(go("resume")).toBeUndefined();
  expect(r.active).toBe(3);
  expect(r.attempts.length).toBe(3);
  expect(go(2)).toBeUndefined();
  expect(r.items.get(r.active)?.accepted).toBe("8");
});
it("protects the active round against stale tabs and requires confirmation", () => {
  const { r, host, go, vote, rows, accept } = room();
  expect(act(r, "Alice", { type: "add", rows, queueVersion: 1 }, 0)).toBe("denied");
  expect(host({ type: "add", rows, queueVersion: 0 })).toBe("stale");
  vote("Alice", "?");
  expect(go(2)).toBe("denied");
  expect(go("summary")).toBe("denied");
  expect(host({ type: "move", target: 2, delta: 1, queueVersion: 1 })).toBeUndefined();
  expect(r.queue).toEqual([1, 3, 2, 4]);
  expect(host({ type: "navigate", target: 2, revision: -1, round: 1, confirmed: true })).toBe(
    "stale",
  );
  expect(r.seats.get("Alice")!.pick).toBe("?");
  host({ type: "reveal", round: 1 });
  expect(go(2, true)).toBe("denied");
  advance(r, 3000);
  expect(go(2)).toBe("denied");
  expect(accept("?")).toBe("invalid");
  expect(accept("8")).toBeUndefined();
  expect(go("freehand")).toBeUndefined();
  expect(r.items.get(r.active)?.title).toBe("Quick vote 2");
  expect(r.attempts).toHaveLength(1);
});
it("keeps long histories available without resending them on every pick", () => {
  const { r, host, reveal, accept, go } = room();
  go(2);
  for (let i = 0; i < 500; i++) {
    if (i) host({ type: "revote", round: r.round });
    reveal("3", "5");
    expect(accept(i % 2 ? "8" : "5")).toBeUndefined();
  }
  const active = JSON.stringify(project(r, "host", 0));
  expect(Buffer.byteLength(active)).toBeLessThan(5000);
  go("summary");
  const view = project(r, "host", 0);
  expect(view.summary?.items[0]?.attempts).toHaveLength(500);
  expect(view.summary?.total).toBe(8);
  expect(JSON.stringify(view.summary)).not.toContain("Alice");
  expect(Buffer.byteLength(JSON.stringify(view))).toBeLessThan(100000);
});
it("keeps quick votes in the queue and protects active votes during removal", () => {
  const { r, host, go, vote, reveal, accept } = room();
  const remove = (target: number) => ({
    type: "removeIssue" as const,
    target,
    round: r.round,
    revision: r.revision,
    queueVersion: r.queueVersion,
  });
  const stale = remove(1);
  expect(go("freehand")).toBeUndefined();
  expect(r.queue).toEqual([1, 2, 3, 4, 5]);
  expect(r.queueVersion).toBe(2);
  expect(host(stale)).toBe("stale");
  vote("Alice", "3");
  expect(host(remove(3))).toBeUndefined();
  expect(r.seats.get("Alice")?.pick).toBe("3");
  expect(host(remove(3))).toBe("invalid");
  expect(host({ ...remove(5), revision: r.revision - 1 })).toBe("stale");
  expect(host({ type: "reveal", round: r.round })).toBeUndefined();
  expect(host(remove(5))).toBe("denied");
  advance(r, 3000);
  expect(accept("3")).toBeUndefined();
  expect(host(remove(5))).toBeUndefined();
  expect(r.active).toBe(4);
  expect(r.result).toBeNull();
  expect(host(remove(1))).toBeUndefined();
  expect(go(2)).toBeUndefined();
  reveal("5", "5");
  expect(host(remove(2))).toBeUndefined();
  expect(r.active).toBe(4);
  vote("Bob", "8");
  expect(host(remove(4))).toBeUndefined();
  expect(r.seats.get("Bob")?.pick).toBeNull();
  expect(r.queue).toEqual([6]);
  expect(r.active).toBe(6);
  expect(r.items.get(6)?.title).toBe("Quick vote 3");
  expect(go("summary")).toBeUndefined();
  expect(project(r, "host", 0).summary?.text).toBe("A — Unresolved\nQuick vote 2 — 3");
});
