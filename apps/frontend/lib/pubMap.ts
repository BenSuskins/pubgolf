import * as maplibregl from "maplibre-gl";
import { pubMapStyle } from "./pubMapStyle";

export function createPubMap(
  options: Omit<maplibregl.MapOptions, "style" | "attributionControl">,
): maplibregl.Map {
  maplibregl.setWorkerUrl(
    new URL(
      "maplibre-gl/dist/maplibre-gl-worker.mjs",
      import.meta.url,
    ).toString(),
  );
  return new maplibregl.Map({
    ...options,
    style: pubMapStyle(),
    attributionControl: { compact: false },
  });
}
