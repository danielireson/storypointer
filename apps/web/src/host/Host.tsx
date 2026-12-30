import { Discussion } from "../shared/Discussion.tsx";
import { Throws } from "./Throws.tsx";
import { Confetti, Timer, Mute, useCues } from "./Cues.tsx";
import Queue, { navigate } from "./Queue.tsx";
import { Estimate, Wrap, CloseRoom } from "./Wrap.tsx";
import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { QRCodeSVG } from "qrcode.react";
import { QrCode, List, RotateCcw, Eye, WifiOff } from "lucide-react";
import { Brand, Copy, Progress, Results, Status } from "../shared/ui.tsx";
import type { Live } from "../session/useRoom.ts";
import css from "./host.module.css";

import { cardRadius, position } from "./layout.ts";
const Scene = lazy(() => import("./table3d/Scene.tsx"));
const graphemes = new Intl.Segmenter();
// Leave the end of long names visible so similar labels stay distinguishable.
function seatLabel(name: string) {
  const parts = Array.from(graphemes.segment(name));
  if (parts.length <= 8) return name;
  const split = parts[parts.length - 3]!.index;
  return (
    <>
      <span className={css.prefix}>{name.slice(0, split)}</span>
      {name.slice(split)}
    </>
  );
}
class Boundary extends Component<{ children: ReactNode; fail: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.fail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
function useMedia(query: string) {
  const [matches, setMatches] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);
  return matches;
}
export default function Host({ s }: { s: Live }) {
  const v = s.view;
  const cues = useCues(s);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  const loaded = useCallback(() => setReady(true), []);
  const [qr, showQR] = useState<boolean>();
  const [drawer, toggle] = useState(false);
  const queueButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const narrow = useMedia("(max-width:1040px)");
  const phone = useMedia("(max-width:720px), (max-height:450px)");
  useEffect(() => {
    if (!drawer || v.summary) return;
    closeButton.current?.focus();
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) close();
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [drawer, !!v.summary]);
  function close() {
    toggle(false);
    requestAnimationFrame(() => queueButton.current?.focus());
  }
  const invite = location.origin + "/join?room=" + v.code;
  const visible = qr ?? (!v.result && !v.seats.length);
  const disabled = !s.online || !!s.pending;
  const participants = v.result
    ? v.result.votes.map((b) => ({
        id: b.id,
        name: b.name,
        voted: b.value !== null,
        online: true,
        value: b.value,
      }))
    : v.seats.filter((p) => !v.deadline || p.eligible).map((p) => ({ ...p, value: null }));
  // A removal leaves a gap until this reveal finishes. Keep only slot IDs,
  // never an old label or a departing player's unrevealed state.
  const [locked, lock] = useState<{ round: number; indices: Map<string, number> }>();
  useLayoutEffect(() => {
    if (v.deadline !== null && locked?.round !== v.round) {
      lock({ round: v.round, indices: new Map(participants.map((p, i) => [p.id, i])) });
    } else if (locked && (locked.round !== v.round || v.phase === "voting" || v.summary))
      lock(undefined);
  }, [v.round, v.phase, v.deadline, locked]);
  const indices =
    locked?.round === v.round && (v.deadline !== null || v.result) ? locked.indices : undefined;
  const seats = participants.map((p, i) => ({
    ...p,
    slot: indices?.get(p.id) ?? i,
    places: indices?.size ?? participants.length,
  }));
  if (v.summary)
    return (
      <Wrap s={s}>
        <Mute cues={cues} />
      </Wrap>
    );
  const places = indices?.size ?? seats.length;
  const wide = seats.some((p) => (p.value?.length ?? 0) > 3);
  const compact = phone || places > 20 || wide;
  const slots =
    compact && indices ? Array.from<(typeof seats)[number] | undefined>({ length: places }) : seats;
  if (slots !== seats) for (const seat of seats) slots[seat.slot] = seat;
  const renderScene = !failed && !compact;
  const active = renderScene && ready;
  return (
    <main className={css.host}>
      {cues.celebrating && <Confetti />}
      <div className={css.stage} inert={narrow && drawer}>
        <header className={css.bar}>
          <div className="panel row">
            <Brand sub={v.code} />
            <button
              aria-label="Show QR code"
              aria-pressed={visible}
              onClick={() => showQR(!visible)}
            >
              <QrCode />
            </button>
            <Copy label="Copy join link" text={invite} />
          </div>
          <div className="panel row">
            <div className={css.active}>
              <strong>{v.active.title}</strong>
              {v.active.accepted && <span className="pill">{v.active.accepted}</span>}
              {v.active.url && (
                <a href={v.active.url} rel="noreferrer" target="_blank">
                  Open link
                </a>
              )}
              {v.active.description && (
                <details>
                  <summary>Details</summary>
                  {v.active.description}
                </details>
              )}
            </div>
            <Progress s={s} />
          </div>
          <div className="row">
            <Timer s={s} />
            <Mute cues={cues} />
            <button
              ref={queueButton}
              aria-expanded={drawer}
              onClick={() => (drawer ? close() : toggle(true))}
            >
              <List /> Queue
            </button>
          </div>
        </header>
        <Status s={s} />
        <div
          data-empty={seats.length === 0}
          data-inviting={visible && seats.length > 0}
          data-scene={active ? "3d" : compact ? "compact" : "2d"}
          className={css.space}
        >
          {renderScene && (
            <div className={css.canvas}>
              <Boundary fail={fail}>
                <Suspense fallback={null}>
                  <Scene
                    seats={seats}
                    high={v.result?.high ?? null}
                    low={v.result?.low ?? null}
                    revealed={!!v.result}
                    round={v.round}
                    onFailure={fail}
                    onReady={loaded}
                  />
                </Suspense>
              </Boundary>
            </div>
          )}
          <div className={css.oval}>
            <ol
              aria-label="Table roster"
              data-wide={wide}
              data-density={
                places > 12 ? "dense" : places > 10 ? "medium" : places > 2 ? "regular" : "small"
              }
              className={css.roster}
            >
              {slots.map((seat, i) => {
                if (!seat)
                  return (
                    <li key={"vacant-" + i} aria-hidden="true" style={{ visibility: "hidden" }} />
                  );
                const { x, y } = position(seat.slot, seat.places);
                const radius = cardRadius(seat.slot, seat.places);
                const cue =
                  seat.value && seat.value === v.result?.high
                    ? "High"
                    : seat.value && seat.value === v.result?.low
                      ? "Low"
                      : "";
                return (
                  <li key={seat.id} data-seat={seat.id}>
                    <span
                      className={css.name}
                      title={seat.name}
                      style={{ left: 50 + x * 52 + "%", top: 50 + y * 54 + "%" }}
                    >
                      {!seat.online && <WifiOff size={14} role="img" aria-label="Offline" />}
                      {compact ? seat.name : seatLabel(seat.name)}
                    </span>
                    <span
                      className={
                        css.card +
                        " " +
                        (seat.value ? css.face : seat.voted ? "back" : css.slot) +
                        " " +
                        (cue ? css.extreme : "")
                      }
                      style={{ left: 50 + x * radius * 32 + "%", top: 50 + y * radius * 30 + "%" }}
                    >
                      {seat.value ?? (
                        <>
                          <span aria-hidden="true">{v.result ? "—" : seat.voted ? "◆" : null}</span>
                          <span className="visually-hidden">
                            {v.result ? "Abstained" : seat.voted ? "Voted" : "Waiting"}
                          </span>
                        </>
                      )}
                      {cue && <small>{cue}</small>}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
          {s.online && v.deadline === null && <Throws s={s} key={v.round} />}
          {visible && (
            <section className={"panel stack " + css.invite}>
              <h2>Join table</h2>
              <QRCodeSVG value={invite} size={174} title="Scan to join" />
              <strong className="mono">{v.code}</strong>
            </section>
          )}
        </div>
        <footer className="stack">
          <Results s={s} />
          {v.discussion.state !== "ready" && <Discussion s={s} />}
          <div className="panel row">
            {v.result ? (
              <button
                className="primary"
                disabled={disabled}
                onClick={() => s.send({ type: "revote", round: v.round })}
              >
                <RotateCcw />
                Re-vote
              </button>
            ) : (
              <button
                className="primary"
                disabled={disabled || !v.canReveal}
                onClick={() => s.send({ type: "reveal", round: v.round })}
              >
                <Eye />
                {v.deadline ? "Revealing…" : "Reveal cards"}
              </button>
            )}
            {!v.result && !v.canReveal && !v.deadline && <small>Waiting for a vote</small>}
            {v.discussion.state === "ready" && <Discussion s={s} />}
            <Estimate key={v.round + v.phase} s={s} />
            <button disabled={disabled || !!v.deadline} onClick={() => navigate(s, "summary")}>
              Summary
            </button>
            <CloseRoom s={s} />
          </div>
        </footer>
      </div>
      {drawer && (
        <aside aria-label="Queue and participants" className={"stack " + css.drawer}>
          <button ref={closeButton} onClick={close}>
            Close queue
          </button>
          <Queue s={s} />
          <h2>Participants</h2>
          {[...v.seats, ...v.spectators].map((p) => (
            <div className="row" key={p.id}>
              {p.name}
              <button
                aria-label={"Remove " + p.name}
                disabled={disabled}
                onClick={async (e) => {
                  const row = e.currentTarget.parentElement;
                  const next =
                    row?.nextElementSibling?.querySelector("button") ??
                    row?.previousElementSibling?.querySelector("button");
                  if (!confirm("Remove this participant?")) return;
                  const result = await s.send({ type: "remove", seat: p.id });
                  if (result && !result.error)
                    requestAnimationFrame(() => {
                      (next?.isConnected ? next : closeButton.current)?.focus();
                    });
                }}
              >
                Remove
              </button>
            </div>
          ))}
        </aside>
      )}
    </main>
  );
}
