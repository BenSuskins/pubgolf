"use client";

import { useSyncExternalStore } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { MessagePage } from "./MessagePage";

const subscribe = () => () => {};

export function GameLoadError() {
  const { getGameCode } = useLocalStorage();
  const code = useSyncExternalStore(subscribe, getGameCode, () => null);
  return (
    <MessagePage
      alert
      title="We couldn’t load your round"
      detail={
        "Check your signal and try again." +
        (code ? ` Your game code is still ${code.toUpperCase()}.` : "")
      }
    >
      <button
        type="button"
        className="btn-main btn-gradient"
        onClick={() => window.location.reload()}
      >
        Try again
      </button>
    </MessagePage>
  );
}
