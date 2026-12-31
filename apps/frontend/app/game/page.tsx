import { getServerRoundConfig } from "@/lib/api";
import { getSessionWithRoute } from "@/lib/serverGameSession";
import GameScreen from "./GameScreen";

const SHEETS = ["more", "route", "wildcard", "score"] as const;

export default async function GamePage({
  searchParams,
}: {
  searchParams: Promise<{ open?: string }>;
}) {
  const [session, config, { open }] = await Promise.all([
    getSessionWithRoute(),
    getServerRoundConfig(),
    searchParams,
  ]);
  return (
    <GameScreen
      key={session.game.gameId}
      initialPubs={session.route?.pubs}
      initialGame={session.game}
      playerId={session.playerId}
      config={config}
      open={SHEETS.find((sheet) => sheet === open)}
    />
  );
}
