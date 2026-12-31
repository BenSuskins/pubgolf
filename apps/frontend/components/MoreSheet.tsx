import { useEffect, useState } from "react";
import { getAvailableEvents, type PenaltyOption } from "@/lib/api";
import { useHostActions } from "@/hooks/useHostActions";
import { eventCopy } from "@/lib/catalogCopy";
import { PROBLEM_HREF } from "@/lib/constants";
import type {
  GameEvent,
  GameState,
  PlayerCapabilities,
  PubLocation,
} from "@/lib/types";
import { shortPubName } from "@/lib/walking";
import { HouseRules } from "./HouseRules";
import { WriteEvent } from "./WriteEvent";
import {
  AnnounceIcon,
  DrinkIcon,
  FlagIcon,
  InviteIcon,
  MapIcon,
  ProblemIcon,
  RulesIcon,
} from "./icons";
import { BottomSheet } from "./ui/BottomSheet";
import { ErrorMessage } from "./ui/ErrorMessage";
import { MenuItem, MenuList } from "./ui/MenuList";

type Props = {
  game: GameState;
  initialEvents?: GameEvent[];
  pubs: PubLocation[];
  actions: PlayerCapabilities;
  penalties: PenaltyOption[];
  onChange: (game: GameState) => void;
  onInvite: () => void;
  onCourse: () => void;
  onClose: () => void;
};

type View = "more" | "rules" | "events" | "confirm" | "write" | "finish";
type Host = ReturnType<typeof useHostActions>;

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

function routeSummary(pubs: PubLocation[]) {
  if (!pubs.length) return "Optional. Puts all nine stops on a map.";
  const first = shortPubName(pubs[0].name);
  const last = shortPubName(pubs[pubs.length - 1].name);
  return `${pubs.length} pubs, ${first} to ${last}`;
}

function Overview({
  pubs,
  actions,
  onInvite,
  onOpen,
}: Pick<Props, "pubs" | "actions" | "onInvite"> & {
  onOpen: (view: View) => void;
}) {
  const isHost = actions.canEditCourse;
  return (
    <>
      <MenuList>
        <MenuItem
          icon={<RulesIcon />}
          title="House rules"
          detail="Scoring, penalties and wildcards"
          onClick={() => onOpen("rules")}
        />
        {!isHost && actions.canInvitePlayers && (
          <MenuItem
            icon={<InviteIcon />}
            title="Invite your mates"
            detail="Share the code or the link"
            onClick={onInvite}
          />
        )}
        <MenuItem
          icon={<ProblemIcon />}
          title="Report a problem"
          detail="Tell us if something looks off"
          href={PROBLEM_HREF}
        />
      </MenuList>
      {isHost && (
        <section className="stack-tight">
          <h3 className="eyebrow">Host tools</h3>
          <MenuList label="Host tools">
            <MenuItem
              icon={<AnnounceIcon />}
              title="Announce an event"
              detail="Set everyone a quick challenge"
              onClick={() => onOpen("events")}
            />
            <MenuItem
              icon={<MapIcon />}
              title={pubs.length ? "Edit the pub route" : "Add your pubs"}
              detail={routeSummary(pubs)}
              href="/game/route"
            />
            <MenuItem
              icon={<DrinkIcon />}
              title="Edit drinks and pars"
              detail="Change what’s played at each hole"
              href="/game/drinks"
            />
          </MenuList>
        </section>
      )}
      {actions.canEndRound && (
        <MenuList>
          <MenuItem
            danger
            icon={<FlagIcon />}
            title="Finish the round"
            detail="Locks the scores and crowns a winner"
            onClick={() => onOpen("finish")}
          />
        </MenuList>
      )}
    </>
  );
}

function Events({
  game,
  canTrigger,
  events,
  failed,
  host,
  onPick,
  onWrite,
}: {
  game: GameState;
  canTrigger: boolean;
  events?: GameEvent[];
  failed: boolean;
  host: Host;
  onPick: (event: GameEvent) => void;
  onWrite: () => void;
}) {
  const live = game.activeEvent;
  // The backend rejects a second event rather than replacing the live one.
  const blocked = !canTrigger || live !== null;
  return (
    <>
      {live && (
        <div className="stack-tight">
          <p>{eventCopy(live).title} is on. End it to start another.</p>
          <button
            type="button"
            className="btn-quiet"
            disabled={host.endingEvent}
            onClick={() => void host.endActiveEvent()}
          >
            {host.endingEvent ? "Ending…" : "End it"}
          </button>
        </div>
      )}
      {failed && (
        <p>We couldn’t load the events. Close this and open it again.</p>
      )}
      {!events && !failed && <p role="status">Loading events…</p>}
      {!!events?.length && (
        <MenuList label="Events">
          {events.map(eventCopy).map((event) => (
            <MenuItem
              key={event.id}
              title={event.title}
              detail={event.description}
              badge={live?.id === event.id ? "On now" : undefined}
              disabled={blocked}
              onClick={() => onPick(event)}
            />
          ))}
        </MenuList>
      )}
      <button
        type="button"
        className="btn-quiet"
        disabled={blocked}
        onClick={onWrite}
      >
        Write your own
      </button>
    </>
  );
}

