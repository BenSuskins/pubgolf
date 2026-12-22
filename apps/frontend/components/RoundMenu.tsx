import { useEffect, useRef, useState } from "react";
import { getAvailableEvents, type PenaltyOption } from "@/lib/api";
import { drinkTrackRule } from "@/lib/constants";
import { roundLabels as labels } from "@/lib/roundLanguage";
import type {
  GameEvent,
  GameState,
  PlayerCapabilities,
  PubLocation,
} from "@/lib/types";
import dynamic from "next/dynamic";
import { DrinkChoices } from "./DrinkChoices";
import { BottomSheet } from "./ui/BottomSheet";

// Start loading when a host opens Rules. Guests never mount the host tools.
const HostControls = dynamic(
  () => import("./HostControls").then((module) => module.HostControls),
  {
    loading: () => <p role="status">Loading host tools…</p>,
  },
);

type Props = {
  game: GameState;
  initialEvents?: GameEvent[];
  pubs: PubLocation[];
  actions: PlayerCapabilities;
  penalties: PenaltyOption[];
  onChange: (game: GameState) => void;
  onClose: () => void;
};

const sections = ["Rules", "Events", "Course"] as const;
type Section = (typeof sections)[number];

function QuickRules({ game, penalties }: Pick<Props, "game" | "penalties">) {
  const tracks = Object.keys(game.holes[0]?.drinks ?? {});
  return (
    <div className="quick-rules">
      <section className="rules-score">
        <h3 className="eyebrow">Scoring</h3>
        <p className="font-display">One sip, one stroke</p>
        <p>Two sips on a par 3 puts you one under. Lowest total wins.</p>
      </section>
      <section className="rules-notes">
        <div>
          <h3>Drink tracks</h3>
          <p>
            {tracks.length === 1
              ? "Everyone plays the same drink track."
              : drinkTrackRule(tracks)}
          </p>
        </div>
        <div>
          <h3>Wildcard</h3>
          <p>
            {game.wildcardsDisabled
              ? "Off for this round."
              : "Draw once per round. Your card applies to your first unplayed hole."}
          </p>
        </div>
        <div>
          <h3>Penalties</h3>
          {game.penaltiesDisabled ? (
            <p>Off for this round.</p>
          ) : (
            <>
              <p>A penalty replaces your sip count for that hole.</p>
              {!!penalties.length && (
                <ul className="rules-penalties">
                  {penalties.map((item) => (
                    <li key={item.type}>
                      {item.name}
                      <b>{item.points} strokes</b>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </section>
      <section>
        <h3 className="eyebrow">Drinks and pars</h3>
        <ol className="rules-holes">
          {game.holes.map((hole) => (
            <li key={hole.hole}>
              <span className="font-display">
                <span className="sr-only">Hole </span>
                {hole.hole}
              </span>
              <DrinkChoices hole={hole} />
              <span>Par {hole.par}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function useHostEvents(
  gameCode: string,
  canManage: boolean,
  initialEvents?: GameEvent[],
) {
  const [events, setEvents] = useState(initialEvents);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!canManage || initialEvents) return;
    let cancelled = false;
    getAvailableEvents(gameCode)
      .then((data) => {
        if (!cancelled) setEvents(data.events);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [canManage, gameCode, initialEvents]);

  return { events, failed };
}

export function RoundMenu({
  game,
  pubs,
  actions,
  initialEvents,
  penalties,
  onChange,
  onClose,
}: Props) {
  const [section, setSection] = useState<Section>("Rules");
  const [courseOpened, setCourseOpened] = useState(false);
  const content = useRef<HTMLDivElement>(null);
  const canManage = actions.canEditCourse;
  const { events, failed } = useHostEvents(
    game.gameCode,
    canManage,
    initialEvents,
  );
  const current = canManage ? section : "Rules";

  function select(next: Section) {
    if (current === next) return;
    if (next === "Course") setCourseOpened(true);
    if (content.current) content.current.scrollTop = 0;
    setSection(next);
  }

  return (
    <BottomSheet
      title={canManage ? labels.menu : "Round rules"}
      onClose={onClose}
      headerAction={
        <button className="menu-close" aria-label="Close" onClick={onClose}>
          ×
        </button>
      }
    >
      <div className="round-menu">
        <p className="menu-code">
          {labels.gameCode} · {game.gameCode.toUpperCase()}
        </p>
        {canManage && (
          <div role="group" aria-label="Round sections" className="menu-tabs">
            {sections.map((name) => (
              <button
                key={name}
                aria-pressed={current === name}
                onClick={() => select(name)}
              >
                {name}
              </button>
            ))}
          </div>
        )}
        <div
          className="menu-section"
          ref={content}
          tabIndex={0}
          role="region"
          aria-label={current}
        >
          {current === "Rules" && (
            <QuickRules game={game} penalties={penalties} />
          )}
          {canManage && (
            <div className="host-section" hidden={current === "Rules"}>
              {current === "Events" && failed && (
                <p>Couldn’t load events. Reopen the menu to retry.</p>
              )}
              <HostControls
                actions={actions}
                embeddedTab={current === "Events" ? "events" : "course"}
                courseOpened={courseOpened}
                gameCode={game.gameCode}
                activeEvent={game.activeEvent}
                events={events ?? []}
                loadingEvents={!events && !failed}
                course={game.holes}
                pubs={pubs}
                onChange={onChange}
                onComplete={(state) => {
                  onClose();
                  onChange(state);
                }}
              />
            </div>
          )}
        </div>
      </div>
    </BottomSheet>
  );
}
