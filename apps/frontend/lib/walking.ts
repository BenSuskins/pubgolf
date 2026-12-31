import type { Pub } from "./types";

/** A Google Maps link that walks to a pub, or null when its position is unusable. */
export function walkingDirections({
  latitude,
  longitude,
}: Pick<Pub, "latitude" | "longitude">): string | null {
  if (
    !Number.isFinite(latitude) ||
    Math.abs(latitude) > 90 ||
    !Number.isFinite(longitude) ||
    Math.abs(longitude) > 180
  )
    return null;
  const params = new URLSearchParams({
    api: "1",
    destination: `${latitude},${longitude}`,
    travelmode: "walking",
  });
  return `https://www.google.com/maps/dir/?${params}`;
}

/** Search results put the address after the name. */
export const shortPubName = (name: string) => name.split(",")[0];
