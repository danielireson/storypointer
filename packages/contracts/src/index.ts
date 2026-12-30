import { item, summary, issuesBatch } from "./issues.ts";
export * from "./issues.ts";
import { settings } from "./decks.ts";
export * from "./decks.ts";
import { z } from "zod";
export const roomCode = z.string().regex(/^[A-Z0-9]{6}$/);
export const displayName = z.string().trim().min(1).max(40);
const id = z.uuid();
const label = z.string().min(1).max(32);
const role = z.enum(["host", "player", "spectator"]);
export const entrySecret = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const credentials = z.strictObject({
  code: roomCode,
  instance: id,
  token: z.string().length(43),
});
export type Credentials = z.infer<typeof credentials>;
const vote = z.strictObject({ id, name: displayName, value: label.nullable() });
export const result = z.strictObject({
  round: z.int(),
  votes: z.array(vote),
  distribution: z.array(z.strictObject({ label, count: z.int() })),
  mean: z.number().nullable(),
  agreement: z.int().nullable(),
  suggestion: label.nullable(),
  low: label.nullable(),
  high: label.nullable(),
  consensus: z.boolean(),
});
export type Result = z.infer<typeof result>;
const metadata = z.strictObject({
  code: roomCode,
  deck: z.array(label),
  title: z.string(),
  protected: z.boolean(),
});
export const reasons = ["scope", "dependencies", "risk", "testing", "context"] as const;
export const minimumResponses = 3;
const reason = z.enum(reasons);
export type Reason = z.infer<typeof reason>;
const discussion = z.discriminatedUnion("state", [
  z.strictObject({ state: z.literal("unavailable") }),
  z.strictObject({ state: z.literal("ready"), eligibleCount: z.int().nonnegative() }),
  z.strictObject({
    state: z.literal("collecting"),
    count: z.int().nonnegative(),
    eligible: z.boolean(),
    choice: reason.nullable(),
  }),
  z.strictObject({
    state: z.literal("published"),
    totals: z.array(z.strictObject({ reason, count: z.int().positive() })),
  }),
]);
export const snapshot = metadata.extend({
  instance: id,
  revision: z.int(),
  queueVersion: z.int(),
  serverTime: z.number(),
  round: z.int(),
  phase: z.enum(["voting", "countdown", "revealed", "summary"]),
  active: item,
  queue: z.array(item),
  summary: summary.nullable(),
  deadline: z.number().nullable(),
  expires: z.number(),
  timer: z.strictObject({
    end: z.number().nullable(),
    remaining: z.number(),
    duration: z.number(),
    expired: z.boolean(),
  }),
  warning: z.boolean(),
  hostPresent: z.boolean(),
  self: id,
  role,
  nextRole: z.enum(["player", "spectator"]).nullable(),
  spectators: z.array(z.strictObject({ id, name: displayName, online: z.boolean() })),
  auto: z.boolean(),
  wider: z.boolean(),
  pick: label.nullable(),
  canVote: z.boolean(),
  canReveal: z.boolean(),
  seats: z.array(
    z.strictObject({
      id,
      name: displayName,
      online: z.boolean(),
      voted: z.boolean(),
      eligible: z.boolean(),
    }),
  ),
  discussion,
  result: result.nullable(),
});
export type View = z.infer<typeof snapshot>;
export const prop = z.enum(["heart", "star", "coffee"]);
const destination = { round: z.int(), kind: prop, target: id.nullable() };
export const reaction = z.strictObject({ id, instance: id, ...destination });
export type Reaction = z.infer<typeof reaction>;
export const command = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("discussion"),
    round: z.int(),
    action: z.enum(["open", "publish", "cancel"]),
  }),
  z.strictObject({ type: z.literal("reason"), round: z.int(), value: reason.nullable() }),
  z.strictObject({ type: z.literal("react"), ...destination }),
  z.strictObject({
    type: z.literal("timer"),
    action: z.enum(["start", "pause", "reset"]),
    seconds: z.int().min(1).max(3600).optional(),
  }),
  z.strictObject({ type: z.literal("add"), rows: issuesBatch, queueVersion: z.int() }),
  z.strictObject({
    type: z.literal("move"),
    target: z.int(),
    delta: z.union([z.literal(1), z.literal(-1)]),
    queueVersion: z.int(),
  }),
  z.strictObject({
    type: z.literal("navigate"),
    target: z.union([z.int(), z.literal("summary"), z.literal("freehand"), z.literal("resume")]),
    round: z.int(),
    revision: z.int(),
    confirmed: z.boolean(),
  }),
  z.strictObject({ type: z.literal("accept"), value: label, round: z.int() }),
  z.strictObject({
    type: z.literal("create"),
    settings: settings.optional(),
    password: z.string().max(128).optional(),
  }),
  z.strictObject({ type: z.literal("lookup"), code: roomCode }),
  z.strictObject({
    type: z.literal("join"),
    spectator: z.boolean().optional(),
    code: roomCode,
    name: displayName,
    password: z.string().max(128).optional(),
  }),
  z.strictObject({ type: z.literal("resume"), credentials }),
  z.strictObject({ type: z.literal("recover"), secret: entrySecret }),
  z.strictObject({ type: z.enum(["leave", "close", "keep"]) }),
  z.strictObject({ type: z.literal("switch"), spectator: z.boolean(), round: z.int() }),
  z.strictObject({ type: z.literal("remove"), seat: id }),
  z.strictObject({ type: z.enum(["reveal", "revote", "withdraw"]), round: z.int() }),
  z.strictObject({ type: z.literal("pick"), round: z.int(), value: label }),
]);
export type Command = z.infer<typeof command>;
export const request = z.strictObject({ id, instance: id.optional(), command });
export const errorCode = z.enum([
  "invalid",
  "ended",
  "denied",
  "taken",
  "password",
  "stale",
  "limited",
  "offline",
]);
export type Failure = z.infer<typeof errorCode>;
export const reply = z.strictObject({
  id: id.nullable(),
  error: errorCode.optional(),
  credentials: credentials.optional(),
  room: metadata.optional(),
});
export type Reply = z.infer<typeof reply>;
