import { createRoot } from "react-dom/client";
import { Brand } from "./shared/ui.tsx";
import { lazy, Suspense, type ReactNode } from "react";
import { useRoom } from "./session/useRoom.ts";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/inter";
import "@fontsource/ibm-plex-mono/500.css";
import "./shared/base.css";
const Entry = lazy(() => import("./entry/Entry.tsx"));
const Host = lazy(() => import("./host/Host.tsx"));
const Hand = lazy(() => import("./controller/Hand.tsx"));

function TableScreen({ children, loading = false }: { children: ReactNode; loading?: boolean }) {
  return (
    <main className="table-screen">
      <div className="stack">
        <Brand />
        <div className={loading ? "fan dealing" : "fan"} aria-hidden="true">
          <span className="back" />
          <span className="back" />
          <span className="back" />
        </div>
        {children}
      </div>
    </main>
  );
}

function Loading({ message = "Loading session…" }: { message?: string }) {
  return (
    <TableScreen loading>
      <p role="status">{message}</p>
    </TableScreen>
  );
}

function App() {
  const s = useRoom();
  if (s.ended)
    return (
      <TableScreen>
        <h1>
          {s.ended === "left"
            ? "You left the session"
            : s.ended === "removed"
              ? "You were removed"
              : "Session has ended"}
        </h1>
        <p>
          {s.ended === "removed" ? (
            "The host removed you from this session. You can join another session or create your own."
          ) : s.ended === "closed" ? (
            "The session can no longer be joined because the host closed the session. History is unavailable."
          ) : (
            <>
              {s.ended === "expired" && "This session expired after inactivity. "}
              {s.ended === "restart" && "The server restarted. "}
              History is unavailable.
            </>
          )}
        </p>
        <button className="primary" onClick={() => location.assign("/")}>
          Back to home
        </button>
      </TableScreen>
    );
  if (s.restoring) return <Loading message={s.error || "Returning to the session…"} />;
  if (!s.view) return <Entry s={s} />;
  const live = { ...s, view: s.view };
  return s.view.role === "host" ? <Host s={live} /> : <Hand s={live} />;
}
createRoot(document.getElementById("root")!).render(
  <Suspense fallback={<Loading />}>
    <App />
  </Suspense>,
);
