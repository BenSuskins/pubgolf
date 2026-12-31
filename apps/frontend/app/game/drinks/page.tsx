import { redirect } from "next/navigation";
import { capabilities } from "@/lib/capabilities";
import { getServerGameSession } from "@/lib/serverGameSession";
import { DrinksEditor } from "./DrinksEditor";

export default async function DrinksPage() {
  const { game, playerId } = await getServerGameSession();
  if (!capabilities(game, playerId).canEditCourse) redirect("/game");
  return (
    <DrinksEditor
      key={game.gameId}
      gameCode={game.gameCode}
      initialHoles={game.holes}
    />
  );
}
