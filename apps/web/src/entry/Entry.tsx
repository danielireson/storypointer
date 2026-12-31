import {
  defaults,
  presets,
  sessionCode,
  ordinaryCards,
  resolveDeck,
  type Failure,
} from "@storypointer/contracts";
import { useState } from "react";
import { useMedia } from "../shared/useMedia.ts";
import voting from "./voting.mp4";
import revealed from "./revealed.webp";
import { ArrowRight, Users, Presentation } from "lucide-react";
import { inviteCode, type Session } from "../session/useSession.ts";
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

function Preview() {
  const compact = useMedia("(max-width: 720px) and (max-height: 680px)");
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const [failed, setFailed] = useState(false);
  if (compact) return null;
  if (reduced || failed) return <img className={styles.preview} src={revealed} alt="" />;
  return (
    <video
      className={styles.preview}
      aria-hidden="true"
      src={voting}
      poster={revealed}
      muted
      playsInline
      autoPlay
      onError={() => setFailed(true)}
    />
  );
}

export default function Entry({ s }: { s: Session }) {
  const joining = location.pathname === "/join";
  const [code, setCode] = useState(inviteCode);
  const [invalidCode, setInvalidCode] = useState(false);
  const [name, setName] = useState("");
  const [password, setPassword] = useState<string>();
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
  function changeCode(value: string) {
    s.clearError();
    setInvalidCode(false);
    setPassword(undefined);
    setCode(value.trim().toUpperCase());
  }
  async function join() {
    if (!sessionCode.safeParse(code).success) return setInvalidCode(true);
    const response = await s.send({ type: "join", code, name, password, spectator: observer });
    if (response?.error === "password" && password === undefined) {
      setPassword("");
      s.clearError();
    }
  }
  const message = s.errorCode ? formErrors[s.errorCode] : "Please try again";
  const codeError = invalidCode || s.errorCode === "ended";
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
            void join();
          }}
        >
          <h2>
            <Users /> Join a session
          </h2>
          <label>
            Session code
            <input
              required
              disabled={s.pending?.type === "join"}
              title="Enter a six-character session code"
              autoCapitalize="characters"
              autoComplete="off"
              maxLength={6}
              placeholder="ABC234"
              aria-invalid={codeError}
              aria-describedby={codeError ? "code-error" : undefined}
              value={code}
              onFocus={(e) => {
                if (inviteCode && code === inviteCode) e.currentTarget.select();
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
          {codeError && (
            <InlineAlert id="code-error">
              {invalidCode ? "Enter a six-character code" : message}
            </InlineAlert>
          )}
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
          {password !== undefined && (
            <>
              <label>
                Session password
                <input
                  required
                  type="password"
                  autoComplete="off"
                  autoFocus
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
    </main>
  );
}
