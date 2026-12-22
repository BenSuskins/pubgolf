import { capabilities } from "@/lib/capabilities";
import { redirect } from "next/navigation";
import { getServerAvailableEvents, getServerRoundConfig } from "@/lib/api";
import { getSessionWithRoute } from "@/lib/serverGameSession";
import HostPanel from "./HostPanel";

export default async function HostPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const [{ game, playerId, route }, config] = await Promise.all([
    getSessionWithRoute(),
    getServerRoundConfig(),
  ]);
  if (
    code.toLowerCase() !== game.gameCode.toLowerCase() ||
    !capabilities(game, playerId).canEditCourse
  )
    redirect("/game");
  const options =
    config ?? (await getServerAvailableEvents(game.gameCode).catch(() => null));
  return (
    <HostPanel
      key={game.gameId}
      playerId={playerId}
      initialGame={game}
      events={options?.events ?? []}
      pubs={route?.pubs ?? []}
    />
  );
}
