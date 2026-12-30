import { defaults, presets, ordinaryCards, resolveDeck, type Reply } from "@storypointer/contracts";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Armchair, Spade } from "lucide-react";
import { initialCode, type Session } from "../session/useRoom.ts";
import { Brand } from "../shared/ui.tsx";
import styles from "./entry.module.css";
const names = ["Maya", "Liam", "Priya", "Devon", "Emma", "Noah", "Sofia", "Marcus"];
function Preview() {
  return (
    <div className={styles.preview} aria-hidden="true">
      <div className={styles.felt}>
        <span className={"mono " + styles.progress}>
          {names.length} / {names.length} voted
        </span>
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
  const [info, setInfo] = useState<Reply["room"]>();
  const [password, setPassword] = useState("");
  const [lock, setLock] = useState("");
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState("Fibonacci");
  const [custom, setCustom] = useState("");
  const [auto, setAuto] = useState(false);
  const [wider, setWider] = useState(false);
  const [spectator, setSpectator] = useState(false);
  const [utilities, setUtilities] = useState(true);
  const parsed = ordinaryCards.safeParse(
    kind === "Custom" ? custom.split(",") : presets[kind as keyof typeof presets],
  );
  const config = { ...defaults, auto, wider, title, cards: parsed.data ?? [], utilities };
  const deck = info?.deck ?? [];
  // The session serialises commands. If a room code changes mid-lookup, wait
  // for that request to finish before looking up the replacement code.
  const requested = useRef("");
  function changeCode(value: string) {
    requested.current = "";
    s.clearError();
    setInfo(undefined);
    setPassword("");
    setCode(value.trim().toUpperCase());
  }
  useEffect(() => {
    if (!s.online) requested.current = "";
    if (
      !s.online ||
      s.pending ||
      s.restoring ||
      requested.current === code ||
      !/^[A-Z0-9]{6}$/.test(code)
    )
      return;
    requested.current = code;
    void s.send({ type: "lookup", code }).then((r) => {
      if (requested.current === code) setInfo(r?.room);
      else if (r?.error) s.clearError();
    });
  }, [s.online, s.pending, s.restoring, code]);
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
            <div className="row">
              <h2>
                <Spade /> Start a table
              </h2>
              <button
                className="primary"
                disabled={disabled || !parsed.success}
                onClick={() => s.send({ type: "create", settings: config, password: lock })}
              >
                {s.pending?.type === "create" ? "Creating table…" : "Create table"} <ArrowRight />
              </button>
            </div>
            <label>
              Session name (optional)
              <input
                value={title}
                maxLength={80}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Sprint refinement"
              />
            </label>
            <label>
              Voting deck
              <select value={kind} onChange={(e) => setKind(e.target.value)}>
                {[...Object.keys(presets), "Custom"].map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </label>
            {kind === "Custom" && (
              <label>
                Comma-separated cards
                <input
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  placeholder="Small, Medium, Large"
                />
              </label>
            )}
            {!parsed.success && (
              <p role="alert">
                Use 1–64 distinct cards of up to 32 characters each. Leave out blanks, ? and ☕.
              </p>
            )}
            <div className={styles.deck}>
              {resolveDeck(config).map((v) => (
                <b key={v}>{v}</b>
              ))}
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={utilities}
                onChange={(e) => setUtilities(e.target.checked)}
              />{" "}
              Allow unsure votes (?)
            </label>
            <label>
              Set password (optional)
              <input
                type="password"
                autoComplete="new-password"
                maxLength={128}
                value={lock}
                onChange={(e) => setLock(e.target.value)}
              />
            </label>
            <label className="check">
              <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />{" "}
              Automatically reveal when everyone votes
            </label>
            <label className="check">
              <input type="checkbox" checked={wider} onChange={(e) => setWider(e.target.checked)} />{" "}
              Allow players to reveal
            </label>
          </section>
        )}
        <form
          className="panel stack"
          onSubmit={(e) => {
            e.preventDefault();
            void s.send({ type: "join", code, name, password, spectator });
          }}
        >
          <h2>
            <Armchair /> Pull up a chair
          </h2>
          {info?.title && <strong>{info.title}</strong>}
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
              onChange={(e) => changeCode(e.target.value)}
              onPaste={(e) => {
                // Trim a complete code before the input truncates pasted text to six characters.
                const value = e.clipboardData.getData("text/plain").trim();
                if (!/^[a-z0-9]{6}$/i.test(value)) return;
                e.preventDefault();
                changeCode(value);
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
          {(info?.protected || s.error.includes("password") || password) && (
            <label>
              Room password
              <input
                required
                type="password"
                autoComplete="off"
                value={password}
                maxLength={128}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
          )}
          <div className="row" role="group" aria-label="Role">
            {["Player", "Spectator"].map((r, i) => (
              <button
                key={r}
                type="button"
                aria-pressed={spectator === !!i}
                onClick={() => setSpectator(!!i)}
              >
                {r}
              </button>
            ))}
          </div>
          {s.error && <p role="alert">{s.error}</p>}
          <button className={joining ? "primary" : ""} disabled={disabled}>
            {s.pending?.type === "join" ? "Joining table…" : "Join table"} <ArrowRight />
          </button>
        </form>
      </div>
      <footer>
        {s.online ? "No sign-up. Your pick stays private until reveal." : "Connecting…"}
      </footer>
    </main>
  );
}
