import { BackButton } from "@/app/how-to-play/BackButton";

export function BasicRules() {
  return (
    <main className="page-container space-y-5 py-6">
      <BackButton fromGame />
      <h1 className="round-title">Round Rules</h1>
      <section className="glass rounded-2xl p-5 space-y-3">
        <h2 className="font-bold">How it works</h2>
        <p>Each hole has a drink and a par. Count one stroke for each sip.</p>
        <p>
          Two sips on a par 3 puts you one under. Three is even par. Four puts
          you one over.
        </p>
        <p>Log your sips after each hole. The lowest total wins.</p>
      </section>
      <a className="round-back" href="/game/rules">
        Reload round details
      </a>
    </main>
  );
}
