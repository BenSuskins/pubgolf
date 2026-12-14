import { redirect } from 'next/navigation';
import { getServerRandomiseOptions } from '@/lib/api';
import { getServerGameSession } from '@/lib/serverGameSession';
import RandomiseScreen from './RandomiseScreen';

export default async function RandomisePage() {
  const [session, options] = await Promise.all([getServerGameSession(), getServerRandomiseOptions()]);
  if (session.game.wildcardsDisabled) redirect('/game');
  return <RandomiseScreen initialOptions={options.options} />;
}
