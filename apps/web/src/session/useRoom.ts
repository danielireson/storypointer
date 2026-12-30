import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import {
  reaction,
  type Reaction,
  entrySecret,
  credentials,
  reply,
  snapshot,
  type Credentials,
  type Command,
  type View,
  type Reply,
  type Failure,
} from "@storypointer/contracts";
const errors: Record<Failure, string> = {
  password: "Enter the correct room password.",
  taken: "That name is already seated. Try another.",
  invalid: "Check your room code and details.",
  denied: "That action is unavailable.",
  stale: "The round changed. Try again.",
  limited: "Please wait before trying again.",
  offline: "Connection lost. Reconnecting…",
  ended: "This table is unavailable. Check the room code.",
};
export const initialCode =
  new URLSearchParams(location.search).get("room")?.trim().toUpperCase() ?? "";
function key(code: string, host: boolean) {
  return `storypointer:${host ? "host" : "hand"}:${code}`;
}
function saved() {
  if (!initialCode || location.pathname === "/") return;
  try {
    const value = credentials.safeParse(
      JSON.parse(localStorage.getItem(key(initialCode, location.pathname === "/host")) ?? "null"),
    );
    if (value.success && value.data.code === initialCode) return value.data;
  } catch {
    /* A blocked store still permits an in-memory session. */
  }
}
export function useRoom() {
  const [socket] = useState(() =>
    io({ autoConnect: false, transports: ["websocket"], reconnectionDelayMax: 4000 }),
  );
  const [initialTicket] = useState(saved);
  const ticket = useRef<Credentials | undefined>(initialTicket);
  const current = useRef<View | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [online, setOnline] = useState(false);
  const [error, setError] = useState("");
  const [ended, setEnded] = useState("");
  const [pending, setPending] = useState<Command | null>(null);
  const [effects] = useState(() => new Set<(event: Reaction) => void>());
  const secret = useRef("");
  const unconfirmed = useRef<{ secret: string; host: boolean } | null>(null);
  const busy = useRef(false);
  const sync = useRef(0);
  useEffect(() => {
    if (ended) socket.disconnect();
  }, [ended, socket]);
  function finish(reason: string) {
    const t = ticket.current;
    if (t)
      try {
        const k = key(t.code, location.pathname === "/host");
        if (JSON.parse(localStorage.getItem(k) ?? "null")?.token === t.token)
          localStorage.removeItem(k);
      } catch {}
    unconfirmed.current = null;
    ticket.current = undefined;
    current.current = null;
    setView(null);
    setEnded(reason);
  }
  async function send(command: Command): Promise<Reply | undefined> {
    if (busy.current || !socket.connected) return;
    const entry = command.type === "create" || command.type === "join";
    if (entry) unconfirmed.current = { secret: secret.current, host: command.type === "create" };
    busy.current = true;
    setPending(command);
    setError("");
    const id =
      globalThis.crypto.randomUUID?.() ??
      "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
        (
          Number(c) ^
          (crypto.getRandomValues(new Uint8Array(1))[0]! & (15 >> (Number(c) / 4)))
        ).toString(16),
      );
    try {
      const response = reply.parse(
        await socket
          .timeout(5000)
          .emitWithAck("command", { id, instance: current.current?.instance, command }),
      );
      if (response.error) {
        if (entry) unconfirmed.current = null;
        if (command.type === "recover" && response.error === "ended") {
          unconfirmed.current = null;
          current.current = null;
          setView(null);
          setError("Entry was interrupted. Try again.");
          return response;
        }
        if (command.type === "resume" && response.error === "ended") finish("ended");
        else setError(errors[response.error]);
        return response;
      }
      if (response.credentials) {
        const t = response.credentials;
        const host = unconfirmed.current?.host ?? command.type === "create";
        unconfirmed.current = null;
        socket.emit("claimed");
        ticket.current = t;
        history.replaceState(null, "", `/${host ? "host" : "join"}?room=${t.code}`);
        try {
          localStorage.setItem(key(t.code, host), JSON.stringify(t));
        } catch {
          setError("Storage unavailable. Keep this tab open to stay seated.");
        }
      }
      return response;
    } catch {
      if (socket.connected && (entry || command.type === "recover" || command.type === "resume")) {
        socket.disconnect().connect();
      }
      // A complete room view may arrive even if the separate command receipt times out.
      const latest = current.current;
      if (
        latest &&
        (command.type === "discussion" || command.type === "reason") &&
        latest.round === command.round
      ) {
        const d = latest.discussion;
        if (
          command.type === "reason"
            ? d.state === "collecting" && d.choice === command.value
            : (command.action === "publish" && d.state === "published") ||
              (command.action === "open" && d.state === "collecting") ||
              (command.action === "cancel" && d.state === "unavailable")
        )
          return;
      }
      setError("No confirmation received. Check your connection and retry.");
    } finally {
      busy.current = false;
      setPending(null);
    }
  }
  useEffect(() => {
    let retry: number | undefined;
    socket.on("entry", async (raw) => {
      secret.current = entrySecret.parse(raw);
      const identity = ticket.current;
      const interrupted = unconfirmed.current;
      if (identity || interrupted) {
        const response = await send(
          identity
            ? { type: "resume", credentials: identity }
            : { type: "recover", secret: interrupted!.secret },
        );
        if (!socket.connected) return;
        if (!response || response.error === "limited") {
          retry = window.setTimeout(() => socket.disconnect().connect(), 10000);
          return;
        }
      }
      setOnline(socket.connected);
    });
    socket.on("disconnect", () => {
      clearTimeout(retry);
      setOnline(false);
    });
    socket.on("ended", finish);
    socket.on("reaction", (raw) => {
      const parsed = reaction.safeParse(raw);
      const v = current.current;
      if (
        parsed.success &&
        v?.instance === parsed.data.instance &&
        v.round === parsed.data.round &&
        !document.hidden
      )
        for (const handle of effects) handle(parsed.data);
    });
    socket.on("view", (raw) => {
      const result = snapshot.safeParse(raw);
      if (!result.success) return;
      const next = result.data,
        previous = current.current;
      if (previous && (previous.instance !== next.instance || next.revision <= previous.revision))
        return;
      sync.current = Date.now() - next.serverTime;
      current.current = next;
      setView(next);
    });
    socket.connect();
    return () => {
      clearTimeout(retry);
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [socket, effects]);
  return {
    effects,
    clearError: () => setError(""),
    view,
    online,
    error,
    ended,
    pending,
    send,
    sync,
    restoring: !!ticket.current && !view,
  };
}
export type Session = ReturnType<typeof useRoom>;
export type Live = Session & { view: View };
