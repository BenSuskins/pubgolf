import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { CreateGameForm } from "@/components/CreateGameForm";
import { JoinGameForm } from "@/components/JoinGameForm";
import { ResumeRound } from "@/components/ResumeRound";
import { getServerRoundConfig } from "@/lib/api";
import { roundRules } from "@/lib/roundRules";

export const metadata: Metadata = {
  title: "Play Pub Golf",
  robots: { index: false, follow: true },
  alternates: {
    canonical: "/play",
  },
};

type Params = { mode?: string; gameCode?: string };

async function HostEntry() {
  const settings = roundRules(await getServerRoundConfig());
  return (
    <CreateGameForm
      trackCount={settings.tracks.length || 2}
      penalties={settings.penalties}
    />
  );
}

export default async function PlayPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const { mode, gameCode } = await searchParams;
  const joining = mode === "join" || !!gameCode;
  if (!joining && mode !== "host") redirect("/");
  return (
    <main className="club-page">
      <div className="club-entry">
        <BackLink href="/" label="Home" />
        <h1 className="club-heading font-display">
          {joining ? "Join a round" : "Host a round"}
        </h1>
        <ResumeRound />
        {joining ? (
          <>
            <p>
              {gameCode
                ? "Your code’s in. Add your name and you’re playing."
                : "Ask your host for the game code. It’s on their invite screen."}
            </p>
            <JoinGameForm key={gameCode} invitedTo={gameCode} />
          </>
        ) : (
          <HostEntry />
        )}
        <Link
          className="btn-text"
          href={joining ? "/play?mode=host" : "/play?mode=join"}
        >
          {joining
            ? "Hosting? Set up a round"
            : "Got a game code? Join a round"}
        </Link>
      </div>
    </main>
  );
}
