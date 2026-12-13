import Link from 'next/link';
import { useRef, useState, type ReactNode } from 'react';
import { AnimatePresence } from 'motion/react';
import { GAME_RULES_HREF } from '@/lib/constants';
import { drinkChoices, roundLabels as labels } from '@/lib/roundLanguage';
import type { GameState, Player, PubLocation, RouteHole, Randomise } from '@/lib/types';
import { GolfBallLogo } from './GolfBallLogo';
import { BottomSheet } from './ui/BottomSheet';
import { ShareModal } from './ShareModal';
import { WildcardSheet } from './WildcardSheet';

type Props = {
  game: GameState;
  player?: Player;
  pubs: PubLocation[];
  onScore?: () => void;
  children: ReactNode;
};

function Choices({ hole }: { hole: RouteHole }) {
  return <dl className="drink-choices">
    {drinkChoices(hole).map(({ track, drink }) => (
      <div key={track}><dt>{track}</dt><dd>{drink}</dd></div>
    ))}
  </dl>;
}

function CourseSheet({ game, pubs, player, onClose }: Pick<Props, 'game' | 'pubs' | 'player'> & { onClose: () => void }) {
  const start = useRef<HTMLDivElement>(null);
  const mapped = pubs.length > 0;
  const active = game.status !== 'COMPLETED';
  const next = player && pubs.find(pub => pub.hole === player.currentHole + 1);
  return <BottomSheet title={mapped ? labels.route : labels.course} onClose={onClose} initialFocusRef={start}
    footer={<button className="round-close" onClick={onClose}>Close</button>}>
    <div ref={start} tabIndex={-1}>
      {active && next && <p className="mb-3 text-sm wrap-anywhere">Next up · <strong>{next.name}</strong></p>}
      <div className="flex flex-wrap gap-3">
        {mapped && <Link className="round-link" href="/game/map">Open map</Link>}
        {active && player && player.id === game.hostPlayerId && <Link className="round-link" href="/game/route">
          {mapped ? 'Edit pub route' : 'Add pub route'}
        </Link>}
      </div>
      <ol className="course-stops">
        {game.holes.map(hole => {
          const pub = pubs.find(p => p.hole === hole.hole);
          const played = player?.scores[hole.hole - 1] != null;
          const current = active && !played && player?.currentHole === hole.hole;
          return <li key={hole.hole} aria-current={current ? 'step' : undefined}>
            <span className="stop-number">{hole.hole}</span>
            <div className="min-w-0">
              <div className="text-sm text-[var(--color-text-secondary)]">
                Par {hole.par}{current ? ' · Now' : played ? ' · Played' : ''}
              </div>
              {pub && <strong>{pub.name}</strong>}
              <Choices hole={hole} />
            </div>
          </li>;
        })}
      </ol>
    </div>
  </BottomSheet>;
}

export function RoundNavigation({ game, player, pubs, onScore, children }: Props) {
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
    {active && <nav aria-label="Round actions" className="score-dock">
      <button onClick={() => show('course')}><FoldMap />{courseLabel}</button>
      {player && <button onClick={() => show('wildcard')}><Spinner />{wildcard ? labels.result : labels.wildcard}</button>}
      {onScore && <button className="btn-gradient" onClick={onScore}>{labels.score}</button>}
    </nav>}
    <AnimatePresence mode="wait">
      {sheet === 'invite' && active && <ShareModal key="invite" gameCode={game.gameCode} onClose={close} />}
      {sheet === 'menu' && <BottomSheet key="menu" title={labels.menu} onClose={close}
        footer={<button className="round-close" onClick={close}>Close</button>}>
        <div className="flex flex-wrap justify-between gap-2 mb-4 text-sm wrap-anywhere">
          <strong>{player?.name}{host && ' · Host'}</strong>
          <span>{labels.gameCode} · {game.gameCode.toUpperCase()}</span>
        </div>
        <div className="round-list">
          <Link href={GAME_RULES_HREF}>Round rules<small>Scoring, penalties and wildcards</small></Link>
          <button onClick={() => show('course')}>{courseLabel}<small>All holes, drink tracks and pars</small></button>
          {pubs.length > 0 && <Link href="/game/map">Open map<small>See the pub route and your location</small></Link>}
          {active && <button onClick={() => show('invite')}>{labels.invite}<small>Show the QR code or share the link</small></button>}
        </div>
        {host && active && <>
          <p className="eyebrow mt-5 mb-2 text-[var(--color-accent)]">Host controls</p>
          <div className="round-list">
            <Link href={'/game/' + game.gameCode.toLowerCase() + '/host'}>Host panel<small>Edit the course, manage gameplay events or end the round</small></Link>
            <Link href="/game/route">{pubs.length ? 'Edit pub route' : 'Add pub route'}<small>Choose a pub for each hole</small></Link>
          </div>
        </>}
      </BottomSheet>}
      {sheet === 'course' && <CourseSheet key="course" game={game} pubs={pubs} player={player} onClose={close} />}
      {sheet === 'wildcard' && active && player && <WildcardSheet key="wildcard" gameCode={game.gameCode} player={player} previous={wildcard} onSpin={setSavedSpin} onClose={close} />}
    </AnimatePresence>
  </>;
}
function FoldMap(){return <svg viewBox="0 0 36 30" width="31" height="26" aria-hidden="true">
<path fill="#8ebca2" d="M1 7l11-4v22L1 29z"/><path fill="#57886f" d="M12 3l12 4v22l-12-4z"/><path fill="#afd0ad" d="M24 7l11-4v22l-11 4z"/>
<path d="M5 22q3-8 10-4t12-3" fill="none" stroke="#14291f" strokeWidth="1.9" strokeDasharray="3 2"/><path fill="#ffcf71" stroke="#13231a" strokeWidth="1.4" d="M26 17s-7-6-7-10a7 7 0 1 1 14 0c0 4-7 10-7 10Z"/><circle cx="26" cy="7" r="2.4" fill="#17291b"/></svg>}
function Spinner(){return <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="17" r="13" fill="#345f47" stroke="#ffd07c" strokeWidth="2"/>{[0,90,180,270].map(a=><path key={a} transform={'rotate('+a+' 16 17)'} fill="#deb161" d="M16 17V5a12 12 0 0 1 8.5 3.5Z"/>)}<circle fill="#13231a" stroke="#ffda91" strokeWidth="1.6" cx="16" cy="17" r="3.6"/><path d="M11 1h10l-5 9z" stroke="#152719" fill="#fff1c9"/></svg>}
