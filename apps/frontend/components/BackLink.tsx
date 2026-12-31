import Link from "next/link";
import { BackIcon } from "./icons";

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="back-link">
      <BackIcon />
      {label}
    </Link>
  );
}

export const BackToRound = () => (
  <BackLink href="/game" label="Back to the round" />
);
