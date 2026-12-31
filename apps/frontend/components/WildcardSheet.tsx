import { useEffect, useState } from "react";
import { getRandomiseOptions, type WheelOption } from "@/lib/api";
import { isTwist, wildcardLabel } from "@/lib/catalogCopy";
import type { Player, Randomise } from "@/lib/types";
import { BottomSheet } from "./ui/BottomSheet";
import { WildcardDraw } from "./WildcardDraw";

type Props = {
  gameCode: string;
  player: Player;
  options?: WheelOption[];
  previous?: Randomise;
  onDraw: (outcome: Randomise) => void;
  onClose: () => void;
};

function useDeck(initial?: WheelOption[]) {
  const [options, setOptions] = useState(initial);
  useEffect(() => {
    if (initial) return;
    let active = true;
    getRandomiseOptions()
      .then((data) => {
        if (active) setOptions(data.options);
      })
      .catch(() => {
        if (active) setOptions([]);
      });
    return () => {
      active = false;
    };
  }, [initial]);
  return options ?? [];
}

function Odds({ deck }: { deck: WheelOption[] }) {
  const total = deck.reduce((sum, card) => sum + card.optionSize, 0);
  const list = (label: string, cards: WheelOption[]) =>
    cards.length > 0 && (
      <ul className="odds" aria-label={label}>
        {cards.map((card) => (
          <li key={card.option}>
            {wildcardLabel(card.option)}
            <b>{Math.round((100 * card.optionSize) / total)}%</b>
          </li>
        ))}
      </ul>
    );
  const swaps = deck.filter((card) => !isTwist(card.option));
  return (
    <div className="stack">
      {list(
        "Twists",
        deck.filter((card) => isTwist(card.option)),
      )}
      {swaps.length > 0 && (
        <section className="stack-tight">
          <h3 className="eyebrow">Swap your drink for</h3>
          {list("Drinks", swaps)}
        </section>
      )}
    </div>
  );
}

export function WildcardSheet({ options, onClose, ...props }: Props) {
  const [busy, setBusy] = useState(false);
  const [showsDeck, setShowsDeck] = useState(false);
  const deck = useDeck(options);
  const drawn = props.previous ?? props.player.randomise;

  if (showsDeck)
    return (
      <BottomSheet
        title="What’s in the deck"
        description="Your chance of drawing each card."
        onClose={onClose}
        onBack={() => setShowsDeck(false)}
      >
        <Odds deck={deck} />
      </BottomSheet>
    );
  return (
    <BottomSheet
      title={drawn ? "Your wildcard" : "Wildcard"}
      locked={busy}
      onClose={onClose}
    >
      <WildcardDraw {...props} onBusy={setBusy} onClose={onClose} />
      {!drawn && deck.length > 0 && (
        <button
          type="button"
          className="btn-text"
          disabled={busy}
          onClick={() => setShowsDeck(true)}
        >
          See what’s in the deck
        </button>
      )}
    </BottomSheet>
  );
}
