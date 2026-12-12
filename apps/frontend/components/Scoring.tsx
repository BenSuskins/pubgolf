'use client';

import { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import type { Player, RouteHole, PenaltyType, PubLocation } from '@/lib/types';
import type { PenaltyOption } from '@/lib/api';
import { BottomSheet } from './ui/BottomSheet';
import { Counter } from './ui/Counter';

type Props = {
  player: Player;
  holes: RouteHole[];
  pubs: PubLocation[];
  penalties: PenaltyOption[];
  onSave: (hole: number, score: number, penalty: PenaltyType | null) => Promise<void>;
};

function drinks(hole: RouteHole) {
  return [...new Set(Object.values(hole.drinks).filter(Boolean))].join(' / ');
}

export function ScoreDock({ hole, onOpen }: { hole: RouteHole; onOpen: () => void }) {
  return <div className="score-dock">
    <div className="min-w-0">
      <div className="eyebrow text-[var(--color-accent)]">Hole {hole.hole} · Par {hole.par}</div>
      <div className="text-sm font-bold truncate mt-1">{drinks(hole) || 'Your score'}</div>
    </div>
    <button type="button" className="btn-gradient rounded-2xl px-5 py-4 shrink-0" onClick={onOpen}>Log your sips</button>
  </div>;
}

export function Scoring({ selected, onClose, ...props }: Props & { selected: number | null; onClose: () => void }) {
  return <AnimatePresence>
    {selected !== null && <ScoreSheet key={selected} {...props} hole={selected} onClose={onClose} />}
  </AnimatePresence>;
}

function ScoreSheet({ hole, holes, pubs, player, penalties, onSave, onClose }: Props & { hole: number; onClose: () => void }) {
  const course = holes[hole - 1];
  const previous = player.scores[hole - 1];
  const savedPenalty = player.penalties.find(p => p.hole === hole);
  const [score, setScore] = useState(savedPenalty ? 0 : previous ?? 0);
  const [penalty, setPenalty] = useState<PenaltyType | null>(savedPenalty?.type ?? null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const pub = pubs.find(p => p.hole === hole)?.name.split(',')[0];
  const selected = penalties.find(p => p.type === penalty) ?? (penalty ? savedPenalty : null);
  const diff = score - course.par;
  async function save() {
    if (saving) return;
    setSaving(true);
    try {
      await onSave(hole, selected?.points ?? score, penalty);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Couldn’t save. Try again.');
      setSaving(false);
    }
  }

  return <BottomSheet title={['Hole ' + hole, pub].filter(Boolean).join(' · ')}
    description={[drinks(course), 'Par ' + course.par].filter(Boolean).join(' · ')}
    locked={saving} onClose={onClose}>
    <div className="score-entry">
      <div className="eyebrow text-[var(--color-text-secondary)] mb-3">{penalty ? 'Penalty score' : 'Sips taken'}</div>
      <Counter value={selected?.points ?? score} onChange={setScore} min={-10} max={10}
        disabled={saving || !!penalty} ariaLabel="Sips counter" centerControls />
      <p className="mt-3 text-sm text-[var(--color-accent)]" aria-live="polite">
        {penalty ? 'Replaces your sip count' : diff === 0 ? 'On par' : Math.abs(diff) + (diff < 0 ? ' under par' : ' over par')}
      </p>
    </div>
    <div className="score-presets">
      <button disabled={saving} aria-pressed={!penalty && score === course.par} onClick={() => {setPenalty(null); setScore(course.par);}}>Par <b>{course.par}</b></button>
      {penalties.map(p => <button key={p.type} disabled={saving} aria-label={p.name + ', ' + p.points + ' strokes'}
        aria-pressed={penalty === p.type} onClick={() => setPenalty(p.type === penalty ? null : p.type as PenaltyType)}>
        {p.type === 'SKIP' ? 'Skip' : 'Chunder'} <b>{p.points}</b>
      </button>)}
    </div>
    {error && <p role="alert" className="mt-4 text-sm text-[var(--color-error)]">{error}</p>}
    <div className="flex gap-4 mt-5">
      <button className="px-3 text-sm text-[var(--color-text-secondary)]" disabled={saving} onClick={onClose}>Cancel</button>
      <button className="btn-gradient flex-1 rounded-2xl py-4 text-lg" disabled={saving} onClick={save}>
        {saving ? 'Saving…' : previous == null ? 'Log it' : 'Update score'}
      </button>
    </div>
  </BottomSheet>;
}
