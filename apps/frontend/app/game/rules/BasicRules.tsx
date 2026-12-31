import { BackToRound } from "@/components/BackLink";

/** The rules that hold in every round, for when this round cannot be loaded. */
export function BasicRules() {
  return (
    <main className="editor-page">
      <BackToRound />
      <h1 className="font-display">House rules</h1>
      <section className="rules-notes">
        <div>
          <h2>Scoring</h2>
          <p>Each hole has a drink and a par. Count one stroke for each sip.</p>
        </div>
        <div>
          <h2>Par</h2>
          <p>
            Two sips on a par 3 puts you one under. Three is right on par. Four
            puts you one over.
          </p>
        </div>
        <div>
          <h2>Winning</h2>
          <p>Log your sips after each hole. The lowest total wins.</p>
        </div>
      </section>
      <a className="btn-quiet" href="/game/rules">
        Reload round details
      </a>
    </main>
  );
}
