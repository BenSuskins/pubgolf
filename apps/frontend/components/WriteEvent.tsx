import { useState, type FormEvent } from "react";
import { ErrorMessage } from "./ui/ErrorMessage";
import { Input } from "./ui/Input";

const MAX_TITLE_LENGTH = 255;
const MAX_DESCRIPTION_LENGTH = 500;

type Props = {
  /** Announces the event; rejects with a message to display. */
  onAnnounce: (title: string, description: string) => Promise<void>;
  onBusy: (busy: boolean) => void;
  onDone: () => void;
};

/** A one-off event in the host's own words. */
export function WriteEvent({ onAnnounce, onBusy, onDone }: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const setPending = (pending: boolean) => {
    setBusy(pending);
    onBusy(pending);
  };

  const announce = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      setError("Give your event a name.");
      return;
    }
    setError("");
    setPending(true);
    try {
      await onAnnounce(title.trim(), description.trim());
      onDone();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "We couldn’t announce that. Try again.",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <form
      className="stack"
      onSubmit={(event) => void announce(event)}
      onChange={() => setError("")}
    >
      <Input
        label="What’s it called?"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        maxLength={MAX_TITLE_LENGTH}
        placeholder="e.g. Karaoke break"
        disabled={busy}
        fullWidth
      />
      <Input
        label="What should everyone do?"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        maxLength={MAX_DESCRIPTION_LENGTH}
        placeholder="e.g. One song each before the next hole"
        disabled={busy}
        fullWidth
      />
      {error && <ErrorMessage message={error} />}
      <button type="submit" className="btn-main btn-gradient" disabled={busy}>
        {busy ? "Announcing…" : "Announce it"}
      </button>
    </form>
  );
}
