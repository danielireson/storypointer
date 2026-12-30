import { expect, it } from "vitest";
import { ordinaryCards, presets, resolveDeck, defaults } from "../src/decks.ts";
it("builds presets with optional utilities in order", () => {
  for (const cards of Object.values(presets)) {
    expect(ordinaryCards.parse(cards)).toEqual(cards);
    expect(resolveDeck({ ...defaults, cards })).toEqual([...cards, "?", "☕"]);
    expect(resolveDeck({ ...defaults, cards, utilities: false })).toEqual(cards);
  }
});
it("validates custom labels after trimming and numeric equivalence", () => {
  for (const invalid of [
    [],
    [" "],
    ["a", " a "],
    ["a,b"],
    ["?"],
    ["☕"],
    ["½", ".5"],
    ["1", "1.00"],
    ["a".repeat(33)],
    Array.from({ length: 65 }, (_, i) => String(i)),
  ]) {
    expect(ordinaryCards.safeParse(invalid).success).toBe(false);
  }
  expect(ordinaryCards.parse([" M ", "L", "1"])).toEqual(["M", "L", "1"]);
  expect(ordinaryCards.safeParse(["x".repeat(32)]).success).toBe(true);
});
