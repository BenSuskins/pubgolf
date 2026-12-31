import { ResumeRound } from "@/components/ResumeRound";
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
    "It’s a pub crawl with a golfing twist. Each hole has a drink and a par. Count your sips, log them and see who wins.",
  ],
  [
    "How does scoring work?",
    "Every sip is one stroke. Log how many it took to finish your drink at each hole. If your host turns penalties on, one can replace your sips. The lowest total wins.",
  ],
  [
    "Do we need nine pubs?",
    "No. A round has nine holes, but you can play them all at your local.",
  ],
  [
    "How do my mates join?",
    "Share the game code or the invite link. Everyone joins and logs their sips on their own phone.",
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
          <ResumeRound />
          <Link href="/play?mode=join" className="btn-main btn-gradient">
            Join a round
          </Link>
          <Link href="/play?mode=host" className="btn-quiet btn-tall">
            Host a round
          </Link>
          <p className="text-sm">Free to play. Nothing to download.</p>
        </ClubHero>
        <div className="field-guide">
          <section className="guide-split">
            <div>
              <p className="eyebrow">First time?</p>
              <h2>How to play</h2>
              <p>
                Set up a round, get your mates in and see who comes out on top.
              </p>
              <ol className="guide-steps">
                <li>
                  <h3>Host a round</h3>
                  <p>
                    We’ll set up nine drinks and pars. Change any of them, and
                    add your pubs if you like.
                  </p>
                </li>
                <li>
                  <h3>Get your mates in</h3>
                  <p>Share the link, or let everyone scan your QR code.</p>
                </li>
                <li>
                  <h3>Log your sips</h3>
                  <p>
                    One sip, one stroke. Have a go on the practice hole and see
                    where you’d finish.
                  </p>
                </li>
              </ol>
              <Link className="guide-link" href="/how-to-play">
                Read the full rules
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
