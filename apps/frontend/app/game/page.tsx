import { getServerRoundConfig } from "@/lib/api";
import { getSessionWithRoute } from "@/lib/serverGameSession";
import GameScreen from "./GameScreen";

export default async function GamePage() {
  const [session, config] = await Promise.all([
    getSessionWithRoute(),
    getServerRoundConfig(),
  ]);
  return (
    <GameScreen
      key={session.game.gameId}
      initialPubs={session.route?.pubs}
      initialGame={session.game}
      playerId={session.playerId}
      config={config}
    />
  );
}
