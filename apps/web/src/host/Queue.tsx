import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { ArrowUp, ArrowDown, Plus, Trash2, Zap } from "lucide-react";
import { issueInput, issueTitleLimit, type IssueInput } from "@storypointer/contracts";
import { preview, fileLimit } from "./import.ts";
import type { Live } from "../session/useSession.ts";
import { InlineAlert } from "../shared/ui.tsx";
import css from "./queue.module.css";
export function navigate(s: Live, target: number | "summary" | "freehand" | "resume") {
  const v = s.view;
  const message = v.result
    ? v.active.acceptedRound !== v.round
      ? "Continue without accepting an estimate? The reveal stays in history."
      : ""
    : v.seats.some((p) => p.voted)
      ? "Discard the private votes and continue?"
      : "";
  if (message && !confirm(message)) return;
  return s.send({
    type: "navigate",
    target,
    confirmed: !!message,
    round: v.round,
    revision: v.revision,
  });
}
export function NewQuickVote({ s }: { s: Live }) {
  return (
    <button
      disabled={!s.online || !!s.pending || !!s.view.deadline}
      onClick={() => navigate(s, "freehand")}
      title="Add a quick vote to the queue and start voting"
    >
      <Zap aria-hidden="true" /> New quick vote
    </button>
  );
}

function Editor({ s, close }: { s: Live; close: () => void }) {
  const [mode, set] = useState("Issue");
  const [input, change] = useState("");
  const [error, warn] = useState("");
  const { rows, errors } = preview(input, mode === "CSV");
  const [saving, save] = useState(false);
  const [queueVersion] = useState(s.view.queueVersion);
  const contents = useRef<HTMLTextAreaElement>(null);
  const readVersion = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  async function commit(rows: IssueInput[]) {
    if (saving) return;
    save(true);
    const response = await s.send({ type: "add", rows, queueVersion });
    save(false);
    if (response && !response.error) close();
    else warn("Check the queue. Reopen the form before retrying.");
  }
  return (
    <section className="stack">
      <div className={css.modes}>
        {["Issue", "Paste", "CSV"].map((m) => (
          <button
            key={m}
            aria-pressed={m === mode}
            onClick={() => {
              if (mode === m) return;
              readVersion.current++;
              set(m);
              change("");
              warn("");
            }}
          >
            {m}
          </button>
        ))}
      </div>
      {mode === "Issue" ? (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            const parsed = issueInput.safeParse(Object.fromEntries(form));
            if (!parsed.success) return warn(parsed.error.issues[0]!.message);
            void commit([parsed.data]);
          }}
        >
          <label>
            Title
            <input ref={inputRef} name="title" required maxLength={issueTitleLimit} />
          </label>
          <label>
            Link (optional)
            <input type="url" maxLength={2048} name="url" placeholder="https://" />
          </label>
          <button className="primary" disabled={saving || !s.online}>
            Save issue
          </button>
        </form>
      ) : (
        <>
          {mode === "CSV" && (
            <label>
              CSV file · title, url
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={async (e) => {
                  const version = ++readVersion.current;
                  const f = e.target.files?.[0];
                  change("");
                  warn("");
                  if (!f) return;
                  if (f.size > fileLimit) return warn("Choose a CSV up to 60,000 bytes.");
                  try {
                    const source = await f.text();
                    if (version === readVersion.current) change(source);
                  } catch {
                    if (version === readVersion.current)
                      warn("Could not read this file. Try again.");
                  }
                }}
              />
            </label>
          )}
          <label>
            {mode === "CSV" ? "CSV contents" : "One title or URL per line"}
            <textarea
              ref={contents}
              aria-invalid={!!input && errors.length > 0}
              aria-describedby={input && errors.length ? "import-error" : undefined}
              rows={6}
              value={input}
              onChange={(e) => {
                readVersion.current++;
                change(e.target.value);
                warn("");
              }}
            />
          </label>
          {input && (
            <section className={css.preview} tabIndex={0} aria-label="Issue preview">
              {errors.length > 0 && (
                <InlineAlert id="import-error">
                  <b>
                    {errors.length} {errors.length === 1 ? "error" : "errors"} to fix
                  </b>
                  {errors.map((message, i) => (
                    <p key={i}>{message}</p>
                  ))}
                  <button onClick={() => contents.current?.focus()}>Edit contents</button>
                </InlineAlert>
              )}
              {rows.map((r, i) => (
                <div key={i}>
                  {i + 1}. {r.title}
                  <small>{r.url}</small>
                </div>
              ))}
            </section>
          )}
          <button
            className="primary"
            disabled={!!errors.length || saving || !s.online}
            onClick={() => commit(rows)}
          >
            Add {rows.length} issues
          </button>
        </>
      )}
      {error && <InlineAlert>{error}</InlineAlert>}
      <button onClick={close}>Cancel</button>
    </section>
  );
}
export default function Queue({ s }: { s: Live }) {
  const [open, show] = useState(false);
  const v = s.view;
  const selected = useRef<HTMLLIElement>(null);
  const previousLength = useRef(v.queue.length);
  useLayoutEffect(() => {
    // The queue update can arrive before the editor closes and restores focus.
    if (open) return;
    const appended = v.queue.length > previousLength.current;
    previousLength.current = v.queue.length;
    const drawer = selected.current?.closest("aside");
    if (appended && drawer) drawer.scrollTop = drawer.scrollHeight;
    else selected.current?.scrollIntoView({ block: "nearest" });
  }, [open, v.active.id, v.queueVersion, v.queue.length]);
  const disabled = !!s.pending || !s.online;
  return (
    <>
      <h2>Issue queue</h2>
      {open ? (
        <Editor s={s} close={() => show(false)} />
      ) : (
        <div className={css.actions}>
          <NewQuickVote s={s} />
          <button autoFocus onClick={() => show(true)}>
            <Plus aria-hidden="true" /> Add issue
          </button>
        </div>
      )}
      <ol className={css.queue}>
        {v.queue.map((item, i) => (
          <li ref={item.id === v.active.id ? selected : null} key={item.id}>
            <button
              aria-current={item.id === v.active.id}
              disabled={disabled || !!v.deadline || item.id === v.active.id}
              onClick={() => navigate(s, item.id)}
            >
              <span className={css.title} title={item.title}>
                {item.title}
              </span>
              {item.accepted && <span className="pill">{item.accepted}</span>}
            </button>
            {([-1, 1] as const).map((delta) => (
              <button
                key={delta}
                aria-label={`Move ${item.title} ${delta === 1 ? "down" : "up"}`}
                disabled={disabled || i + delta < 0 || i + delta >= v.queue.length}
                onClick={() =>
                  s.send({ type: "move", target: item.id, delta, queueVersion: v.queueVersion })
                }
              >
                {delta === 1 ? <ArrowDown /> : <ArrowUp />}
              </button>
            ))}
            <button
              aria-label={`Remove ${item.title} from queue`}
              title="Remove from queue"
              disabled={disabled || (!!v.deadline && item.id === v.active.id)}
              onClick={() => {
                const active = item.id === v.active.id;
                const warning =
                  active && !v.result && v.seats.some((seat) => seat.voted)
                    ? " Private votes will be discarded."
                    : "";
                const fallback = v.queue.length === 1 ? " A new quick vote will start." : "";
                if (
                  confirm(
                    `Remove “${item.title}” from the queue?${warning}${fallback} Revealed results stay in history.`,
                  )
                )
                  s.send({
                    type: "removeIssue",
                    target: item.id,
                    queueVersion: v.queueVersion,
                    round: v.round,
                    revision: v.revision,
                  });
              }}
            >
              <Trash2 />
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}