function Confirm({
  children,
  action,
  busyLabel,
  cancel,
  busy,
  onConfirm,
  onCancel,
}: {
  children: React.ReactNode;
  action: string;
  busyLabel: string;
  cancel: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <>
      {children}
      <button
        type="button"
        className="btn-main btn-gradient"
        disabled={busy}
        onClick={onConfirm}
      >
        {busy ? busyLabel : action}
      </button>
      <button
        type="button"
        className="btn-quiet"
        disabled={busy}
        onClick={onCancel}
      >
        {cancel}
      </button>
    </>
  );
}

function unfinishedNote({ players, holes }: GameState): string | null {
  const waiting = players.filter((player) => player.holesPlayed < holes.length);
  if (!waiting.length) return null;
  if (waiting.length === players.length)
    return "Nobody has logged all nine holes yet.";
  if (waiting.length === 1)
    return `${waiting[0].name} hasn’t logged all nine holes yet.`;
  return `${waiting.length} players haven’t logged all nine holes yet.`;
}

function ConfirmEvent({
  event,
  host,
  onDone,
  onCancel,
}: {
  event: GameEvent;
  host: Host;
  onDone: () => void;
  onCancel: () => void;
}) {
  return (
    <Confirm
      action="Announce it"
      busyLabel="Announcing…"
      cancel="Not now"
      busy={host.activatingEventId !== null}
      onConfirm={() => void host.activate(event, onDone)}
      onCancel={onCancel}
    >
      <p>This pops up on everyone’s phone:</p>
      <p className="notice">{event.description}</p>
    </Confirm>
  );
}

function FinishRound({
  game,
  host,
  onCancel,
}: {
  game: GameState;
  host: Host;
  onCancel: () => void;
}) {
  const note = unfinishedNote(game);
  return (
    <Confirm
      action="Finish the round"
      busyLabel="Finishing…"
      cancel="Keep playing"
      busy={host.completing}
      onConfirm={() => void host.complete()}
      onCancel={onCancel}
    >
      <p>
        This locks every score and crowns the winner. Nobody else can join, and
        you can’t undo it.
      </p>
      {note && <p className="notice">{note}</p>}
    </Confirm>
  );
}

function headings(view: View, gameCode: string, picked: GameEvent | null) {
  const titles: Record<View, [title: string, description?: string]> = {
    more: ["More", "Game code " + gameCode.toUpperCase()],
    rules: ["House rules"],
    events: ["Announce an event", "Everyone sees it straight away."],
    confirm: [`Announce ${picked?.title ?? "it"}?`],
    write: ["Write your own", "This one’s just for this round."],
    finish: ["Finish the round?"],
  };
  const [title, description] = titles[view];
  return { title, description };
}

/** One sheet for the rules and the host tools. Going deeper swaps its content. */
export function MoreSheet({
  game,
  pubs,
  actions,
  initialEvents,
  penalties,
  onChange,
  onInvite,
  onCourse,
  onClose,
}: Props) {
  const [view, setView] = useState<View>("more");
  const [picked, setPicked] = useState<GameEvent | null>(null);
  const [writing, setWriting] = useState(false);
  const { gameCode } = game;
  const { events, failed } = useHostEvents(
    gameCode,
    actions.canEditCourse,
    initialEvents,
  );
  const finished = (state: GameState) => {
    onClose();
    onChange(state);
  };
  const host = useHostActions({
    actions,
    gameCode,
    onChange,
    onComplete: finished,
  });
  const starting = host.activatingEventId !== null;
  const parent = view === "confirm" || view === "write" ? "events" : "more";

  const open = (next: View) => {
    host.clearError();
    setView(next);
  };

  return (
    <BottomSheet
      {...headings(view, gameCode, picked)}
      onClose={onClose}
      onBack={view === "more" ? undefined : () => open(parent)}
      locked={starting || host.completing || writing}
    >
      <div className="stack">
        {host.error && <ErrorMessage message={host.error} />}
        {view === "more" && (
          <Overview
            pubs={pubs}
            actions={actions}
            onInvite={onInvite}
            onOpen={open}
          />
        )}
        {view === "rules" && (
          <>
            <HouseRules game={game} penalties={penalties} />
            <button type="button" className="btn-quiet" onClick={onCourse}>
              See the drinks for each hole
            </button>
          </>
        )}
        {view === "events" && (
          <Events
            game={game}
            canTrigger={actions.canTriggerEvent}
            events={events}
            failed={failed}
            host={host}
            onPick={(event) => {
              setPicked(event);
              open("confirm");
            }}
            onWrite={() => open("write")}
          />
        )}
        {view === "confirm" && picked && (
          <ConfirmEvent
            event={picked}
            host={host}
            onDone={onClose}
            onCancel={() => open("events")}
          />
        )}
        {view === "write" && (
          <WriteEvent
            onAnnounce={host.activateCustom}
            onBusy={setWriting}
            onDone={onClose}
          />
        )}
        {view === "finish" && (
          <FinishRound game={game} host={host} onCancel={() => open("more")} />
        )}
      </div>
    </BottomSheet>
  );
}
