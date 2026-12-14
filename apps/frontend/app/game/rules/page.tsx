import { roundRules } from '@/lib/roundRules';
import { getServerRoundConfig } from '@/lib/api';
import { getServerGameSession } from '@/lib/serverGameSession';
import { RulesContent } from '@/components/RulesContent';

export default async function GameRulesPage() {
  const [{ game }, config] = await Promise.all([
    getServerGameSession(), getServerRoundConfig(),
  ]);
  const rules = roundRules(config, game);
  return <RulesContent key={game.gameId} fromGame initialCourse={rules.holes}
    initialRules={{ penaltiesDisabled: game.penaltiesDisabled, wildcardsDisabled: game.wildcardsDisabled }}
    initialPenalties={rules.penalties} />;
}
