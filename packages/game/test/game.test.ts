import { expect, it } from "vitest";
import { start, act, advance, depart, calculate, fibonacci } from "../src/index.ts";
function result(...values: (string | null)[]) {
  return calculate(
    fibonacci,
    values.map((value, i) => ({ id: String(i), name: String(i), value })),
    1,
  );
}
it("counts utilities and abstentions separately from ordinary values", () => {
  expect(result("3", "5", "5", "8", "?", null)).toMatchObject({
    mean: 5.25,
    agreement: 40,
    suggestion: "5",
    low: "3",
    high: "8",
  });
  expect(result("?", "?")).toMatchObject({
    agreement: null,
    mean: null,
    low: null,
    high: null,
    suggestion: null,
    consensus: false,
  });
  expect(result("3")).toMatchObject({ agreement: 100, consensus: false });
  expect(result("3", "3", null).consensus).toBe(true);
  expect(result("3", "3", "5", "5")).toMatchObject({ suggestion: "5", low: "3", high: "5" });
  expect(result(...Array<string>(201).fill("3"), "?").agreement).toBe(99);
});
it("freezes offline voters, cancels when empty and advances only once", () => {
  const room = start("id", "ABC123", "host", 0);
  const vote = { id: "a", name: "A", online: false, pick: "3" };
  room.seats.set("a", vote);
  room.seats.set("b", { id: "b", name: "B", online: false, pick: null });
  const reveal = { type: "reveal", round: 1 } as const;
  act(room, "host", reveal, 0);
  expect([...room.roster]).toEqual(["a"]);
  depart(room, "a");
  expect(room.deadline).toBeNull();
  expect(act(room, "host", reveal, 1)).toBe("denied");
  room.seats.set("a", vote);
  act(room, "host", reveal, 10);
  room.hostPresent = false;
  expect(advance(room, 3009)).toBe(false);
  expect(advance(room, 4000)).toBe(true);
  expect(advance(room, 4001)).toBe(false);
  expect(room.attempts).toHaveLength(1);
  depart(room, "a");
  expect(room.result?.votes[0]?.value).toBe("3");
});
it("ranks numeric labels by value and other decks by position", () => {
  function evaluate(deck: string[], ...labels: string[]) {
    return calculate(
      deck,
      labels.map((value, i) => ({ id: String(i), name: String(i), value })),
      1,
    );
  }
  expect(evaluate(["8", "½", "1"], "½", "1")).toMatchObject({
    mean: 0.75,
    low: "½",
    high: "1",
    suggestion: "1",
  });
  expect(evaluate(["S", "M", "L"], "S", "M", "M", "L")).toMatchObject({
    mean: null,
    agreement: 50,
    low: "S",
    high: "L",
    suggestion: null,
  });
  expect(evaluate(["Z", "10", "A"], "Z", "10", "A")).toMatchObject({
    low: "Z",
    high: "A",
    mean: null,
  });
});
it("separates discussion expiry from reveals and idle activity", () => {
  const r = start("x", "ABC234", "host", 0);
  const cmd = { type: "timer", action: "start", seconds: 3 } as const;
  expect(act(r, "guest", cmd, 0)).toBe("denied");
  act(r, "host", cmd, 0);
  expect(act(r, "host", cmd, 0)).toBe("denied");
  act(r, "host", { type: "timer", action: "pause" }, 2999);
  expect(r.timer.remaining).toBe(1);
  expect(advance(r, 3000)).toBe(false);
  act(r, "host", { type: "timer", action: "start" }, 4000);
  r.hostPresent = false;
  expect(advance(r, 4001)).toBe(true);
  expect(advance(r, 4002)).toBe(false);
  expect(r.timer.expired).toBe(true);
  expect(r.deadline).toBeNull();
  expect(r.result).toBeNull();
  expect(r.expires).toBe(1800000);
  r.hostPresent = true;
  act(r, "host", { type: "timer", action: "reset" }, 4500);
  expect(r.timer.remaining).toBe(3000);
  r.seats.set("one", { id: "one", name: "One", online: true, pick: "3" });
  act(r, "host", cmd, 5000);
  act(r, "host", { type: "reveal", round: 1 }, 5000);
  advance(r, 8000);
  expect(r.timer.expired).toBe(true);
  expect(r.attempts).toHaveLength(1);
});
it("breaks exact decimal ties upwards while preserving near-ties and large labels", () => {
  function decide(deck: string[]) {
    return calculate(
      deck,
      deck.map((value, i) => ({ value, id: String(i), name: String(i) })),
      1,
    );
  }
  expect(decide(["0.3", "0.4"])).toMatchObject({ suggestion: "0.4", mean: 0.35 });
  expect(decide(["-.3", "-0.4"])).toMatchObject({ suggestion: "-.3", mean: -0.35 });
  expect(decide(["0.5", "0.3", "0.4000000000000000001"])).toMatchObject({
    suggestion: "0.4000000000000000001",
  });
  expect(decide(["0.2", "0.3", "0.4", "0.49999999999999999999"])).toMatchObject({
    suggestion: "0.3",
  });
  expect(decide(["0.2", "0.3", "0.4", "0.50000000000000000001"])).toMatchObject({
    suggestion: "0.4",
  });
  expect(decide(["9007199254740993", "9007199254740992"])).toMatchObject({
    suggestion: "9007199254740993",
    low: "9007199254740992",
  });
});
