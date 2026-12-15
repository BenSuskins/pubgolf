import { redirect } from 'next/navigation';
import { capabilities } from '@/lib/capabilities';
import { getServerPenaltyOptions } from '@/lib/api';
import { getServerGameSession } from '@/lib/serverGameSession';
import ScoreForm from './ScoreForm';

export default async function SubmitScorePage() {
  const [session, penalties] = await Promise.all([
    getServerGameSession(),
    getServerPenaltyOptions().catch(() => null),
  ]);
  if (!capabilities(session.game, session.playerId).canSubmitScore) redirect('/game');
  const player = session.game.players.find((candidate) => candidate.id === session.playerId)!;
  return <ScoreForm initialPenalties={session.game.penaltiesDisabled ? [] : penalties?.penalties ?? null} initialGame={session.game} initialPlayer={player} />;
}
