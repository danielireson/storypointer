import type { Summary } from "@storypointer/contracts";

type Attempts = Summary["items"][number]["attempts"];

export function compare(deck: string[], attempts: Attempts) {
  const earlier = attempts.at(-2);
  const latest = attempts.at(-1);
  if (!earlier || !latest) return null;
  const columns = [earlier, latest].map((a) => ({
    round: a.round,
    votes: a.distribution.reduce((n, d) => n + d.count, 0),
    abstentions: a.abstentions,
    counts: new Map(a.distribution.map((d) => [d.label, d.count])),
  }));
  const rows = deck
    .filter((label) => columns.some((c) => c.counts.has(label)))
    .map((label) => ({
      label,
      counts: columns.map((c) => c.counts.get(label) ?? 0),
    }));
  const scale = Math.max(1, ...rows.flatMap((row) => row.counts));
  return { columns, rows, scale };
}
