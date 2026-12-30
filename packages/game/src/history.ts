import type { IssueInput, Item, Summary, Result } from "@storypointer/contracts";
import { numericValue } from "@storypointer/contracts";

export function initialHistory() {
  return {
    active: 1,
    serial: 1,
    freehands: 1,
    summaryOpen: false,
    queue: [] as number[],
    items: new Map<number, Item>([[1, freehand(1, 1)]]),
    attempts: [] as Result[],
    attemptItems: new Map<number, number>(),
  };
}
function freehand(id: number, n: number): Item {
  return {
    id,
    title: "Freehand " + n,
    freehand: true,
    accepted: null,
    acceptedRound: null,
    url: "",
    description: "",
  };
}
type History = ReturnType<typeof initialHistory>;
export function addFreehand(h: History) {
  const id = ++h.serial;
  h.items.set(id, freehand(id, ++h.freehands));
  h.active = id;
}
export function append(h: History, rows: IssueInput[]) {
  for (const row of rows) {
    const id = ++h.serial;
    h.items.set(id, { ...row, id, freehand: false, accepted: null, acceptedRound: null });
    h.queue.push(id);
  }
}
export function summarise(h: History, deck: string[]): Summary {
  const grouped = new Map<number, Summary["items"][number]["attempts"]>();
  for (const r of h.attempts) {
    const id = h.attemptItems.get(r.round)!;
    const list = grouped.get(id) ?? [];
    list.push({
      round: r.round,
      distribution: r.distribution,
      abstentions: r.votes.filter((v) => v.value === null).length,
      consensus: r.consensus,
    });
    grouped.set(id, list);
  }
  const items = [...h.items.values()]
    .filter((item) => !item.freehand || grouped.has(item.id))
    .map((item) => ({ ...item, attempts: grouped.get(item.id) ?? [] }));
  const revealed = items.filter((i) => i.attempts.length > 0);
  const estimates = items.flatMap((i) => (i.accepted === null ? [] : [numericValue(i.accepted)]));
  const numeric = deck.every(
    (label) => label === "?" || label === "☕" || Number.isFinite(numericValue(label)),
  );
  const total =
    numeric && estimates.length
      ? Number(estimates.reduce((a, b) => a + b, 0).toPrecision(15))
      : null;
  const consensus = revealed.length
    ? revealed.filter((i) => i.attempts[0]?.consensus).length / revealed.length
    : null;
  const text = items
    .map((item) => item.title.replace(/[\r\n]+/g, " ") + " — " + (item.accepted ?? "Unresolved"))
    .join("\n");
  return { items, total, consensus, text };
}
