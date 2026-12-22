import { redirect } from "next/navigation";
import { getServerGameSession } from "@/lib/serverGameSession";
import { RoundInvite } from "./RoundInvite";

export default async function RoundInvitePage() {
  const { game, playerId } = await getServerGameSession();
  if (game.status !== "ACTIVE" || game.hostPlayerId !== playerId)
    redirect("/game");
  return <RoundInvite key={game.gameId} initialGame={game} />;
}
