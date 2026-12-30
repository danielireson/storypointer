import { useEffect, useState } from "react";
import { ArrowRight, Armchair, Spade } from "lucide-react";
import { initialCode, type Session } from "../session/useRoom.ts";
import { Brand } from "../shared/ui.tsx";
import styles from "./entry.module.css";
const names = ["Maya", "Liam", "Priya", "Devon", "Emma", "Noah", "Sofia", "Marcus"];
function Preview() {
  return (
    <div className={styles.preview} aria-hidden="true">
      <div className={styles.felt}>
        {names.map((name, i) => {
          const angle = (Math.PI * (i + 0.5)) / 4;
          return (
            <div
              key={name}
              className={styles.seat}
              style={{
                left: 50 + 54 * Math.cos(angle) + "%",
                top: 50 + 54 * Math.sin(angle) + "%",
              }}
            >
              <span>{name}</span>
              <i style={{ background: ["#354c48", "#c58059", "#7b89a8", "#47815f"][i % 4] }} />
            </div>
          );
        })}
        {names.map((n, i) => {
          const angle = (Math.PI * (i + 0.5)) / 4;
          return (
            <div
              key={n}
              className="back"
              style={{
                position: "absolute",
                left: 50 + 35 * Math.cos(angle) + "%",
                top: 50 + 34 * Math.sin(angle) + "%",
                transform: `translate(-50%,-50%) rotate(${i * 45 + 22}deg)`,
              }}
            >
              ◆
            </div>
          );
        })}
      </div>
    </div>
  );
}
export default function Entry({ s }: { s: Session }) {
  const joining = location.pathname === "/join";
  const [code, setCode] = useState(initialCode);
  const [name, setName] = useState("");
  const [deck, setDeck] = useState<string[]>([]);
  useEffect(() => {
    if (!s.online || !joining || !initialCode || s.restoring) return;
    void s.send({ type: "lookup", code: initialCode }).then((r) => setDeck(r?.room?.deck ?? []));
  }, [s.online]);
  const disabled = !s.online || !!s.pending;
  return (
    <main className={joining ? styles.join : styles.entry}>
      <header className="row">
        <Brand sub={joining ? "Pocket hand" : "Planning poker"} />
        <span className="pill">{joining ? code || "Join table" : "Free forever · No sign-up"}</span>
      </header>
      {!joining && (
        <div className={styles.hero}>
          <Preview />
          <div>
            <h1>
              Deal your sprint estimates
              <br /> like a real card game
            </h1>
            <p>
              Share the table on your call. Everyone plays a private hand from their phone or
              browser.
            </p>
          </div>
        </div>
      )}
      <div className={joining ? "" : styles.forms}>
        {!joining && (
          <section className="panel stack">
            <h2>
              <Spade /> Start a table
            </h2>
            <p>Fibonacci deck · Utility cards · Manual reveal</p>
            <div className={styles.deck}>
              {["0", "1", "2", "3", "5", "8", "13", "…", "?", "☕"].map((v) => (
                <b key={v}>{v}</b>
              ))}
            </div>
            <button
              className="primary"
              disabled={disabled}
              onClick={() => s.send({ type: "create" })}
            >
              Create table <ArrowRight />
            </button>
          </section>
        )}
        <form
          className="panel stack"
          onSubmit={(e) => {
            e.preventDefault();
            void s.send({ type: "join", code, name });
          }}
        >
          <h2>
            <Armchair /> Pull up a chair
          </h2>
          {deck.length > 0 && <div className="pill">{deck.join(" · ")}</div>}
          <label>
            Room code
            <input
              required
              autoCapitalize="characters"
              autoComplete="off"
              maxLength={6}
              placeholder="ABC234"
              value={code}
              onChange={(e) => {
                setDeck([]);
                setCode(e.target.value.trim().toUpperCase());
              }}
            />
          </label>
          <label>
            Your name
            <input
              required
              maxLength={40}
              autoComplete="off"
              placeholder="Maya"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          {s.error && <p role="alert">{s.error}</p>}
          <button className={joining ? "primary" : ""} disabled={disabled}>
            Join table <ArrowRight />
          </button>
        </form>
      </div>
      <footer>
        {s.online ? "No sign-up. Your pick stays private until reveal." : "Connecting…"}
      </footer>
    </main>
  );
}
