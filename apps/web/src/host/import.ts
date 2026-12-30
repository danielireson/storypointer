import Papa from "papaparse";
import { issueInput, issuesBatch, type IssueInput } from "@storypointer/contracts";
export const fileLimit = 60000;
export function preview(input: string, csv: boolean) {
  const rows: IssueInput[] = [];
  const errors: string[] = [];
  if (new TextEncoder().encode(input).length > fileLimit)
    return { rows, errors: ["Choose a file or paste under 60,000 bytes."] };
  function add(row: IssueInput, index: number) {
    const result = issueInput.safeParse(row);
    if (!result.success)
      errors.push(
        "Row " +
          index +
          ": " +
          result.error.issues.map((i) => i.path.join(".") + " – " + i.message).join(", "),
      );
    else rows.push(result.data);
  }
  if (csv) {
    const parsed = Papa.parse<string[]>(input.replace(/^\uFEFF/, ""), {
      skipEmptyLines: "greedy",
      delimiter: ",",
    });
    const header = parsed.data.shift()?.map((h) => h.trim()) ?? [];
    if (!header.includes("title") || new Set(header).size !== header.length)
      errors.push("Use a title column and distinct headers.");
    for (const e of parsed.errors) errors.push("CSV row " + ((e.row ?? 0) + 1) + ": " + e.message);
    if (parsed.data.length > 100) return { rows, errors: ["Use up to 100 issues at once."] };
    if (!errors.length)
      parsed.data.forEach((row, i) => {
        if (row.length !== header.length) {
          errors.push("Row " + (i + 2) + ": column count does not match");
          return;
        }
        const get = (key: string) => row[header.indexOf(key)] ?? "";
        add(
          { title: get("title"), url: get("url").trim(), description: get("description") },
          i + 2,
        );
      });
  } else {
    const lines = input.split(/\r\n?|\n/);
    if (lines.filter((line) => line.trim()).length > 100)
      return { rows, errors: ["Use up to 100 issues at once."] };
    lines.forEach((title, i) => {
      if (!title.trim()) return;
      add(
        { title, url: /^https?:\/\//i.test(title.trim()) ? title.trim() : "", description: "" },
        i + 1,
      );
    });
  }
  if (!errors.length && !issuesBatch.safeParse(rows).success)
    errors.push("Use 1–100 valid issues within the batch size limit.");
  return { rows, errors };
}
