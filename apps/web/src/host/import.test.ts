import { it, expect } from "vitest";
import { preview } from "./import.ts";
it("preserves quoted titles and line order while ignoring extra columns", () => {
  const result = preview(
    '\uFEFFtitle,url,description\r\n"Add, edit",https://example.com,"First\r\n""second"""\r\nμ,,',
    true,
  );
  expect(result.errors).toEqual([]);
  expect(result.rows[0]).toEqual({
    title: "Add, edit",
    url: "https://example.com",
  });
  expect(preview("  A  \nA\n\nhttps://example.com", false).rows.map((r) => r.title)).toEqual([
    "  A  ",
    "A",
    "https://example.com",
  ]);
});
it("rejects bad headers, sizes and unsafe links before mutation", () => {
  for (const bad of [
    "",
    "url\nabc",
    "title,url\nHi,javascript:alert(1)",
    'title\n"unclosed',
    "title,title\na,b",
    "title\na,b",
    "title,url\n,https://example.com",
    "title\n" + "x".repeat(60000),
  ])
    expect(preview(bad, true).errors.length).toBeGreaterThan(0);
  expect(preview(Array(100).fill("a").join("\n"), false).errors).toEqual([]);
  expect(preview(Array(101).fill("a").join("\n"), false).errors).toHaveLength(1);
});
it("checks the exact source byte budget and fields", () => {
  const title = "t".repeat(240);
  const url = "https://example.org/".padEnd(2048, "x");
  const csv = (a: string, b: string) => preview(["title,url", [a, b].join(",")].join("\n"), true);
  expect(csv(title, url).errors).toEqual([]);
  expect(csv(title + "x", url).errors.length).toBeGreaterThan(0);
  expect(csv(title, url + "x").errors.length).toBeGreaterThan(0);
  expect(preview("hello".padStart(60000, "\n"), false).errors).toEqual([]);
  expect(preview("hello".padStart(60001, "\n"), false).errors.length).toBeGreaterThan(0);
});
