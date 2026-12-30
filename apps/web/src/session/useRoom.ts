import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import {
  reaction,
  type Reaction,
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
  const ticket = useRef<Credentials | undefined>(saved());
  const current = useRef<View | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [online, setOnline] = useState(false);
  const [error, setError] = useState("");
  const [ended, setEnded] = useState("");
  const [pending, setPending] = useState<Command | null>(null);
  const [effects] = useState(() => new Set<(event: Reaction) => void>());
  const busy = useRef(false);
  const sync = useRef(0);
  function finish(reason: string) {
    const t = ticket.current;
    if (t)
      try {
        const k = key(t.code, location.pathname === "/host");
        if (JSON.parse(localStorage.getItem(k) ?? "null")?.token === t.token)
          localStorage.removeItem(k);
      } catch {}
    ticket.current = undefined;
    current.current = null;
    setView(null);
    setEnded(reason);
  }
  async function send(command: Command): Promise<Reply | undefined> {
    if (busy.current || !socket.connected) return;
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
        if (command.type === "resume" && response.error === "ended") finish("ended");
        else setError(errors[response.error]);
        return response;
      }
      if (response.credentials) {
        const t = response.credentials;
        const host = command.type === "create";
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
      setError("No confirmation received. Check your connection and retry.");
    } finally {
      busy.current = false;
      setPending(null);
    }
  }
  useEffect(() => {
    socket.on("connect", async () => {
      if (ticket.current) await send({ type: "resume", credentials: ticket.current });
      setOnline(socket.connected);
    });
    socket.on("disconnect", () => {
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
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [socket, effects]);
  return {
    effects,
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
