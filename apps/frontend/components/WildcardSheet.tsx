import { useCallback, useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { getRandomiseOptions, spinWheel, type WheelOption } from '@/lib/api';
import type { Player, Randomise } from '@/lib/types';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { SpinWheel } from './SpinWheel';
import { BottomSheet } from './ui/BottomSheet';

type Props = { gameCode: string; player: Player; previous?: Randomise; onSpin: (outcome: Randomise) => void; onClose: () => void };

export function WildcardSheet({ gameCode, player, previous, onSpin, onClose }: Props) {
  const reduced = useReducedMotion();
  const [options, setOptions] = useState<WheelOption[]>();
  const [spin, setSpin] = useState<Randomise>();
  const [busy, setBusy] = useState(false);
  const finish = useCallback(() => setBusy(false), []);
  const [error, setError] = useState('');
  const { getGameCode, getPlayerId } = useLocalStorage();
  const result = spin ?? previous;
  const unplayed = player.scores.findIndex(score => score == null) + 1;

  useEffect(() => {
    if (previous || !unplayed) return;
    let cancelled = false;
    getRandomiseOptions().then(data => {
      if (!cancelled) setOptions(data.options);
    }).catch(() => { if (!cancelled) setOptions([]); });
    return () => { cancelled = true; };
  }, [previous, unplayed]);

  async function start() {
    if (busy || result || !options?.length) return;
    if (getGameCode()?.toLowerCase() !== gameCode.toLowerCase() || getPlayerId() !== player.id) {
      setError('Round changed. Refresh before spinning.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const outcome = await spinWheel(gameCode, player.id);
      setSpin(outcome);
      onSpin(outcome);
      if (reduced || !options.some(item => item.option === outcome.result)) setBusy(false);
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : 'Couldn’t spin. Try again.');
    }
  }

  return <BottomSheet title="Wildcard wheel" locked={busy} onClose={onClose}
    footer={<button disabled={busy} className="round-close" onClick={onClose}>Close</button>}>
    {result && !busy ? (
      <div role="status" className="wildcard-result">
        <p className="eyebrow">Your wildcard · Hole {result.hole}</p>
        <p className="round-title mt-3">{result.result}</p>
      </div>
    ) : !unplayed && !busy ? <p>You’ve played every hole.</p> : (
      <div className="space-y-4">
        <p>One spin per round. Your wildcard applies to your first unplayed hole.</p>
        {!options ? <div className="pb-[72px]">
          <div className="mx-auto aspect-square max-w-72 grid place-items-center">Loading wheel…</div>
        </div> : options.length ? <>
          <div className="max-w-72 mx-auto">
            <SpinWheel options={options} winningOption={spin?.result ?? null}
              spinning={busy && !!spin} spinDuration={3} onSpinEnd={finish} />
          </div>
          <button className="btn-gradient w-full rounded-2xl py-4" onClick={start} disabled={busy}>
            {busy ? 'Spinning…' : 'Spin for hole ' + unplayed}
          </button>
        </> : <Link className="round-link" href="/randomise">Open wildcard wheel</Link>}
        {error && <p role="alert">{error}</p>}
      </div>
    )}
  </BottomSheet>;
}
