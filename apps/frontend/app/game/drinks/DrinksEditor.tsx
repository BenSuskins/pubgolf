"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BackToRound } from "@/components/BackLink";
import { CourseEditor } from "@/components/CourseEditor";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { setHoles } from "@/lib/api";
import type { RouteHole } from "@/lib/types";

type Props = { gameCode: string; initialHoles: RouteHole[] };

export function DrinksEditor({ gameCode, initialHoles }: Props) {
  const [holes, setSavedHoles] = useState(initialHoles);
  const router = useRouter();
  const { getPlayerId } = useLocalStorage();

  const save = async (next: RouteHole[]) => {
    const playerId = getPlayerId();
    if (!playerId) {
      router.push("/");
      return;
    }
    const state = await setHoles(gameCode, playerId, next);
    setSavedHoles(state.holes);
    toast("Course saved. Everyone can see it.", { position: "top-center" });
    router.push("/game");
    router.refresh();
  };

  return (
    <main className="editor-page">
      <BackToRound />
      <div>
        <h1 className="font-display">Edit drinks and pars</h1>
        <p>Tap a drink to change it. Par is the same for every track.</p>
      </div>
      <CourseEditor holes={holes} onSave={save} />
    </main>
  );
}
