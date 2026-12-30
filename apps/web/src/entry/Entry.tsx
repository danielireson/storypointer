import {
  defaults,
  presets,
  ordinaryCards,
  resolveDeck,
  type Reply,
  type Failure,
} from "@storypointer/contracts";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, Users, Presentation } from "lucide-react";
import { initialCode, type Session } from "../session/useRoom.ts";
import { Brand, InlineAlert } from "../shared/ui.tsx";
import styles from "./entry.module.css";
const formErrors: Record<Failure, string> = {
  ended: "Session unavailable",
  taken: "Name already in use",
  password: "Incorrect password",
  invalid: "Check your details",
  denied: "Action unavailable",
  stale: "Try again",
  limited: "Try again shortly",
  offline: "Check your connection",
};

const names = ["Maya", "Liam", "Priya", "Devon", "Emma", "Noah", "Sofia", "Marcus"];
const votes = [3, 5, 8, 5, 3, 8, 5, 3];
const average = votes.reduce((sum, vote) => sum + vote, 0) / votes.length;
function shuffledDelays() {
  const delays = votes.map((_, i) => 200 + i * 180);
  for (let i = delays.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [delays[i], delays[j]] = [delays[j]!, delays[i]!];
  }
  return delays;
}
function previewTilts() {
  const angles: number[] = [];
  const signed = (degrees: number) => (Math.random() < 0.5 ? -degrees : degrees);
  // Pair seats across the vertical centreline. Give one a stronger tilt so
  // opposite cards cannot land at matching or mirrored angles.
  for (const [left, right] of [
    [3, 0],
    [2, 1],
    [5, 6],
    [4, 7],
  ] as const) {
    const mild = signed(4 + Math.random() * 8);
    const strong = signed(22 + Math.random() * 8);
    [angles[left], angles[right]] = Math.random() < 0.5 ? [mild, strong] : [strong, mild];
  }
  return angles;
}
function Preview() {
  const [delays] = useState(shuffledDelays);
  const [tilts] = useState(previewTilts);
  return (
    <div className={styles.preview} aria-hidden="true">
      <div className={styles.felt}>
        <span className={"mono " + styles.progress}>
          <span>Voting…</span>
          <span>Average {average}</span>
        </span>
        {names.map((name, i) => {
          const angle = (Math.PI * (i + 0.5)) / 4;
          return (
            <div
              key={name}
              className={styles.seat}
              data-near={Math.sin(angle) > 0}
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
        {votes.map((vote, i) => {
          const angle = (Math.PI * (i + 0.5)) / 4;
          const x = Math.cos(angle);
          const y = Math.sin(angle);
          return (
            <div
              key={names[i]}
              className={styles.card}
              style={
                {
                  left: 50 + 35 * x + "%",
                  top: 50 + (Math.abs(x) > 0.8 ? 44 : 35) * y + "%",
                  rotate: tilts[i] + "deg",
                  "--from": `translate(${100 * x}px, ${28 * y}px) rotate(${tilts[i]! * 0.7}deg) scale(.75)`,
                  animationDelay: delays[i] + "ms",
                } as CSSProperties
              }
            >
              <div className={styles.flip}>
                <span className="back">◆</span>
                <span className={styles.face}>{vote}</span>
              </div>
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
  const defaultTitle = new Date().toLocaleDateString("en-GB", { dateStyle: "medium" });
  const [title, setTitle] = useState(defaultTitle);
  const [kind, setKind] = useState("Fibonacci");
  const [custom, setCustom] = useState("");
  const [auto, setAuto] = useState(false);
  const [wider, setWider] = useState(false);
  const [observer, setObserver] = useState(false);
  const [utilities, setUtilities] = useState(true);
  const parsed = ordinaryCards.safeParse(
    kind === "Custom" ? custom.split(",") : presets[kind as keyof typeof presets],
  );
  const config = {
    ...defaults,
    auto,
    wider,
    title: title.trim() || defaultTitle,
    cards: parsed.data ?? [],
    utilities,
  };
  const deck = info?.deck ?? [];
  // The session serialises commands. If a session code changes mid-lookup, wait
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
  const message = s.errorCode ? formErrors[s.errorCode] : "Please try again";
  const codeError = s.errorCode === "ended";
  const nameError = s.errorCode === "taken";
  const passwordError = s.errorCode === "password";
  const disabled = !s.online || !!s.pending;
  return (
    <main className={joining ? styles.join : styles.entry}>
      <header className={styles.wordmark}>
        <Brand />
      </header>
      {!joining && (
        <div className={styles.hero}>
          <Preview />
          <div>
            <h1>
              Real-time planning poker
              <br /> for remote teams
            </h1>
            <p>
              Create a session, invite your team and estimate stories together. Vote privately,
              reveal simultaneously and agree on an estimate.
            </p>
          </div>
        </div>
      )}
      <div className={joining ? "" : styles.forms}>
        {!joining && (
          <section className="panel stack">
            <h2>
              <Presentation /> Host a session
            </h2>
            <label>
              Session name
              <input value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <label>
              Estimation scale
              <select value={kind} onChange={(e) => setKind(e.target.value)}>
                {[...Object.keys(presets), "Custom"].map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </label>
            {kind === "Custom" && (
              <label>
                Custom values (comma-separated)
                <input
                  aria-invalid={!parsed.success}
                  aria-describedby={!parsed.success ? "deck-error" : undefined}
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  placeholder="Small, Medium, Large"
                />
              </label>
            )}
            {!parsed.success && (
              <InlineAlert id="deck-error">{parsed.error.issues[0]!.message}</InlineAlert>
            )}
            <div className={styles.deck} role="group" aria-label="Scale preview">
              {resolveDeck(config).map((v) => (
                <b key={v}>{v}</b>
              ))}
            </div>
            <details className={styles.options}>
              <summary>More options</summary>
              <div className="stack">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={utilities}
                    onChange={(e) => setUtilities(e.target.checked)}
                  />{" "}
                  Allow unsure votes (?)
                </label>
                <label>
                  Session password (optional)
                  <input
                    type="password"
                    autoComplete="new-password"
                    maxLength={128}
                    value={lock}
                    onChange={(e) => setLock(e.target.value)}
                  />
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={auto}
                    onChange={(e) => setAuto(e.target.checked)}
                  />{" "}
                  Reveal votes automatically
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={wider}
                    onChange={(e) => setWider(e.target.checked)}
                  />{" "}
                  Allow participants to reveal votes
                </label>
              </div>
            </details>
            <button
              className="primary"
              disabled={disabled || !parsed.success}
              onClick={() => s.send({ type: "create", settings: config, password: lock })}
            >
              {s.pending?.type === "create" ? "Creating session…" : "Create session"} <ArrowRight />
            </button>
          </section>
        )}
        <form
          className="panel stack"
          onSubmit={(e) => {
            e.preventDefault();
            void s.send({ type: "join", code, name, password, spectator: observer });
          }}
        >
          <h2>
            <Users /> Join a session
          </h2>
          {info?.title && <strong>{info.title}</strong>}
          {deck.length > 0 && <div className="pill">{deck.join(" · ")}</div>}
          <label>
            Session code
            <input
              required
              autoCapitalize="characters"
              autoComplete="off"
              maxLength={6}
              placeholder="ABC234"
              aria-invalid={codeError}
              aria-describedby={codeError ? "code-error" : undefined}
              value={code}
              onFocus={(e) => {
                if (initialCode && code === initialCode) e.currentTarget.select();
              }}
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
          {codeError && <InlineAlert id="code-error">{message}</InlineAlert>}
          <label>
            Your name
            <input
              required
              maxLength={40}
              autoComplete="off"
              aria-invalid={nameError}
              aria-describedby={nameError ? "name-error" : undefined}
              value={name}
              onChange={(e) => {
                if (nameError) s.clearError();
                setName(e.target.value);
              }}
            />
          </label>
          {nameError && <InlineAlert id="name-error">{message}</InlineAlert>}
          {(info?.protected || passwordError || password) && (
            <>
              <label>
                Session password
                <input
                  required
                  type="password"
                  autoComplete="off"
                  aria-invalid={passwordError}
                  aria-describedby={passwordError ? "password-error" : undefined}
                  value={password}
                  maxLength={128}
                  onChange={(e) => {
                    if (passwordError) s.clearError();
                    setPassword(e.target.value);
                  }}
                />
              </label>
              {passwordError && <InlineAlert id="password-error">{message}</InlineAlert>}
            </>
          )}
          <fieldset className={styles.roles}>
            <legend>Role</legend>
            <div>
              {["Participant", "Observer"].map((r, i) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={observer === !!i}
                  onClick={() => setObserver(!!i)}
                >
                  {r}
                </button>
              ))}
            </div>
          </fieldset>
          {s.error && !codeError && !nameError && !passwordError && (
            <InlineAlert>{message}</InlineAlert>
          )}
          <button className={joining ? "primary" : ""} disabled={disabled}>
            {s.pending?.type === "join" ? "Joining session…" : "Join session"} <ArrowRight />
          </button>
        </form>
      </div>
      <footer>No sign-up required</footer>
    </main>
  );
}
