import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  async redirects() {
    return [
      {
        source: "/",
        has: [{ type: "query", key: "gameCode", value: "(?<gameCode>.+)" }],
        destination: "/play?gameCode=:gameCode",
        permanent: false,
      },
      {
        source: "/how-to-play",
        has: [{ type: "query", key: "from", value: "game" }],
        destination: "/game/rules",
        permanent: false,
      },
      // These pages became sheets on the round screen.
      ...[
        ["/submit-score", "score"],
        ["/randomise", "wildcard"],
        ["/game/:code/host", "more"],
      ].map(([source, sheet]) => ({
        source,
        destination: "/game?open=" + sheet,
        permanent: false,
      })),
    ];
  },
};

// The dev badge covers the floating bar at narrow Playwright viewports.
if (process.env.PUBGOLF_E2E === "1") nextConfig.devIndicators = false;

export default nextConfig;
