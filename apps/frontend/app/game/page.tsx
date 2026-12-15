import { getServerPenaltyOptions } from '@/lib/api';
import { getSessionWithRoute } from '@/lib/serverGameSession';
import GameScreen from './GameScreen';

export default async function GamePage() {
  const [session, options] = await Promise.all([
    getSessionWithRoute(), getServerPenaltyOptions().catch(() => null),
  ]);
  return <GameScreen penalties={session.game.penaltiesDisabled ? [] : options?.penalties} key={session.game.gameId} initialPubs={session.route?.pubs} initialGame={session.game} playerId={session.playerId} />;
}
