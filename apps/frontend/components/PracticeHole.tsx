"use client";

import { useState } from "react";

export function PracticeHole() {
  const [sips, setSips] = useState(2);
  const score = sips - 3;
  const players = [
    { name: "You", score },
    { name: "Sam", score: 0 },
    { name: "Charlie", score: 1 },
  ].sort((a, b) => a.score - b.score);

  return (
    <figure className="practice-hole" aria-label="Example pub golf leaderboard">
      <figcaption className="eyebrow">Practice hole · Par 3</figcaption>
      <h2>Who’s winning?</h2>
      <ol>
        {players.map((player) => (
          <li key={player.name} data-you={player.name === "You"}>
            <span>
              {players.findIndex((p) => p.score === player.score) + 1}
            </span>
            {player.name}
            <b>
              {player.score === 0
                ? "E"
                : player.score > 0
                  ? "+" + player.score
                  : "−" + Math.abs(player.score)}
            </b>
          </li>
        ))}
      </ol>
      <div className="practice-controls">
        <button
          aria-label="One fewer sip"
          onClick={() => setSips(sips - 1)}
          disabled={sips === 0}
        >
          −
        </button>
        <output>
          {sips} {sips === 1 ? "sip" : "sips"}
          <small>
            {!score
              ? "Even par"
              : Math.abs(score) + (score < 0 ? " under par" : " over par")}
          </small>
        </output>
        <button
          aria-label="One more sip"
          onClick={() => setSips(sips + 1)}
          disabled={sips === 10}
        >
          +
        </button>
      </div>
    </figure>
  );
}
