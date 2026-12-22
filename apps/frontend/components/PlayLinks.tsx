import Link from "next/link";

export function PlayLinks() {
  return (
    <section className="play-links" aria-labelledby="ready-to-play">
      <h2 id="ready-to-play">Ready for your round?</h2>
      <div>
        <Link href="/play?mode=host" className="club-action btn-gradient">
          Host a round →
        </Link>
        <Link href="/play?mode=join" className="club-action glass">
          Join a round
        </Link>
      </div>
    </section>
  );
}
