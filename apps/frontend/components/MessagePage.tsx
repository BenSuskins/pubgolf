import type { ReactNode } from "react";
import { GolfBallLogo } from "./GolfBallLogo";

/** A full page with one thing to say, for errors and dead ends. */
export function MessagePage({
  title,
  detail,
  alert,
  children,
}: {
  title: string;
  detail: string;
  alert?: boolean;
  children: ReactNode;
}) {
  return (
    <main className="message-page">
      <div className="club-art" aria-hidden="true">
        <span className="font-display">
          <GolfBallLogo size={26} /> PUB GOLF
        </span>
      </div>
      <div className="stack" role={alert ? "alert" : undefined}>
        <h1 className="font-display">{title}</h1>
        <p>{detail}</p>
        {children}
      </div>
    </main>
  );
}
