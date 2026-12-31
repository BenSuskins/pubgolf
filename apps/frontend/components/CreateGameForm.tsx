"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createGame, type PenaltyOption } from "@/lib/api";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { Input } from "./ui/Input";
import { ErrorMessage } from "./ui/ErrorMessage";

type Props = { trackCount?: number; penalties?: PenaltyOption[] };

function penaltyDetail(penalties?: PenaltyOption[]) {
  if (!penalties?.length) return "Take a penalty score for a drink you skip.";
  const costs = penalties.map(
    ({ name, points }) => `${name}: ${points} strokes.`,
  );
  return ["For a drink you don’t finish.", ...costs].join(" ");
}

type RoundOptions = {
  singleTrack: boolean;
  penaltiesDisabled: boolean;
  wildcardsDisabled: boolean;
};

type RoundSettingsProps = {
  options: RoundOptions;
  onChange: (options: RoundOptions) => void;
  trackCount: number;
  penalties?: PenaltyOption[];
  disabled: boolean;
};

function RoundSettings({
  options,
  onChange,
  trackCount,
  penalties,
  disabled,
}: RoundSettingsProps) {
  const settings = [
    [
      "singleTrack",
      "Two drinks to choose from",
      "Everyone picks track A or B and sticks with it.",
    ],
    ["penaltiesDisabled", "Penalties", penaltyDetail(penalties)],
    [
      "wildcardsDisabled",
      "Wildcards",
      "Everyone gets one card to draw during the round.",
    ],
  ] as const;

  return (
    <fieldset className="club-options" disabled={disabled}>
      <legend className="eyebrow">House rules</legend>
      {settings
        .filter(([key]) => {
          if (key === "singleTrack") return trackCount > 1;
          if (key === "penaltiesDisabled") return penalties?.length !== 0;
          return true;
        })
        .map(([key, title, detail]) => (
          <label key={key}>
            <span>
              {title}
              <small>{detail}</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              aria-label={title}
              checked={!options[key]}
              onChange={(event) =>
                onChange({ ...options, [key]: !event.target.checked })
              }
            />
          </label>
        ))}
    </fieldset>
  );
}

export function CreateGameForm({ trackCount = 2, penalties }: Props = {}) {
  const [options, setOptions] = useState({
    singleTrack: trackCount === 1,
    penaltiesDisabled: penalties?.length === 0,
    wildcardsDisabled: false,
  });
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { setGameSession } = useLocalStorage();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (name.trim().length < 2) {
      setError("Your name needs at least 2 letters.");
      return;
    }

    setLoading(true);
    try {
      const response = await createGame(name.trim(), options);
      setGameSession(response.gameCode, response.playerId);
      router.push("/game/invite");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "We couldn’t start your round. Try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="stack">
      <Input
        id="create-name"
        label="Your name"
        autoComplete="nickname"
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. Big Dave"
        disabled={loading}
        fullWidth
      />

      <RoundSettings
        options={options}
        onChange={setOptions}
        trackCount={trackCount}
        penalties={penalties}
        disabled={loading}
      />
      <p className="text-sm">
        You can set the drinks, pars and pubs once your round is ready.
      </p>
      {error && <ErrorMessage message={error} />}
      <button
        type="submit"
        disabled={loading}
        className="btn-main btn-gradient"
      >
        {loading ? "Setting up…" : "Start the round"}
      </button>
    </form>
  );
}
