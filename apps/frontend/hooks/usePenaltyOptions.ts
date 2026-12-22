import { useEffect, useState } from "react";
import { getPenaltyOptions, type PenaltyOption } from "@/lib/api";

/** The known penalties, or the API's list when the server could not supply them. */
export function usePenaltyOptions(
  known: PenaltyOption[] | null,
): PenaltyOption[] {
  const [recovered, setRecovered] = useState<PenaltyOption[]>([]);
  const isMissing = known === null;

  useEffect(() => {
    if (!isMissing) return;
    getPenaltyOptions()
      .then(({ penalties }) => setRecovered(penalties))
      .catch(() => {});
  }, [isMissing]);

  return known ?? recovered;
}
