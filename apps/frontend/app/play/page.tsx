import type { Metadata } from 'next';
import { Suspense } from 'react';
import { HomeGameEntry } from '@/components/HomeGameEntry';

export const metadata: Metadata = {
  title: 'Play Pub Golf',
  robots: { index: false, follow: true },
  alternates: {
    canonical: '/play',
  },
};

function GameEntryFallback() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading game options">
      <div className="h-11 rounded-[14px] bg-[var(--color-border)] animate-pulse" />
      <div className="h-64 rounded-2xl bg-[var(--color-border)] animate-pulse" />
    </div>
  );
}

export default function PlayPage() {
  return (
    <main className="club-page">
      <Suspense fallback={<GameEntryFallback />}>
        <HomeGameEntry />
      </Suspense>
    </main>
  );
}
