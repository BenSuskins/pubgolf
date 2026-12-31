import Link from "next/link";
import dynamic from "next/dynamic";
import { useRef } from "react";
import type { GameState, Player, PubLocation } from "@/lib/types";
import { roundLabels as labels } from "@/lib/roundLanguage";
import { BottomSheet } from "./ui/BottomSheet";
import { CourseList } from "./CourseList";
import { DrinkChoices } from "./DrinkChoices";

const MiniMapPreview = dynamic(() => import("./MiniMapPreview"), {
  ssr: false,
  loading: () => <div className="route-map" />,
});

type Props = {
  game: GameState;
  pubs: PubLocation[];
  player?: Player;
  canEdit: boolean;
  onClose: () => void;
};

/** The one place for the map, drinks and pars of every hole. */
export function RouteSheet({ game, pubs, player, canEdit, onClose }: Props) {
  const start = useRef<HTMLDivElement>(null);
  const mapped = pubs.length > 0;
  const score = (hole: number) => player?.scores[hole - 1];
  const current =
    game.status === "ACTIVE" && player && score(player.currentHole) == null
      ? game.holes.find((hole) => hole.hole === player.currentHole)
      : undefined;
  const remaining = game.holes.filter(
    (hole) => hole !== current && score(hole.hole) == null,
  );
  const played = game.holes.filter((hole) => score(hole.hole) != null);
  const currentPub = pubs.find((pub) => pub.hole === current?.hole)?.name;

  const group = (title: string, holes: typeof remaining) =>
    holes.length > 0 && (
      <section className="stack-tight">
        <h3 className="eyebrow">{title}</h3>
        <CourseList
          label={title}
          holes={holes}
          pubs={pubs}
          scores={player?.scores}
        />
      </section>
    );

  return (
    <BottomSheet
      title={mapped ? labels.pubRoute : labels.course}
      half
      onClose={onClose}
      initialFocusRef={start}
      footer={
        canEdit && (
          <div className="button-pair">
            <Link className="btn-quiet" href="/game/route">
              {mapped ? "Edit pubs" : "Add your pubs"}
            </Link>
            <Link className="btn-quiet" href="/game/drinks">
              Edit drinks
            </Link>
          </div>
        )
      }
    >
      <div ref={start} tabIndex={-1} className="stack">
        {mapped && (
          <Link className="route-map" href="/game/map">
            <span aria-hidden="true" inert>
              <MiniMapPreview pubs={pubs} />
            </span>
            <span className="route-map-label">Open map</span>
          </Link>
        )}
        {current && (
          <section className="current-stop" aria-label="Current hole">
            <p className="eyebrow">You’re here · Par {current.par}</p>
            <h3 className="font-display">
              Hole {current.hole}
              {currentPub && " · " + currentPub}
            </h3>
            <DrinkChoices hole={current} />
          </section>
        )}
        {group(current || player ? "Up next" : "The holes", remaining)}
        {group("Played", played)}
      </div>
    </BottomSheet>
  );
}
