import Link from 'next/link';
import { useRef, useState, type ReactNode } from 'react';
import { AnimatePresence } from 'motion/react';
import type { PenaltyOption } from '@/lib/api';
import { RoundMenu } from './RoundMenu';
import { compactDrinkChoices, roundLabels as labels } from '@/lib/roundLanguage';
import type { GameState, Player, PubLocation, RouteHole, Randomise } from '@/lib/types';
import { GolfBallLogo } from './GolfBallLogo';
import { BottomSheet } from './ui/BottomSheet';
import { ShareModal } from './ShareModal';
import { WildcardSheet } from './WildcardSheet';

type Props = {
  game: GameState;
  player?: Player;
  pubs: PubLocation[];
  penalties: PenaltyOption[];
  onChange: (game: GameState) => void;
  onScore?: () => void;
  children: ReactNode;
};

function Choices({ hole }: { hole: RouteHole }) {
  return <dl className="drink-choices">
    {compactDrinkChoices(hole).map(({ track, drink, badges }) => (
      <div key={track}>
        <dt>{badges.length ? badges.map(letter => (
          <span className="track-badge" key={letter}>
            <span className="sr-only">Track </span>{letter}
          </span>
        )) : track}</dt>
        <dd>{drink}</dd>
      </div>
    ))}
  </dl>;
}

