import { roundRules } from "@/lib/roundRules";
import { getServerRoundConfig } from "@/lib/api";
import { readGameSession } from "@/lib/serverGameSession";
import { BackToRound } from "@/components/BackLink";
import { CourseList } from "@/components/CourseList";
import { HouseRules } from "@/components/HouseRules";
import { BasicRules } from "./BasicRules";

export default async function GameRulesPage() {
  const [{ game }, config] = await Promise.all([
    readGameSession(),
    getServerRoundConfig(),
  ]);
  if (!game) return <BasicRules />;
  const rules = roundRules(config, game);
  return (
    <main className="editor-page">
      <BackToRound />
      <h1 className="font-display">House rules</h1>
      <HouseRules game={game} penalties={rules.penalties ?? []} />
      <h2 className="eyebrow">Drinks and pars</h2>
      <CourseList label="Drinks and pars" holes={rules.holes} />
    </main>
  );
}
