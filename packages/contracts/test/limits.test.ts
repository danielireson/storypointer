import { expect, it } from "vitest";
import {
  command,
  defaults,
  issueInput,
  issuesBatch,
  entrySecret,
  displayName,
  ordinaryCards,
} from "../src/index.ts";

it("validates every room input at the documented boundary", () => {
  const password = "p".repeat(128),
    title = "s".repeat(80);
  const create = { type: "create", password, settings: { ...defaults, title } };
  const join = { type: "join", password, name: "n".repeat(40), code: "ABC234" };
  for (const c of [create, join]) {
    expect(command.safeParse(c).success).toBe(true);
    expect(command.safeParse({ ...c, password: password + "p" }).success).toBe(false);
  }
  expect(
    command.safeParse({ ...create, settings: { ...defaults, title: title + "s" } }).success,
  ).toBe(false);
  expect(displayName.safeParse(join.name + "n").success).toBe(false);
  expect(displayName.safeParse("  ").success).toBe(false);
  expect(entrySecret.safeParse("u".repeat(43)).success).toBe(true);
  for (const bad of ["u".repeat(42), "u".repeat(44), " ".repeat(43)])
    expect(entrySecret.safeParse(bad).success).toBe(false);
  const cards = Array.from({ length: 64 }, (_, i) => String(i).padStart(32, "x"));
  expect(ordinaryCards.safeParse(cards).success).toBe(true);
  expect(ordinaryCards.safeParse([...cards, "extra"]).success).toBe(false);
});

it("validates timer durations before dispatch", () => {
  for (const seconds of [0, 1, 1.5, 3600, 3601]) {
    const cmd = { type: "timer", action: "start", seconds };
    expect(command.safeParse(cmd).success).toBe(seconds === 1 || seconds === 3600);
  }
});

it("admits maximum-length issues, treats web links as data and rejects credential URLs", () => {
  const row = {
    title: "T".repeat(500),
    url: "https://example.org/".padEnd(2048, "p"),
  };
  expect(issueInput.parse(row)).toEqual(row);
  for (const key of ["title", "url"] as const)
    expect(issueInput.safeParse({ ...row, [key]: row[key] + "x" }).success).toBe(false);
  for (const url of [
    "file:///x",
    "javascript:void(0)",
    "https://u:p@example.org",
    "//example.org",
    "https://u@example.org",
  ]) {
    expect(issueInput.safeParse({ ...row, url }).success).toBe(false);
  }
  const batch = Array.from({ length: 100 }, () => ({ title: "x", url: "" }));
  expect(issuesBatch.safeParse(batch).success).toBe(true);
  expect(issuesBatch.safeParse([...batch, batch[0]]).success).toBe(false);
  expect(issueInput.safeParse({ ...row, description: "unsupported" }).success).toBe(false);
  expect(issuesBatch.safeParse(Array(30).fill(row)).success).toBe(false);
});

it("rejects retired discussion commands", () => {
  for (const action of ["open", "publish", "cancel"])
    expect(command.safeParse({ type: "discussion", action, round: 1 }).success).toBe(false);
  expect(command.safeParse({ type: "reason", value: "scope", round: 1 }).success).toBe(false);
});
