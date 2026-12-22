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
    ];
  },
};

// The dev badge covers the Course button at narrow Playwright viewports.
if (process.env.PUBGOLF_E2E === "1") nextConfig.devIndicators = false;

export default nextConfig;
