import { capabilities } from '@/lib/capabilities';
import { redirect } from 'next/navigation';
import { getServerAvailableEvents } from '@/lib/api';
import { getSessionWithRoute } from '@/lib/serverGameSession';
import HostPanel from './HostPanel';

export default async function HostPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const { game, playerId, route } = await getSessionWithRoute();
  if (code.toLowerCase() !== game.gameCode.toLowerCase() ||
      !capabilities(game, playerId).canEditCourse) redirect('/game');
  const options = await getServerAvailableEvents(game.gameCode).catch(() => null);
  return <HostPanel key={game.gameId} playerId={playerId} initialGame={game} events={options?.events ?? []} pubs={route?.pubs ?? []} />;
}
