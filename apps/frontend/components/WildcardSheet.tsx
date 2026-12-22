import { useState } from "react";
import type { WheelOption } from "@/lib/api";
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

export function WildcardSheet({ onClose, ...props }: Props) {
  const [busy, setBusy] = useState(false);
  return (
    <BottomSheet
      title="Wildcard"
      locked={busy}
      onClose={onClose}
      footer={
        <button disabled={busy} className="round-close" onClick={onClose}>
          Close
        </button>
      }
    >
      <WildcardDraw {...props} onBusy={setBusy} />
    </BottomSheet>
  );
}
