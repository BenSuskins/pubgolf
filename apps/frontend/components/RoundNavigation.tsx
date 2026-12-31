import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence } from "motion/react";
import { capabilities } from "@/lib/capabilities";
import type { PenaltyOption, WheelOption } from "@/lib/api";
import { roundLabels as labels } from "@/lib/roundLanguage";
import type {
  GameEvent,
  GameState,
  Player,
  PubLocation,
  Randomise,
} from "@/lib/types";
import { CourseList } from "./CourseList";
import { GolfBallLogo } from "./GolfBallLogo";
import { HoleBanner } from "./HoleBanner";
import { MoreSheet } from "./MoreSheet";
import { RouteSheet } from "./RouteSheet";
import { ShareModal } from "./ShareModal";
import { WildcardSheet } from "./WildcardSheet";
import { CardsIcon, InviteIcon, MapIcon, MoreIcon } from "./icons";

export type RoundSheet = "invite" | "more" | "route" | "wildcard";

type Props = {
  game: GameState;
  events?: GameEvent[];
  wildcards?: WheelOption[];
  player?: Player;
  pubs: PubLocation[];
  penalties: PenaltyOption[];
  initialSheet?: RoundSheet;
  onChange: (game: GameState) => void;
  onScore?: () => void;
  onCourseOpened: () => void;
  /** Anything to say above the hole, such as a live event. */
  notices?: ReactNode;
  children: ReactNode;
};

export function RoundHeader({ onInvite }: { onInvite?: () => void }) {
  return (
    <header className="round-header">
      <div className="font-display">
        <GolfBallLogo size={24} />
        PUB GOLF
      </div>
      {onInvite && (
        <button type="button" onClick={onInvite}>
          <InviteIcon size={18} />
          Invite
        </button>
      )}
    </header>
  );
}

function FloatingBar({
  hasRoute,
  hasWildcard,
  onOpen,
  onScore,
}: {
  hasRoute: boolean;
  hasWildcard: boolean;
  onOpen: (sheet: RoundSheet) => void;
  onScore?: () => void;
}) {
  return (
    <nav aria-label="Round actions" className="floating-bar">
      <button type="button" onClick={() => onOpen("route")}>
        <MapIcon />
        {hasRoute ? labels.route : labels.course}
      </button>
      {hasWildcard && (
        <button type="button" onClick={() => onOpen("wildcard")}>
          <CardsIcon />
          {labels.wildcard}
        </button>
      )}
      <button type="button" onClick={() => onOpen("more")}>
        <MoreIcon />
        {labels.more}
      </button>
      {onScore && (
        <button type="button" className="btn-gradient" onClick={onScore}>
          {labels.score}
        </button>
      )}
    </nav>
  );
}

type SheetsProps = Pick<
  Props,
  "game" | "player" | "pubs" | "penalties" | "events" | "wildcards" | "onChange"
> & {
  sheet: RoundSheet | null;
  /** Starts a reopened sheet afresh, even while the last one is still leaving. */
  openings: number;
  hasWildcard: boolean;
  wildcard?: Randomise;
  onOpen: (sheet: RoundSheet) => void;
  onDraw: (draw: Randomise) => void;
  onClose: () => void;
};

function RoundSheets({
  sheet,
  openings,
  game,
  player,
  pubs,
  penalties,
  events,
  wildcards,
  hasWildcard,
  wildcard,
  onChange,
  onOpen,
  onDraw,
  onClose,
}: SheetsProps) {
  const actions = capabilities(game, player?.id);
  return (
    <AnimatePresence mode="wait" initial={false}>
      {sheet === "invite" && actions.canInvitePlayers && (
        <ShareModal
          key={openings}
          gameCode={game.gameCode}
          players={game.players}
          onClose={onClose}
        />
      )}
      {sheet === "more" && (
        <MoreSheet
          key={openings}
          initialEvents={events}
          game={game}
          pubs={pubs}
          actions={actions}
          penalties={penalties}
          onChange={onChange}
          onInvite={() => onOpen("invite")}
          onCourse={() => onOpen("route")}
          onClose={onClose}
        />
      )}
      {sheet === "route" && (
        <RouteSheet
          key={openings}
          game={game}
          pubs={pubs}
          player={player}
          canEdit={actions.canEditCourse}
          onClose={onClose}
        />
      )}
      {sheet === "wildcard" && player && hasWildcard && (
        <WildcardSheet
          key={openings}
          options={wildcards}
          gameCode={game.gameCode}
          player={player}
          previous={wildcard}
          onDraw={onDraw}
          onClose={onClose}
        />
      )}
    </AnimatePresence>
  );
}

/** Drops ?open= once its sheet has been shown, so a reload does not reopen it. */
function useCleanAddress() {
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("open"))
      window.history.replaceState(null, "", "/game");
  }, []);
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
  initialSheet,
  notices,
  onChange,
  children,
}: Props) {
  const [sheet, setSheet] = useState<RoundSheet | null>(initialSheet ?? null);
  const [openings, setOpenings] = useState(0);
  const [savedDraw, setSavedDraw] = useState<Randomise>();
  useCleanAddress();

  const wildcard = player?.randomise ?? savedDraw;
  const show = (next: RoundSheet) => {
    setSheet(next);
    setOpenings((count) => count + 1);
    if (next === "route") onCourseOpened();
  };
  const referencePlayer = player ?? game.players.at(0);
  const current = referencePlayer?.currentHole ?? 1;
  const hole = game.holes.find((h) => h.hole === current);
  const upNext = game.holes.filter(
    (h) => h.hole !== current && referencePlayer?.scores[h.hole - 1] == null,
  );
  const actions = capabilities(game, player?.id);
  const hasWildcard = !!player && (!!wildcard || actions.canDrawWildcard);

  return (
    <>
      <RoundHeader
        onInvite={actions.canInvitePlayers ? () => show("invite") : undefined}
      />
      {notices}
      <div className="round-layout">
        <div className="stack">
          {hole && (
            <HoleBanner
              hole={hole}
              holes={game.holes}
              pub={pubs.find((p) => p.hole === current)}
              player={player}
              isPlayed={referencePlayer?.scores[current - 1] != null}
            />
          )}
          {upNext.length > 0 && (
            <div className="round-next">
              <CourseList
                label="Coming up"
                holes={upNext.slice(0, 2)}
                pubs={pubs}
              />
            </div>
          )}
        </div>
        <div className="stack-tight">
          <div className="section-heading">
            <h1>Leaderboard</h1>
            <span>
              {game.players.length}{" "}
              {game.players.length === 1 ? "player" : "players"}
            </span>
          </div>
          {children}
        </div>
      </div>
      <FloatingBar
        hasRoute={pubs.length > 0}
        hasWildcard={hasWildcard}
        onOpen={show}
        onScore={onScore}
      />
      <RoundSheets
        sheet={sheet}
        openings={openings}
        game={game}
        player={player}
        pubs={pubs}
        penalties={penalties}
        events={events}
        wildcards={wildcards}
        hasWildcard={hasWildcard}
        wildcard={wildcard}
        onChange={onChange}
        onOpen={show}
        onDraw={setSavedDraw}
        onClose={() => setSheet(null)}
      />
    </>
  );
}
