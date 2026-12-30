import { expect, it } from "vitest";
import { act, advance, depart, project, start } from "../src/index.ts";
import type { Command } from "@storypointer/contracts";
function split(values: (string | null)[] = ["3", "5", "5", "8", "?"]) {
  const room = start("id", "ABC123", "host", 0);
  values.forEach((pick, i) =>
    room.seats.set(String(i), { id: String(i), name: String(i), online: true, pick }),
  );
  const run = (actor: string, c: Command) => act(room, actor, c, 3000);
  const host = (action: "open" | "publish" | "cancel") =>
    run("host", { type: "discussion", action, round: 1 });
  const view = (actor = "host") => project(room, actor, 3000).discussion;
  act(room, "host", { type: "reveal", round: 1 }, 0);
  expect(host("open")).toBe("denied");
  advance(room, 3000);
  return { room, run, host, view };
}
it("collects five reasons separately from estimates and keeps only totals", () => {
  const { room, run, host, view } = split();
  expect(host("open")).toBeUndefined();
  for (let i = 0; i < 5; i++)
    expect(
      run(String(i), { type: "reason", round: 1, value: i < 3 ? "scope" : "dependencies" }),
    ).toBeUndefined();
  expect(view()).toEqual({ state: "collecting", count: 5, eligible: false, choice: null });
  expect(view("4")).toMatchObject({ choice: "dependencies", eligible: true });
  expect(host("publish")).toBeUndefined();
  expect(view("0")).toEqual({
    state: "published",
    totals: [
      { reason: "scope", count: 3 },
      { reason: "dependencies", count: 2 },
    ],
  });
  expect(room.discussion).toEqual(view());
  depart(room, "1");
  expect(view("0")).toEqual(view());
  expect(host("open")).toBe("denied");
  expect(run("host", { type: "accept", round: 1, value: "5" })).toBeUndefined();
  expect(view().state).toBe("published");
  expect(room.attempts).toHaveLength(1);
  expect(room.result).toMatchObject({ agreement: 40, mean: 5.25 });
  expect(run("host", { type: "revote", round: 1 })).toBeUndefined();
  expect(view().state).toBe("unavailable");
  expect(run("0", { type: "reason", round: 1, value: "scope" })).toBe("stale");
});

it("requires three seats and cancels when the revealed roster shrinks", () => {
  expect(split(["3", "8"]).host("open")).toBe("denied");
  const { room, run, host, view } = split(["3", null, "8", "?"]);
  expect(host("open")).toBeUndefined();
  for (const id of ["0", "1", "2"])
    expect(run(id, { type: "reason", round: 1, value: "testing" })).toBeUndefined();
  depart(room, "1");
  expect(view()).toMatchObject({ count: 2 });
  expect(host("publish")).toBe("denied");
  depart(room, "0");
  expect(room.discussion).toEqual({ state: "cancelled" });
  expect(host("open")).toBe("denied");
});
it.each(["cancel", "accept", "summary", "revote", "freehand"] as const)(
  "discards private responses on %s",
  (action) => {
    const { room, run, host, view } = split();
    host("open");
    run("0", { type: "reason", round: 1, value: "testing" });
    const error =
      action === "cancel"
        ? host("cancel")
        : run(
            "host",
            action === "accept"
              ? { type: "accept", round: 1, value: "5" }
              : action === "revote"
                ? { type: "revote", round: 1 }
                : { type: "navigate", target: action, round: 1, revision: 0, confirmed: true },
          );
    expect(error).toBeUndefined();
    expect(room.discussion).toEqual(action === "cancel" ? { state: "cancelled" } : null);
    expect(view("0").state).toBe("unavailable");
    expect(JSON.stringify(project(room, "host", 3001))).not.toContain("testing");
    expect(host("open")).toBeTruthy();
  },
);
