import Link from "next/link";
import { GolfBallLogo } from "./GolfBallLogo";

export function MarketingHeader() {
  return (
    <header className="site-header">
      <Link
        href="/"
        aria-label="Pub Golf home"
        className="flex items-center gap-2 font-display text-xl"
      >
        <GolfBallLogo size={26} /> PUB GOLF
      </Link>
      <nav
        aria-label="Main navigation"
        className="flex items-center gap-4 text-sm"
      >
        <Link
          href="/play?mode=join"
          className="inline-flex min-h-11 items-center rounded-full border border-[var(--color-border-outline)] px-4 font-bold"
        >
          Join a round
        </Link>
      </nav>
    </header>
  );
}
