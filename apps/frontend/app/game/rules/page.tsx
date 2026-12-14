import { getServerPenaltyOptions } from '@/lib/api';
import { getServerGameSession } from '@/lib/serverGameSession';
import { RulesContent } from '@/components/RulesContent';

export default async function GameRulesPage() {
  const [{ game }, options] = await Promise.all([
    getServerGameSession(), getServerPenaltyOptions().catch(() => null),
  ]);
  return <RulesContent key={game.gameId} fromGame initialCourse={game.holes}
    initialRules={{ penaltiesDisabled: game.penaltiesDisabled, wildcardsDisabled: game.wildcardsDisabled }}
    initialPenalties={options?.penalties} />;
}
