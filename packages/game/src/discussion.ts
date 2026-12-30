import {
  reasons,
  minimumResponses,
  type Reason,
  type View,
  type Failure,
} from "@storypointer/contracts";
import type { Room } from "./index.ts";

type Published = Extract<View["discussion"], { state: "published" }>;
export type Discussion =
  | null
  | { state: "cancelled" }
  | { state: "collecting"; choices: Map<string, Reason> }
  | Published;

function canOpen(room: Room) {
  return (
    !!room.result &&
    room.discussion === null &&
    room.items.get(room.active)!.acceptedRound !== room.round
  );
}

export function discussionView(room: Room, actor: string): View["discussion"] {
  const d = room.discussion;
  if (d?.state === "published") return { state: "published", totals: d.totals };
  if (d?.state === "collecting")
    return {
      state: "collecting",
      count: d.choices.size,
      eligible: room.roster.has(actor),
      choice: d.choices.get(actor) ?? null,
    };
  if (canOpen(room) && actor === room.host)
    return { state: "ready", eligibleCount: room.roster.size };
  return { state: "unavailable" };
}

export function discuss(
  room: Room,
  actor: string,
  action: "open" | "publish" | "cancel",
): Failure | undefined {
  if (actor !== room.host || !room.result) return "denied";
  if (action === "open") {
    if (!canOpen(room) || room.roster.size < minimumResponses) return "denied";
    room.discussion = { state: "collecting", choices: new Map() };
    return;
  }
  if (room.discussion?.state !== "collecting") return "denied";
  if (action === "cancel") {
    room.discussion = { state: "cancelled" };
    return;
  }
  const choices = room.discussion.choices;
  if (choices.size < minimumResponses) return "denied";
  const counts = new Map<Reason, number>();
  for (const reason of choices.values()) counts.set(reason, (counts.get(reason) ?? 0) + 1);
  room.discussion = {
    state: "published",
    totals: reasons.flatMap((reason) =>
      counts.has(reason) ? [{ reason, count: counts.get(reason)! }] : [],
    ),
  };
}

export function respond(room: Room, actor: string, value: Reason | null): Failure | undefined {
  const d = room.discussion;
  if (d?.state !== "collecting" || !room.seats.get(actor)?.online || !room.roster.has(actor))
    return "denied";
  if (value === null) d.choices.delete(actor);
  else d.choices.set(actor, value);
}

export function forgetResponse(room: Room, actor: string) {
  if (room.discussion?.state !== "collecting") return;
  room.discussion.choices.delete(actor);
  if (room.roster.size < minimumResponses) room.discussion = { state: "cancelled" };
}
