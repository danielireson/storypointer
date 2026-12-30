import { createRoot } from "react-dom/client";
import { lazy, Suspense } from "react";
import { useRoom } from "./session/useRoom.ts";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/inter";
import "@fontsource/ibm-plex-mono/500.css";
import "./shared/base.css";
const Entry = lazy(() => import("./entry/Entry.tsx"));
const Host = lazy(() => import("./host/Host.tsx"));
const Hand = lazy(() => import("./controller/Hand.tsx"));
function App() {
  const s = useRoom();
  if (s.ended)
    return (
      <main className="ended stack">
        <h1>
          {s.ended === "left"
            ? "You left the table"
            : s.ended === "removed"
              ? "You were removed"
              : "This room has ended"}
        </h1>
        <p>
          {s.ended === "expired" && "This room expired after inactivity. "}
          {s.ended === "restart" && "The server restarted. "}
          {s.ended === "closed" && "The facilitator closed the table. "}
          The session history is unavailable.
        </p>
        <a href="/">Create table</a>
        <a href="/join">Join table</a>
      </main>
    );
  if (s.restoring) return <p role="status">{s.error || "Returning to the table…"}</p>;
  if (!s.view) return <Entry s={s} />;
  const live = { ...s, view: s.view };
  return s.view.role === "host" ? <Host s={live} /> : <Hand s={live} />;
}
createRoot(document.getElementById("root")!).render(
  <Suspense fallback={<p>Loading table…</p>}>
    <App />
  </Suspense>,
);
