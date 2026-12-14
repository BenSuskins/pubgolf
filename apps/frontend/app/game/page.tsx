import { getServerPenaltyOptions } from '@/lib/api';
import { getServerGameSession } from '@/lib/serverGameSession';
import GameScreen from './GameScreen';

export default async function GamePage() {
  const [session, options] = await Promise.all([
    getServerGameSession(), getServerPenaltyOptions().catch(() => null),
  ]);
  return <GameScreen penalties={session.game.penaltiesDisabled ? [] : options?.penalties} key={session.game.gameId} initialGame={session.game} playerId={session.playerId} />;
}
