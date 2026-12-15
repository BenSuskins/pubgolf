import type { Metadata } from 'next';
import { connection } from 'next/server';
import { HomeGameEntry } from '@/components/HomeGameEntry';

export const metadata: Metadata = {
  title: 'Play Pub Golf',
  robots: { index: false, follow: true },
  alternates: {
    canonical: '/play',
  },
};

export default async function PlayPage() {
  await connection();
  return <main className="club-page"><HomeGameEntry /></main>;
}
