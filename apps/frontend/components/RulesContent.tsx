"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import type { PenaltyOption } from "@/lib/api";
import { getPenaltyOptions, getRoutes, getGameState } from "@/lib/api";
import type { RouteHole } from "@/lib/types";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { BackButton } from "@/app/how-to-play/BackButton";
import { RoutesTable } from "@/components/RoutesTable";
import { Card } from "@/components/ui/Card";
import { Typography } from "@/components/ui/Typography";
import { RulesList, PenaltiesList } from "@/components/RulesDetails";

function PenaltiesSkeleton() {
  return (
    <div
      className="flex flex-wrap gap-3"
      role="status"
      aria-label="Loading penalties"
    >
      {[1, 2].map((i) => (
        <div
          key={i}
          className="h-10 w-32 rounded-lg bg-[var(--color-border)] animate-pulse"
        />
      ))}
    </div>
  );
}

function RoutesTableSkeleton() {
  return (
    <div
      className="overflow-x-auto -mx-2"
      role="status"
      aria-label="Loading course information"
    >
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-[var(--color-border)]">
            <th className="px-3 py-3 text-left">
              <div className="h-4 w-12 bg-[var(--color-border)] rounded animate-pulse" />
            </th>
            <th className="px-3 py-3 text-left">
              <div className="h-4 w-20 bg-[var(--color-border)] rounded animate-pulse" />
            </th>
            <th className="px-3 py-3 text-left">
              <div className="h-4 w-20 bg-[var(--color-border)] rounded animate-pulse" />
            </th>
            <th className="px-3 py-3 text-center">
              <div className="h-4 w-8 bg-[var(--color-border)] rounded animate-pulse mx-auto" />
            </th>
          </tr>
        </thead>
        <tbody>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <tr
              key={i}
              className="border-b border-[var(--color-border-subtle)]"
            >
              <td className="px-3 py-3">
                <div className="h-4 w-4 bg-[var(--color-border)] rounded animate-pulse" />
              </td>
              <td className="px-3 py-3">
                <div className="h-4 w-24 bg-[var(--color-border)] rounded animate-pulse" />
              </td>
              <td className="px-3 py-3">
                <div className="h-4 w-24 bg-[var(--color-border)] rounded animate-pulse" />
              </td>
              <td className="px-3 py-3">
                <div className="h-4 w-6 bg-[var(--color-border)] rounded animate-pulse mx-auto" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type Props = {
  fromGame?: boolean;
  initialRules?: { penaltiesDisabled?: boolean; wildcardsDisabled?: boolean };
  initialCourse?: RouteHole[];
  initialPenalties?: PenaltyOption[];
};

function useRules({
  fromGame,
  initialRules,
  initialCourse,
  initialPenalties,
}: Props) {
  const [rules, setRules] = useState<{
    penaltiesDisabled?: boolean;
    wildcardsDisabled?: boolean;
  }>(initialRules ?? {});
  const [penalties, setPenalties] = useState<PenaltyOption[]>(
    initialPenalties ?? [],
  );
  const [holes, setHoles] = useState<RouteHole[]>(initialCourse ?? []);
  const [isPenaltiesLoading, setIsPenaltiesLoading] =
    useState(!initialPenalties);
  const [isRoutesLoading, setIsRoutesLoading] = useState(!initialCourse);
  const [penaltiesError, setPenaltiesError] = useState(false);
  const [routesError, setRoutesError] = useState(false);
  const { getGameCode } = useLocalStorage();

  useEffect(() => {
    if (!initialPenalties)
      getPenaltyOptions()
        .then((response) => setPenalties(response.penalties))
        .catch(() => setPenaltiesError(true))
        .finally(() => setIsPenaltiesLoading(false));

    if (initialCourse) return;
    const gameCode = fromGame ? getGameCode() : null;
    const course = gameCode
      ? getGameState(gameCode).then((state) => {
          setRules(state);
          return state.holes;
        })
      : getRoutes().then((response) => response.holes);

    course
      .then(setHoles)
      .catch(() => setRoutesError(true))
      .finally(() => setIsRoutesLoading(false));
  }, [getGameCode, fromGame, initialCourse, initialPenalties]);

  return {
    rules,
    penalties,
    holes,
    isPenaltiesLoading,
    isRoutesLoading,
    penaltiesError,
    routesError,
  };
}

function Unavailable({ children }: { children: ReactNode }) {
  return (
    <p className="text-sm text-[var(--color-text-secondary)]">{children}</p>
  );
}

function Penalties({
  disabled,
  loading,
  failed,
  penalties,
}: {
  disabled?: boolean;
  loading: boolean;
  failed: boolean;
  penalties: PenaltyOption[];
}) {
  if (disabled) return <p>Penalties are off for this round.</p>;
  if (loading) return <PenaltiesSkeleton />;
  if (failed) {
    return (
      <Unavailable>
        Penalty data unavailable — check your connection.
      </Unavailable>
    );
  }
  return <PenaltiesList penalties={penalties} />;
}

function Course({
  loading,
  failed,
  holes,
}: {
  loading: boolean;
  failed: boolean;
  holes: RouteHole[];
}) {
  if (loading) return <RoutesTableSkeleton />;
  if (failed) {
    return (
      <Unavailable>
        Course data unavailable — check your connection.
      </Unavailable>
    );
  }
  return <RoutesTable holes={holes} />;
}

function HostInvitation() {
  return (
    <section className="lg:col-span-2 flex flex-wrap items-center justify-between gap-4 glass rounded-2xl p-6">
      <div>
        <h2 className="font-display text-2xl">Ready for your round?</h2>
        <p className="mt-2 text-[var(--color-text-secondary)]">
          Host a game, share the code, and record scores from your own phones.
          No account or download needed.
        </p>
      </div>
      <Link
        href="/play?mode=host"
        className="btn-gradient inline-flex min-h-12 items-center rounded-xl px-6 py-3"
      >
        Host a round →
      </Link>
    </section>
  );
}

export function RulesContent({
  fromGame = false,
  initialRules,
  initialCourse,
  initialPenalties,
}: Props) {
  const {
    rules,
    penalties,
    holes,
    isPenaltiesLoading,
    isRoutesLoading,
    penaltiesError,
    routesError,
  } = useRules({ fromGame, initialRules, initialCourse, initialPenalties });

  return (
    <main className="page-container py-6 md:py-10">
      <div className="rules-grid grid gap-6">
        <div className="lg:col-span-2">
          <BackButton fromGame={fromGame} />
        </div>
        <div className="lg:col-span-2">
          {fromGame ? (
            <h1 className="round-title">Round Rules</h1>
          ) : (
            <Typography variant="display" className="mb-3 text-4xl">
              How to Play Pub Golf
            </Typography>
          )}
          {!fromGame && (
            <Typography
              as="p"
              color="secondary"
              className="max-w-2xl text-base leading-relaxed"
            >
              Pub golf turns your pub crawl into a round of golf: every pub is a
              hole with a set drink and a par. Drink at each hole, match or beat
              the par in sips. Lowest score wins. Simple.
            </Typography>
          )}
        </div>

        <Card as="section" padding="lg" rounded="lg" className="min-w-0">
          <h2 className="text-[var(--color-text)] font-bold text-[15px] mb-3.5">
            How It Works
          </h2>
          <RulesList
            holes={holes}
            wildcardsDisabled={rules.wildcardsDisabled}
          />

          <h3 className="text-[var(--color-error)] font-bold text-sm mb-2.5">
            Penalties
          </h3>
          <Penalties
            disabled={rules.penaltiesDisabled}
            loading={isPenaltiesLoading}
            failed={penaltiesError}
            penalties={penalties}
          />
        </Card>

        <Card as="section" padding="lg" rounded="lg" className="min-w-0">
          <h2 className="text-[var(--color-text)] font-bold text-[15px] mb-3">
            The Course
          </h2>
          <Course
            loading={isRoutesLoading}
            failed={routesError}
            holes={holes}
          />
        </Card>

        {!fromGame && <HostInvitation />}
      </div>
    </main>
  );
}
