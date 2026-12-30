import { capabilities } from "@/lib/capabilities";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { AnimatePresence } from "motion/react";
import type { PenaltyOption, WheelOption } from "@/lib/api";
import { RoundMenu } from "./RoundMenu";
import { DrinkChoices } from "./DrinkChoices";
import { roundLabels as labels } from "@/lib/roundLanguage";
import type {
  GameEvent,
  GameState,
  Player,
  PubLocation,
  Randomise,
  RouteHole,
} from "@/lib/types";
import { GolfBallLogo } from "./GolfBallLogo";
import { BottomSheet } from "./ui/BottomSheet";
import { ShareModal } from "./ShareModal";
import { WildcardSheet } from "./WildcardSheet";

type Props = {
  game: GameState;
  events?: GameEvent[];
  wildcards?: WheelOption[];
  player?: Player;
  pubs: PubLocation[];
  penalties: PenaltyOption[];
  onChange: (game: GameState) => void;
  onScore?: () => void;
  onCourseOpened: () => void;
  children: ReactNode;
};

function CourseSheet({
  game,
  pubs,
  player,
  onClose,
}: Pick<Props, "game" | "pubs" | "player"> & { onClose: () => void }) {
  const start = useRef<HTMLDivElement>(null);
  const mapped = pubs.length > 0;
  const active = game.status === "ACTIVE";
  const host = capabilities(game, player?.id).canEditCourse;
  const stops = game.holes.map((hole) => ({
    hole,
    pub: pubs.find((p) => p.hole === hole.hole)?.name,
    score: player?.scores[hole.hole - 1],
  }));
  const current =
    active &&
    stops.find(
      (stop) => stop.hole.hole === player?.currentHole && stop.score == null,
    );
  const remaining = stops.filter(
    (stop) => stop !== current && stop.score == null,
  );
  const played = stops.filter((stop) => stop.score != null);

  function group(title: string, entries: typeof stops) {
    if (!entries.length) return null;
    return (
      <section className="course-group">
        <h3 className="eyebrow">{title}</h3>
        <ol aria-label={title}>
          {entries.map(({ hole, pub, score }) => (
            <li key={hole.hole} value={hole.hole}>
              <span className="stop-number">
                <span className="sr-only">Hole </span>
                {hole.hole}
              </span>
              <div className="min-w-0">
                {pub && <strong>{pub}</strong>}
                <DrinkChoices hole={hole} />
              </div>
              <div className="stop-par">
                Par {hole.par}
                {score != null && <span>Score {score}</span>}
              </div>
            </li>
          ))}
        </ol>
      </section>
    );
  }

  return (
    <BottomSheet
      title={mapped ? labels.route : labels.course}
      onClose={onClose}
      initialFocusRef={start}
      footer={
        <div className="course-footer">
          {mapped && (
            <Link className="round-link" href="/game/map">
              <FoldMap />
              Open map
            </Link>
          )}
          {host && (
            <Link className="round-link" href="/game/route">
              {mapped ? "Edit pub route" : "Add pub route"}
            </Link>
          )}
          <button className="round-close" onClick={onClose}>
            Close
          </button>
        </div>
      }
    >
      <div ref={start} tabIndex={-1} className="course-overview">
        {current && (
          <ol aria-label="Current hole">
            <li
              value={current.hole.hole}
              aria-current="step"
              className="current-stop"
            >
              <div className="eyebrow">
                Playing now · Par {current.hole.par}
              </div>
              <h3 className="font-display">
                Hole {current.hole.hole}
                {current.pub && " · " + current.pub}
              </h3>
              <DrinkChoices hole={current.hole} />
            </li>
          </ol>
        )}
        {group(active ? "Up next" : "Unplayed", remaining)}
        {group("Played", played)}
      </div>
    </BottomSheet>
  );
}

function RoundBar({
  canInvite,
  onInvite,
  onMenu,
}: {
  canInvite: boolean;
  onInvite: () => void;
  onMenu: () => void;
}) {
  return (
    <header className="round-bar">
      <div className="font-display flex items-center gap-1.5">
        <GolfBallLogo size={23} />
        PUB GOLF
      </div>
      {canInvite && (
        <button onClick={onInvite}>
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <circle cx="9" cy="7" r="4" />
            <path d="M2 21v-2a7 7 0 0 1 14 0v2M19 6v8m-4-4h8" />
          </svg>
          {labels.invite}
        </button>
      )}
      <button onClick={onMenu}>
        <span aria-hidden="true">☰</span>
        {labels.menu}
      </button>
    </header>
  );
}

function HoleBanner({
  hole,
  holes,
  pub,
  player,
  isPlayed,
}: {
  hole: RouteHole;
  holes: RouteHole[];
  pub?: PubLocation;
  player?: Player;
  isPlayed: boolean;
}) {
  const directions = pub && !isPlayed ? walkingDirections(pub) : null;
  return (
    <div className="hole-banner">
      <p className="eyebrow text-[var(--color-accent)]">
        Hole {hole.hole} of {holes.length} · Par {hole.par}
      </p>
      <h2 className="font-display">
        {pub?.name.split(",")[0] || "Hole " + hole.hole}
      </h2>
      <DrinkChoices hole={hole} />
      <div className="hole-progress" aria-hidden="true">
        {holes.map((h) => (
          <span
            key={h.hole}
            data-played={player?.scores[h.hole - 1] != null}
            data-current={hole.hole === h.hole}
          />
        ))}
      </div>
      {directions && pub && (
        <a
          className="round-link hole-directions"
          href={directions}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>
            Walking directions
            <span className="sr-only"> to {pub.name} (opens in a new tab)</span>
          </span>
          <span aria-hidden="true">↗</span>
        </a>
      )}
    </div>
  );
}

