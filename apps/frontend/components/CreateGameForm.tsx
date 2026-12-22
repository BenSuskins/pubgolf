"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createGame } from "@/lib/api";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { ErrorMessage } from "./ui/ErrorMessage";

type Props = { trackCount?: number; penaltyNames?: string[] };

type RoundOptions = {
  singleTrack: boolean;
  penaltiesDisabled: boolean;
  wildcardsDisabled: boolean;
};

type RoundSettingsProps = {
  options: RoundOptions;
  onChange: (options: RoundOptions) => void;
  trackCount: number;
  penaltyNames?: string[];
  disabled: boolean;
};

function RoundSettings({
  options,
  onChange,
  trackCount,
  penaltyNames,
  disabled,
}: RoundSettingsProps) {
  const settings = [
    [
      "singleTrack",
      "Drink track B",
      "Offer a second drink choice at each hole.",
    ],
    [
      "penaltiesDisabled",
      "Penalties",
      penaltyNames?.length
        ? `Allow ${penaltyNames.join(" or ")} instead of a sip count.`
        : "Allow Skip and Chunder instead of a sip count.",
    ],
    ["wildcardsDisabled", "Wildcards", "Give each player one card per round."],
  ] as const;

  return (
    <fieldset className="club-options" disabled={disabled}>
      <legend className="eyebrow">Round settings</legend>
      {settings
        .filter(([key]) => {
          if (key === "singleTrack") return trackCount > 1;
          if (key === "penaltiesDisabled") return penaltyNames?.length !== 0;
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

export function CreateGameForm({ trackCount = 2, penaltyNames }: Props = {}) {
  const [options, setOptions] = useState({
    singleTrack: trackCount === 1,
    penaltiesDisabled: penaltyNames?.length === 0,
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
      setError("Enter a name with at least 2 characters.");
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
          : "Couldn't start the round. Try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
      <Input
        id="create-name"
        label="Your Name"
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
        penaltyNames={penaltyNames}
        disabled={loading}
      />
      <p className="text-sm text-[var(--color-text-secondary)]">
        Edit drinks, pars and the pub route in Host mode after creating your
        round.
      </p>
      {error && <ErrorMessage message={error} variant="inline" />}
      <Button
        type="submit"
        disabled={loading}
        loading={loading}
        size="lg"
        className="w-full text-xl"
      >
        {loading ? "Creating..." : "Tee off →"}
      </Button>
    </form>
  );
}
