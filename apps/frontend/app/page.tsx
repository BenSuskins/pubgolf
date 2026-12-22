import { PlayLinks } from "@/components/PlayLinks";
import { PracticeHole } from "@/components/PracticeHole";
import type { Metadata } from "next";
import Link from "next/link";
import { ClubHero } from "@/components/ClubHero";
import { homeStructuredDataJson } from "./homeStructuredData";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const questions = [
  [
    "What is pub golf?",
    "It’s a pub crawl with a golfing twist. Each hole has a drink and a par. Count your sips, record your score and see who wins.",
  ],
  [
    "How does scoring work?",
    "Count the sips it takes to finish your drink and record them for each hole. Penalties can replace your score. The lowest total wins.",
  ],
  [
    "Do we need nine pubs?",
    "No. Each round has nine holes, but it’s up to your group how many pubs you visit.",
  ],
  [
    "How do my mates join?",
    "Share the game code or invite link. Everyone can join and record their scores on their own phone.",
  ],
];

export default function HomePage() {
  return (
    <div className="bg-ambient min-h-full">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: homeStructuredDataJson }}
      />
      <main>
        <ClubHero>
          <Link href="/play?mode=join" className="club-action btn-gradient">
            Join a round
          </Link>
          <Link href="/play?mode=host" className="club-action glass">
            Host a round →
          </Link>
          <p className="club-help">Free to play. No sign-up or download.</p>
        </ClubHero>
        <div className="field-guide">
          <section className="guide-split">
            <div>
              <p className="eyebrow">The first tee</p>
              <h2>How to play</h2>
              <p>
                Set up your round, get your mates together and see who comes out
                on top.
              </p>
              <ol className="guide-steps">
                <li>
                  <h3>Make it your round</h3>
                  <p>
                    Choose your drinks and pars. Add a pub route if you have
                    one.
                  </p>
                </li>
                <li>
                  <h3>Bring your mates</h3>
                  <p>
                    Share the invite link or let everyone scan your QR code.
                  </p>
                </li>
                <li>
                  <h3>Play and keep score</h3>
                  <p>
                    One sip counts as one stroke. Try changing the sip count on
                    the practice hole.
                  </p>
                </li>
              </ol>
              <Link className="guide-link" href="/how-to-play">
                Read the full rules →
              </Link>
            </div>
            <PracticeHole />
          </section>
          <section className="guide-split guide-faq" aria-labelledby="faq">
            <div>
              <p className="eyebrow">Before you start</p>
              <h2 id="faq">The basics</h2>
            </div>
            <div>
              {questions.map(([question, answer]) => (
                <details key={question}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </section>
          <PlayLinks />
        </div>
      </main>
    </div>
  );
}