function RoundDock({
  hasRoute,
  wildcardLabel,
  onCourse,
  onWildcard,
  onScore,
}: {
  hasRoute: boolean;
  /** Null when the player has no wildcard to draw or see. */
  wildcardLabel: string | null;
  onCourse: () => void;
  onWildcard: () => void;
  onScore?: () => void;
}) {
  return (
    <nav aria-label="Round actions" className="score-dock">
      <button onClick={onCourse}>
        <FoldMap />
        {hasRoute ? labels.route : labels.course}
      </button>
      {wildcardLabel && (
        <button onClick={onWildcard}>
          <Cards />
          {wildcardLabel}
        </button>
      )}
      {onScore && (
        <button className="btn-gradient" onClick={onScore}>
          {labels.score}
        </button>
      )}
    </nav>
  );
}

export function RoundNavigation({
  game,
  player,
  pubs,
  onScore,
  onCourseOpened,
  penalties,
  events,
  wildcards,
  onChange,
  children,
}: Props) {
  const [sheet, show] = useState<
    "invite" | "menu" | "course" | "wildcard" | null
  >(null);
  const [savedDraw, setSavedDraw] = useState<Randomise>();
  const wildcard = player?.randomise ?? savedDraw;
  const close = () => show(null);
  const active = game.status !== "COMPLETED";
  const referencePlayer = player ?? game.players.at(0);
  const current = referencePlayer?.currentHole ?? 1;
  const hole = game.holes.find((h) => h.hole === current);
  const actions = capabilities(game, player?.id);
  const canOpenWildcard =
    active && player && (wildcard || actions.canDrawWildcard);
  const wildcardLabel = wildcard ? labels.result : labels.wildcard;
  return (
    <>
      <RoundBar
        canInvite={actions.canInvitePlayers}
        onInvite={() => show("invite")}
        onMenu={() => show("menu")}
      />
      {active && hole && (
        <HoleBanner
          hole={hole}
          holes={game.holes}
          pub={pubs.find((p) => p.hole === current)}
          player={player}
          isPlayed={referencePlayer?.scores[current - 1] != null}
        />
      )}
      <div className="flex items-center justify-between">
        <h1 className="round-title">Leaderboard</h1>
        <span className="text-sm text-[var(--color-text-secondary)]">
          {game.players.length}{" "}
          {game.players.length === 1 ? "player" : "players"}
        </span>
      </div>
      {children}
      <RoundDock
        hasRoute={pubs.length > 0}
        wildcardLabel={canOpenWildcard ? wildcardLabel : null}
        onCourse={() => {
          show("course");
          onCourseOpened();
        }}
        onWildcard={() => show("wildcard")}
        onScore={onScore}
      />
      <AnimatePresence mode="wait">
        {sheet === "invite" && actions.canInvitePlayers && (
          <ShareModal key="invite" gameCode={game.gameCode} onClose={close} />
        )}
        {sheet === "menu" && (
          <RoundMenu
            initialEvents={events}
            key="menu"
            game={game}
            pubs={pubs}
            actions={actions}
            penalties={penalties}
            onChange={onChange}
            onClose={close}
          />
        )}
        {sheet === "course" && (
          <CourseSheet
            key="course"
            game={game}
            pubs={pubs}
            player={player}
            onClose={close}
          />
        )}
        {sheet === "wildcard" && active && player && (
          <WildcardSheet
            options={wildcards}
            key="wildcard"
            gameCode={game.gameCode}
            player={player}
            previous={wildcard}
            onDraw={setSavedDraw}
            onClose={close}
          />
        )}
      </AnimatePresence>
    </>
  );
}

function walkingDirections({ latitude, longitude }: PubLocation) {
  if (
    !Number.isFinite(latitude) ||
    Math.abs(latitude) > 90 ||
    !Number.isFinite(longitude) ||
    Math.abs(longitude) > 180
  )
    return null;
  const params = new URLSearchParams({
    api: "1",
    destination: `${latitude},${longitude}`,
    travelmode: "walking",
  });
  return `https://www.google.com/maps/dir/?${params}`;
}

function FoldMap() {
  return (
    <svg viewBox="0 0 36 30" width="31" height="26" aria-hidden="true">
      <path fill="#8ebca2" d="M1 7l11-4v22L1 29z" />
      <path fill="#57886f" d="M12 3l12 4v22l-12-4z" />
      <path fill="#afd0ad" d="M24 7l11-4v22l-11 4z" />
      <path
        d="M5 22q3-8 10-4t12-3"
        fill="none"
        stroke="#14291f"
        strokeWidth="1.9"
        strokeDasharray="3 2"
      />
      <path
        fill="#ffcf71"
        stroke="#13231a"
        strokeWidth="1.4"
        d="M26 17s-7-6-7-10a7 7 0 1 1 14 0c0 4-7 10-7 10Z"
      />
      <circle cx="26" cy="7" r="2.4" fill="#17291b" />
    </svg>
  );
}
function Cards() {
  return (
    <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
      <rect
        x="5"
        y="5"
        width="17"
        height="22"
        rx="3"
        transform="rotate(-16 14 16)"
        fill="#629572"
        stroke="#afdab3"
      />
      <g transform="rotate(12 20 16)">
        <rect
          x="11"
          y="4"
          width="17"
          height="24"
          rx="3"
          fill="#fae9bb"
          stroke="#1a2b21"
        />
        <path
          fill="#22543b"
          d="M19.5 8Q20 15 26 16Q20 17 19.5 24Q19 17 13 16Q19 15 19.5 8"
        />
      </g>
    </svg>
  );
}
