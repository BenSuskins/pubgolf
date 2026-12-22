import { roundRules } from "@/lib/roundRules";
import { getServerRoundConfig } from "@/lib/api";
import { readGameSession } from "@/lib/serverGameSession";
import { RulesContent } from "@/components/RulesContent";
import { BasicRules } from "./BasicRules";

export default async function GameRulesPage() {
  const [{ game }, config] = await Promise.all([
    readGameSession(),
    getServerRoundConfig(),
  ]);
  if (!game) return <BasicRules />;
  const rules = roundRules(config, game);
  return (
    <RulesContent
      key={game.gameId}
      fromGame
      initialCourse={rules.holes}
      initialRules={{
        penaltiesDisabled: game.penaltiesDisabled,
        wildcardsDisabled: game.wildcardsDisabled,
      }}
      initialPenalties={rules.penalties}
    />
  );
}
