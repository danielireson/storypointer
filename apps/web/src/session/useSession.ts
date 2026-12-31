import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import {
  entrySecret,
  sessionCode,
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
  password: "Enter the correct session password.",
  taken: "That name is already in use. Try another.",
  invalid: "Check your session code and details.",
  denied: "That action is unavailable.",
  stale: "The round changed. Try again.",
  limited: "Please wait before trying again.",
  offline: "Connection lost. Reconnecting…",
  ended: "This session is unavailable. Check the session code.",
};
export const inviteCode =
  location.pathname === "/join"
    ? (new URLSearchParams(location.search).get("session")?.trim().toUpperCase() ?? "")
    : "";
export function joinPath(code: string) {
  return "/join?session=" + encodeURIComponent(code);
}
const latestHost = "storypointer:last-host";
function key(code: string, host: boolean) {
  return `storypointer:${host ? "host" : "hand"}:${code}`;
}
function saved() {
  const host = location.pathname === "/host";
  if (!host && !inviteCode) return;
  try {
    // Each host history entry stays with its own session, even if another
    // tab hosts a new one. A fresh /host opens the most recent host.
    const code = host
      ? (history.state?.sessionCode ?? localStorage.getItem(latestHost))
      : inviteCode;
    if (!sessionCode.safeParse(code).success) return;
    const value = credentials.safeParse(
      JSON.parse(localStorage.getItem(key(code, host)) ?? "null"),
    );
    if (value.success && value.data.code === code) return value.data;
  } catch {
    /* A blocked store still permits an in-memory session. */
  }
}
export function useSession() {
  const [socket] = useState(() =>
    io({ autoConnect: false, transports: ["websocket"], reconnectionDelayMax: 4000 }),
  );
  const [initialTicket] = useState(saved);
  const ticket = useRef<Credentials | undefined>(initialTicket);
  const current = useRef<View | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [online, setOnline] = useState(false);
  const [error, updateError] = useState<{ message: string; code?: Failure }>({ message: "" });
  function setError(message: string, code?: Failure) {
    updateError({ message, code });
  }
  const [ended, setEnded] = useState("");
  const [pending, setPending] = useState<Command | null>(null);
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
        const host = location.pathname === "/host";
        const k = key(t.code, host);
        if (JSON.parse(localStorage.getItem(k) ?? "null")?.token === t.token) {
          localStorage.removeItem(k);
          if (host && localStorage.getItem(latestHost) === t.code)
            localStorage.removeItem(latestHost);
        }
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
        else setError(errors[response.error], response.error);
        return response;
      }
      if (command.type === "resume" && location.pathname === "/host") {
        history.replaceState({ sessionCode: command.credentials.code }, "", "/host");
      }
      if (response.credentials) {
        const t = response.credentials;
        const host = unconfirmed.current?.host ?? command.type === "create";
        unconfirmed.current = null;
        socket.emit("claimed");
        ticket.current = t;
        if (host) history.replaceState({ sessionCode: t.code }, "", "/host");
        else history.replaceState(null, "", joinPath(t.code));
        try {
          localStorage.setItem(key(t.code, host), JSON.stringify(t));
          if (host) localStorage.setItem(latestHost, t.code);
        } catch {
          setError("Storage unavailable. Keep this tab open to stay seated.");
        }
      }
      return response;
    } catch {
      if (socket.connected && (entry || command.type === "recover" || command.type === "resume")) {
        socket.disconnect().connect();
      }
      // A complete session view may arrive even if the separate command receipt times out.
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
  }, [socket]);
  return {
    clearError: () => setError(""),
    view,
    online,
    error: error.message,
    errorCode: error.code,
    ended,
    pending,
    send,
    sync,
    restoring: !!ticket.current && !view,
  };
}
export type Session = ReturnType<typeof useSession>;
export type Live = Session & { view: View };
