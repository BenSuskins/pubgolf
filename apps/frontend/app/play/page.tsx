import { connection } from "next/server";
import type { Metadata } from "next";
import { getServerRoundConfig } from "@/lib/api";
import { roundRules } from "@/lib/roundRules";
import { HomeGameEntry } from "@/components/HomeGameEntry";

export const metadata: Metadata = {
  title: "Play Pub Golf",
  robots: { index: false, follow: true },
  alternates: {
    canonical: "/play",
  },
};

export default async function PlayPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; gameCode?: string }>;
}) {
  await connection();
  const { mode, gameCode } = await searchParams;
  const joining = mode === "join" || !!gameCode;
  const settings = roundRules(
    joining ? undefined : await getServerRoundConfig(),
  );
  return (
    <main className="club-page">
      <HomeGameEntry
        holeCount={settings.holes.length || 9}
        trackCount={settings.tracks.length || 2}
        penaltyNames={settings.penalties?.map((p) => p.name)}
      />
    </main>
  );
}
