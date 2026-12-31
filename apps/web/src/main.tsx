import { createRoot } from "react-dom/client";
import { Brand, InlineAlert, LoadingMark } from "./shared/ui.tsx";
import { lazy, Suspense, useEffect, type ReactNode } from "react";
import { useSession, type Session } from "./session/useSession.ts";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/inter";
import "@fontsource/ibm-plex-mono/500.css";
import "./shared/base.css";
const Entry = lazy(() => import("./entry/Entry.tsx"));
const Host = lazy(() => import("./host/Host.tsx"));
const Hand = lazy(() => import("./controller/Hand.tsx"));

function TableScreen({ children }: { children: ReactNode }) {
  return (
    <main className="table-screen">
      <div className="stack">{children}</div>
    </main>
  );
}

function Loading({ message = "Loading session…", error }: { message?: string; error?: string }) {
  return (
    <TableScreen>
      <LoadingMark home message={message} />
      {error && <InlineAlert>{error}</InlineAlert>}
    </TableScreen>
  );
}

const homeTitle = document.title;
function pageTitle({ view, ended }: Session) {
  if (ended)
    return ended === "left"
      ? "You left the session"
      : ended === "removed"
        ? "You were removed"
        : "Session has ended";
  if (view?.role === "host") return view.summary ? "Session summary" : "Host session";
  if (view) return view.role === "spectator" ? "Observer" : "Voting";
  if (location.pathname === "/host") return "Host session";
  if (location.pathname === "/join") return "Join session";
  return "";
}

function App() {
  const s = useSession();
  const title = pageTitle(s);
  useEffect(() => {
    document.title = title ? title + " – Storypointer" : homeTitle;
  }, [title]);
  if (s.ended)
    return (
      <TableScreen>
        <Brand />
        <h1>{title}</h1>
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
  if (s.restoring) return <Loading message="Returning to the session…" error={s.error} />;
  if (!s.view) return <Entry s={s} />;
  const live = { ...s, view: s.view };
  return s.view.role === "host" ? <Host s={live} /> : <Hand s={live} />;
}
createRoot(document.getElementById("root")!).render(
  <Suspense fallback={<Loading />}>
    <App />
  </Suspense>,
);
