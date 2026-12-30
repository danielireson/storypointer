import { z } from "zod";
export const presets = {
  Fibonacci: ["0", "1", "2", "3", "5", "8", "13", "21", "34", "55", "89"],
  "Modified Fibonacci": ["0", "½", "1", "2", "3", "5", "8", "13", "20", "40", "100"],
  "Powers of two": ["1", "2", "4", "8", "16", "32", "64"],
  "T-shirt sizes": ["XS", "S", "M", "L", "XL"],
};
// All permitted decimal labels fit this common scale. Keep it internal
// to validation and calculations, and send only labels and JSON numbers.
const labelLimit = 32;
export function decimalUnits(label: string): bigint | null {
  if (label === "½") label = "0.5";
  if (label.length > labelLimit || !/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(label)) return null;
  const [integer, fraction = ""] = label.split(".");
  return BigInt(integer + fraction.padEnd(labelLimit, "0"));
}
export function decimalNumber(units: bigint) {
  return Number(String(units) + "e-" + labelLimit);
}
export const ordinaryCards = z
  .array(
    z.string().trim().min(1, "Enter missing values").max(labelLimit, "Use 32 characters or fewer"),
  )
  .min(1, "Enter a value")
  .max(64, "Use up to 64 values")
  .superRefine((labels, ctx) => {
    const seen = new Set<bigint | string>();
    for (const label of labels) {
      const key = decimalUnits(label) ?? label;
      const reserved = label === "?" || label.includes("☕") || label.includes(",");
      if (reserved || seen.has(key)) {
        ctx.addIssue({
          code: "custom",
          message: reserved ? "Remove reserved symbols" : "Use unique values",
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
  return config.utilities ? [...config.cards, "?"] : [...config.cards];
}
