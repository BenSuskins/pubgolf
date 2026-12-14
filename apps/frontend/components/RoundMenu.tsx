import { useEffect, useState } from 'react';
import { getAvailableEvents, type PenaltyOption } from '@/lib/api';
import { roundLabels as labels } from '@/lib/roundLanguage';
import type { GameEvent, GameState, PubLocation } from '@/lib/types';
import { HostControls } from './HostControls';
import { RulesList, PenaltiesList } from './RulesDetails';
import { RoutesTable } from './RoutesTable';
import { BottomSheet } from './ui/BottomSheet';
import { SegmentedControl } from './ui/SegmentedControl';

type Props = {
  game: GameState;
  pubs: PubLocation[];
  host: boolean;
  penalties: PenaltyOption[];
  onChange: (game: GameState) => void;
  onClose: () => void;
};

export function RoundMenu({ game, pubs, host, penalties, onChange, onClose }: Props) {
  const [section, setSection] = useState<'rules' | 'host'>('rules');
  const [events, setEvents] = useState<GameEvent[]>();
  const [failed, setFailed] = useState(false);
  const canManage = host && game.status === 'ACTIVE';

  useEffect(() => {
    if (!canManage) return;
    let cancelled = false;
    getAvailableEvents(game.gameCode).then(data => {
      if (!cancelled) setEvents(data.events);
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [canManage, game.gameCode]);

  return (
    <BottomSheet title={canManage ? labels.menu : 'Round rules'} onClose={onClose}
      footer={<button className="round-close" onClick={onClose}>Close</button>}>
      <div className="round-menu">
        <div className="text-sm text-[var(--color-text-outline)]">
          {labels.gameCode} · {game.gameCode.toUpperCase()}
        </div>
        {canManage && <SegmentedControl ariaLabel="Round menu" value={section} onChange={setSection}
          options={[{ value: 'rules', label: 'Round rules' }, { value: 'host', label: 'Host mode' }]} />}
        <div className="menu-section" hidden={canManage && section === 'host'}>
          <h3 className="eyebrow mb-3 text-[var(--color-accent)]">Scoring</h3>
          <RulesList holes={game.holes} wildcardsDisabled={game.wildcardsDisabled} />
          <h3 className="eyebrow mb-3 text-[var(--color-accent)]">Penalties</h3>
          {game.penaltiesDisabled ? <p>Penalties are off for this round.</p> : penalties.length ? <PenaltiesList penalties={penalties} /> : <p>A penalty replaces your sip count for the hole.</p>}
          <h3 className="eyebrow mt-6 mb-3 text-[var(--color-accent)]">Drinks and pars</h3>
          <RoutesTable holes={game.holes} />
        </div>
        {canManage && <div className="menu-section host-section" hidden={section !== 'host'}>
          {failed && <p>Couldn’t load preset events. Reopen the menu to retry.</p>}
          {!events && !failed ? <p>Loading events…</p> :
            <HostControls embedded gameCode={game.gameCode} activeEvent={game.activeEvent}
              events={events ?? []} course={game.holes} pubs={pubs} onChange={onChange}
              onComplete={state => { onClose(); onChange(state); }} />}
        </div>}
      </div>
    </BottomSheet>
  );
}
