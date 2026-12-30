import { it, expect } from "vitest";
import { compare } from "./compare.ts";
const deck = ["S", "M", "L", "?", "☕"];
const first = {
  round: 2,
  abstentions: 0,
  consensus: true,
  distribution: [{ label: "M", count: 2 }],
};
it("only compares the latest two attempts using deck order and a common scale", () => {
  expect(compare(deck, [first])).toBeNull();
  const latest = {
    round: 11,
    abstentions: 1,
    consensus: false,
    distribution: [
      { label: "?", count: 1 },
      { label: "L", count: 4 },
      { label: "S", count: 1 },
    ],
  };
  const result = compare(deck, [{ ...first, round: 1 }, first, latest])!;
  expect(result.scale).toBe(4);
  expect(result.columns.map((c) => [c.round, c.votes, c.abstentions])).toEqual([
    [2, 2, 0],
    [11, 6, 1],
  ]);
  expect(result.rows).toEqual([
    { label: "S", counts: [0, 1] },
    { label: "M", counts: [2, 0] },
    { label: "L", counts: [0, 4] },
    { label: "?", counts: [0, 1] },
  ]);
});
it("includes utility-only attempts and identical distributions", () => {
  const utility = { ...first, consensus: false, distribution: [{ label: "☕", count: 1 }] };
  expect(compare(deck, [utility, { ...utility, round: 4 }])?.rows).toEqual([
    { label: "☕", counts: [1, 1] },
  ]);
});