function CourseSheet({ game, pubs, player, onClose }: Pick<Props, 'game' | 'pubs' | 'player'> & { onClose: () => void }) {
  const start = useRef<HTMLDivElement>(null);
  const mapped = pubs.length > 0;
  const active = game.status === 'ACTIVE';
  const host = active && player?.id === game.hostPlayerId;
  const stops = game.holes.map(hole => ({
    hole,
    pub: pubs.find(p => p.hole === hole.hole)?.name,
    score: player?.scores[hole.hole - 1],
  }));
  const current = active && stops.find(stop => stop.hole.hole === player?.currentHole && stop.score == null);
  const remaining = stops.filter(stop => stop !== current && stop.score == null);
  const played = stops.filter(stop => stop.score != null);

  function group(title: string, entries: typeof stops) {
    if (!entries.length) return null;
    return (
      <section className="course-group">
        <h3 className="eyebrow">{title}</h3>
        <ol aria-label={title}>
          {entries.map(({ hole, pub, score }) => (
            <li key={hole.hole} value={hole.hole}>
              <span className="stop-number"><span className="sr-only">Hole </span>{hole.hole}</span>
              <div className="min-w-0">
                {pub && <strong>{pub}</strong>}
                <Choices hole={hole} />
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
    <BottomSheet title={mapped ? labels.route : labels.course} onClose={onClose} initialFocusRef={start}
      footer={<div className="course-footer">
        {mapped && <Link className="round-link" href="/game/map"><FoldMap />Open map</Link>}
        {host && <Link className="round-link" href="/game/route">
          {mapped ? 'Edit pub route' : 'Add pub route'}
        </Link>}
        <button className="round-close" onClick={onClose}>Close</button>
      </div>}>
      <div ref={start} tabIndex={-1} className="course-overview">
        {current && <ol aria-label="Current hole">
          <li value={current.hole.hole} aria-current="step" className="current-stop">
            <div className="eyebrow">Playing now · Par {current.hole.par}</div>
            <h3 className="font-display">
              Hole {current.hole.hole}{current.pub && ' · ' + current.pub}
            </h3>
            <Choices hole={current.hole} />
          </li>
        </ol>}
        {group(active ? 'Up next' : 'Unplayed', remaining)}
        {group('Played', played)}
      </div>
    </BottomSheet>
  );
}

export function RoundNavigation({ game, player, pubs, onScore, penalties, onChange, children }: Props) {
  const [sheet, show] = useState<'invite' | 'menu' | 'course' | 'wildcard' | null>(null);
  const [savedSpin, setSavedSpin] = useState<Randomise>();
  const wildcard = player?.randomise ?? savedSpin;
  const close = () => show(null);
  const active = game.status !== 'COMPLETED';
  const current = player?.currentHole ?? game.players[0]?.currentHole ?? 1;
  const hole = game.holes.find(h => h.hole === current);
  const pub = pubs.find(p => p.hole === current);
  const courseLabel = pubs.length ? labels.route : labels.course;
  const host = player && player.id === game.hostPlayerId;
  return <>
    <header className="round-bar">
      <div className="font-display flex items-center gap-1.5"><GolfBallLogo size={23} />PUB GOLF</div>
      {active && <button onClick={() => show('invite')}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="9" cy="7" r="4"/><path d="M2 21v-2a7 7 0 0 1 14 0v2M19 6v8m-4-4h8"/>
        </svg>{labels.invite}
      </button>}
      <button onClick={() => show('menu')}><span aria-hidden="true">☰</span>{labels.menu}</button>
    </header>
    {active && hole && <div className="hole-banner">
      <p className="eyebrow text-[var(--color-accent)]">Hole {current} of {game.holes.length} · Par {hole.par}</p>
      <h2 className="font-display">{pub?.name.split(',')[0] || 'Hole ' + current}</h2>
      <Choices hole={hole} />
      <div className="hole-progress" aria-hidden="true">
        {game.holes.map(h => <span key={h.hole} data-played={player?.scores[h.hole - 1] != null} data-current={current === h.hole} />)}
      </div>
    </div>}
    <div className="flex items-center justify-between">
      <h1 className="round-title">Leaderboard</h1>
      <span className="text-sm text-[var(--color-text-secondary)]">{game.players.length} {game.players.length === 1 ? 'player' : 'players'}</span>
    </div>
    {children}
    <nav aria-label="Round actions" className="score-dock">
      <button onClick={() => show('course')}><FoldMap />{courseLabel}</button>
      {active && player && <button onClick={() => show('wildcard')}><Spinner />{wildcard ? labels.result : labels.wildcard}</button>}
      {onScore && <button className="btn-gradient" onClick={onScore}>{labels.score}</button>}
    </nav>
    <AnimatePresence mode="wait">
      {sheet === 'invite' && active && <ShareModal key="invite" gameCode={game.gameCode} onClose={close} />}
      {sheet === 'menu' && <RoundMenu key="menu" game={game} pubs={pubs} host={!!host}
        penalties={penalties} onChange={onChange} onClose={close} />}
      {sheet === 'course' && <CourseSheet key="course" game={game} pubs={pubs} player={player} onClose={close} />}
      {sheet === 'wildcard' && active && player && <WildcardSheet key="wildcard" gameCode={game.gameCode} player={player} previous={wildcard} onSpin={setSavedSpin} onClose={close} />}
    </AnimatePresence>
  </>;
}
function FoldMap(){return <svg viewBox="0 0 36 30" width="31" height="26" aria-hidden="true">
<path fill="#8ebca2" d="M1 7l11-4v22L1 29z"/><path fill="#57886f" d="M12 3l12 4v22l-12-4z"/><path fill="#afd0ad" d="M24 7l11-4v22l-11 4z"/>
<path d="M5 22q3-8 10-4t12-3" fill="none" stroke="#14291f" strokeWidth="1.9" strokeDasharray="3 2"/><path fill="#ffcf71" stroke="#13231a" strokeWidth="1.4" d="M26 17s-7-6-7-10a7 7 0 1 1 14 0c0 4-7 10-7 10Z"/><circle cx="26" cy="7" r="2.4" fill="#17291b"/></svg>}
function Spinner(){return <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="17" r="13" fill="#345f47" stroke="#ffd07c" strokeWidth="2"/>{[0,90,180,270].map(a=><path key={a} transform={'rotate('+a+' 16 17)'} fill="#deb161" d="M16 17V5a12 12 0 0 1 8.5 3.5Z"/>)}<circle fill="#13231a" stroke="#ffda91" strokeWidth="1.6" cx="16" cy="17" r="3.6"/><path d="M11 1h10l-5 9z" stroke="#152719" fill="#fff1c9"/></svg>}
