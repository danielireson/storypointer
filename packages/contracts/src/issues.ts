import { z } from "zod";
export const issueTitleLimit = 500;
export const issueInput = z.strictObject({
  title: z
    .string()
    .max(issueTitleLimit)
    .refine((s) => s.trim().length > 0, "Enter a title"),
  url: z
    .string()
    .max(2048)
    .refine((value) => {
      if (!value) return true;
      try {
        const u = new URL(value);
        return ["http:", "https:"].includes(u.protocol) && !u.username && !u.password;
      } catch {
        return false;
      }
    }, "Use a web link without credentials"),
});
export type IssueInput = z.infer<typeof issueInput>;
export const item = issueInput.extend({
  id: z.int(),
  freehand: z.boolean(),
  accepted: z.string().nullable(),
  acceptedRound: z.int().nullable(),
});
export type Item = z.infer<typeof item>;
export const historyItem = item.extend({
  attempts: z.array(
    z.strictObject({
      round: z.int(),
      distribution: z.array(z.strictObject({ label: z.string(), count: z.int() })),
      abstentions: z.int(),
      consensus: z.boolean(),
    }),
  ),
});
export const summary = z.strictObject({
  items: z.array(historyItem),
  total: z.number().nullable(),
  consensus: z.number().nullable(),
  text: z.string(),
});
export type Summary = z.infer<typeof summary>;
export const issuesBatch = z
  .array(issueInput)
  .min(1)
  .max(100)
  .refine(
    (rows) => new TextEncoder().encode(JSON.stringify(rows)).length <= 60000,
    "Use a smaller batch",
  );
