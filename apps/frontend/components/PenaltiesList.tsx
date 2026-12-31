import type { PenaltyOption } from "@/lib/api";

export function PenaltiesList({ penalties }: { penalties: PenaltyOption[] }) {
  if (!penalties.length) return null;
  return (
    <ul className="penalties">
      {penalties.map((penalty) => (
        <li key={penalty.type}>
          {penalty.name}
          <b>{penalty.points} strokes</b>
        </li>
      ))}
    </ul>
  );
}
