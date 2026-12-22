import { redirect } from "next/navigation";
import { capabilities } from "@/lib/capabilities";
import { roundRules } from "@/lib/roundRules";
import { getServerRoundConfig } from "@/lib/api";
import { getSessionWithRoute } from "@/lib/serverGameSession";
import ScoreForm from "./ScoreForm";

export default async function SubmitScorePage() {
  const [session, config] = await Promise.all([
    getSessionWithRoute(),
    getServerRoundConfig(),
  ]);
  const player = session.game.players.find(
    (candidate) => candidate.id === session.playerId,
  );
  if (!player || !capabilities(session.game, session.playerId).canSubmitScore)
    redirect("/game");
  const rules = roundRules(config, session.game);
  return (
    <ScoreForm
      initialPubs={session.route?.pubs}
      limits={rules.limits}
      initialPenalties={rules.penalties ?? null}
      initialGame={session.game}
      initialPlayer={player}
    />
  );
}
