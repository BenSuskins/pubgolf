import { getServerPenaltyOptions } from '@/lib/api';
import { readGameSession } from '@/lib/serverGameSession';
import { RulesContent } from '@/components/RulesContent';
import { BasicRules } from './BasicRules';

export default async function GameRulesPage() {
  const [{ game }, options] = await Promise.all([
    readGameSession(), getServerPenaltyOptions().catch(() => null),
  ]);
  if (!game) return <BasicRules />;
  return <RulesContent key={game.gameId} fromGame initialCourse={game.holes}
    initialRules={{ penaltiesDisabled: game.penaltiesDisabled, wildcardsDisabled: game.wildcardsDisabled }}
    initialPenalties={options?.penalties} />;
}
