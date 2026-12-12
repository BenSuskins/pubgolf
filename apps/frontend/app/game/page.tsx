import { getServerGameSession } from '@/lib/serverGameSession';
import GameScreen from './GameScreen';

export default async function GamePage() {
  const session = await getServerGameSession();
  return <GameScreen key={session.game.gameId} initialGame={session.game} playerId={session.playerId} />;
}
