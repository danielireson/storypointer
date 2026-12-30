import { z } from "zod";
export const presets = {
  Fibonacci: ["0", "1", "2", "3", "5", "8", "13", "21", "34", "55", "89"],
  "Modified Fibonacci": ["0", "½", "1", "2", "3", "5", "8", "13", "20", "40", "100"],
  "Powers of two": ["1", "2", "4", "8", "16", "32", "64"],
  "T-shirt sizes": ["XS", "S", "M", "L", "XL"],
};
export const numericValue = (label: string) =>
  label === "½" ? 0.5 : /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(label) ? Number(label) : NaN;
export const ordinaryCards = z
  .array(z.string().trim().min(1).max(32))
  .min(1)
  .max(64)
  .superRefine((labels, ctx) => {
    const seen = new Set<number | string>();
    for (const label of labels) {
      const n = numericValue(label);
      const key = Number.isFinite(n) ? n : label;
      if (label === "?" || label === "☕" || label.includes(",") || seen.has(key)) {
        ctx.addIssue({
          code: "custom",
          message: "Use distinct labels. Reserve ? and ☕ for utility cards.",
        });
        return;
      }
      seen.add(key);
    }
  });
export const settings = z.strictObject({
  title: z.string().trim().max(80),
  cards: ordinaryCards,
  utilities: z.boolean(),
  auto: z.boolean(),
  wider: z.boolean(),
});
export type Settings = z.infer<typeof settings>;
export const defaults: Settings = {
  title: "",
  cards: presets.Fibonacci,
  utilities: true,
  auto: false,
  wider: false,
};
export function resolveDeck(config: Settings) {
  return config.utilities ? [...config.cards, "?", "☕"] : [...config.cards];
}
