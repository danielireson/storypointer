import { Discussion } from "../shared/Discussion.tsx";
import { Confetti, Timer, useCues } from "./Cues.tsx";
import Queue, { navigate, NewQuickVote } from "./Queue.tsx";
import { Estimate, Wrap } from "./Wrap.tsx";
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
import { ChartColumn, List, RotateCcw, Eye, WifiOff } from "lucide-react";
import { Brand, Copy, Progress, Results, Status } from "../shared/ui.tsx";
import { joinPath, type Live } from "../session/useSession.ts";
import { graphemes, issueTitle } from "../shared/text.ts";
import logo from "../shared/logo.svg";
import css from "./host.module.css";

import { cardRadius, position } from "./layout.ts";
const Scene = lazy(() => import("./table3d/Scene.tsx"));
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

  const [queueOpen, toggle] = useState(false);
  const queueButton = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLElement>(null);
  const narrow = useMedia("(max-width:1040px)");
  const phone = useMedia("(max-width:720px), (max-height:450px)");
  useEffect(() => {
    if (!queueOpen || v.summary) return;
    sidebar.current
      ?.querySelector<HTMLElement>("input, textarea, button:enabled")
      ?.focus({ preventScroll: true });
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) close();
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [queueOpen, !!v.summary]);
  function close() {
    toggle(false);
    requestAnimationFrame(() => queueButton.current?.focus());
  }
  const invite = location.origin + joinPath(v.code);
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
  const places = indices?.size ?? seats.length;
  const wide = seats.some((p) => (p.value?.length ?? 0) > 3);
  const compact = phone || places > 20 || wide;
  const slots =
    compact && indices ? Array.from<(typeof seats)[number] | undefined>({ length: places }) : seats;
  if (slots !== seats) for (const seat of seats) slots[seat.slot] = seat;
  const renderScene = !failed && !compact;
  const mode = compact ? "compact" : failed ? "2d" : ready ? "3d" : "loading";
  const loading = mode === "loading" && !v.summary;
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!loading) return;
    // Keep a live round usable even on machines with slow shader compilation.
    const timeout = window.setTimeout(() => setSlow(true), 3000);
    return () => {
      clearTimeout(timeout);
      setSlow(false);
    };
  }, [loading]);
  if (v.summary) return <Wrap s={s} />;
  const showLoader = loading && (!slow || (!seats.length && v.active.freehand));
  return (
    <main className={css.host}>
      {cues.celebrating && <Confetti />}
      <header className={css.bar}>
        <Brand />
        <div className={css.session}>
          <div className="panel row">
            <strong className={css.title} title={v.title}>
              {v.title || "Session"}
            </strong>
            <Progress s={s} />
          </div>
        </div>
        <div className={css.tools}>
          <Copy label="Copy join link" text={invite} />
          <div className="row">
            <Timer s={s} cues={cues} />
            <button
              ref={queueButton}
              className={css.toggle}
              title="Queue"
              aria-label="Queue"
              aria-expanded={queueOpen}
              onClick={() => (queueOpen ? close() : toggle(true))}
            >
              <List /> <span>Queue</span>
            </button>
          </div>
        </div>
      </header>
      <div className={css.stage} inert={narrow && queueOpen}>
        <div data-scene={mode} className={css.space}>
          {renderScene && (
            <div className={css.canvas} data-canvas>
              <Boundary fail={fail}>
                <Suspense fallback={null}>
                  <Scene
                    instance={v.instance}
                    online={s.online}
                    deadline={v.deadline}
                    consensus={v.result?.consensus ?? false}
                    accepted={v.active.acceptedRound === v.round ? v.active.accepted : null}
                    sync={s.sync}
                    seats={seats}
                    high={v.result?.high ?? null}
                    low={v.result?.low ?? null}
                    revealed={!!v.result}
                    round={v.round}
                    onFailure={fail}
                    onReady={setReady}
                  />
                </Suspense>
              </Boundary>
            </div>
          )}
          {showLoader && (
            <div className={css.loading} role="status">
              <img src={logo} alt="" width="56" height="48" />
              Setting up the table…
            </div>
          )}
          <div className={css.oval} hidden={showLoader}>
            <div id="issue-details" className={css.details}>
              <strong title={v.active.title} aria-label={v.active.title}>
                {issueTitle(v.active.title)}
              </strong>
              {v.active.url && (
                <a title={v.active.url} href={v.active.url} rel="noreferrer" target="_blank">
                  {v.active.url}
                </a>
              )}
            </div>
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
        </div>
      </div>
      <footer className="stack">
        <Results s={s} />
        {v.discussion.state !== "ready" && <Discussion s={s} />}
        <Status s={s} waiting={!v.result && !v.canReveal && !v.deadline} />
        <div className="panel row">
          {v.result ? (
            <>
              <button
                className="primary"
                disabled={disabled}
                title="Estimate the same item again"
                onClick={() => s.send({ type: "revote", round: v.round })}
              >
                <RotateCcw />
                Re-vote
              </button>
              <NewQuickVote s={s} />
            </>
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
          {v.discussion.state === "ready" && <Discussion s={s} />}
          <Estimate key={v.round + v.phase} s={s} />
          <button disabled={disabled || !!v.deadline} onClick={() => navigate(s, "summary")}>
            <ChartColumn aria-hidden="true" /> View summary
          </button>
        </div>
      </footer>
      {queueOpen && (
        <aside ref={sidebar} aria-label="Queue" className={css.drawer}>
          <div className="stack">
            <Queue s={s} />
          </div>
        </aside>
      )}
    </main>
  );
}
