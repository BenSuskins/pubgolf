import Link from "next/link";
import { GolfBallLogo } from "./GolfBallLogo";

export function ClubHero({ children }: { children: React.ReactNode }) {
  return (
    <section className="club-hero">
      <div className="club-art">
        <nav aria-label="Main navigation" className="club-top">
          <Link
            className="font-display flex items-center gap-2 text-xl"
            href="/"
          >
            <GolfBallLogo size={24} /> PUB GOLF
          </Link>
          <Link href="/how-to-play">How to play</Link>
        </nav>
        <h1 className="font-display">
          PUB <span>GOLF</span>
        </h1>
      </div>
      <div className="club-actions">
        <p className="club-lede">
          <span>Turn your pub crawl into a round of golf.</span> Count your
          sips. Lowest score wins.
        </p>
        {children}
      </div>
    </section>
  );
}
