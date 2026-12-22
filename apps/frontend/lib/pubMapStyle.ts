import type { StyleSpecification } from "maplibre-gl";

export function pubMapStyle(): StyleSpecification {
  return {
    version: 8,
    sources: {
      streets: {
        type: "raster",
        tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
        tileSize: 256,
        maxzoom: 19,
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
      },
    },
    layers: [
      {
        id: "streets",
        type: "raster",
        source: "streets",
        paint: { "raster-saturation": -0.65 },
      },
    ],
  };
}
