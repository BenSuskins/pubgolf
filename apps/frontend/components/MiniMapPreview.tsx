"use client";

import { createPubMap } from "@/lib/pubMap";
import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Pub } from "@/lib/types";

interface MiniMapPreviewProps {
  pubs: Pub[];
}

export default function MiniMapPreview({ pubs }: MiniMapPreviewProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!mapContainer.current || pubs.length === 0) return;

    const map = (mapRef.current ??= createPubMap({
      container: mapContainer.current,
      center: [pubs[0].longitude, pubs[0].latitude],
      zoom: 12,
    }));

    const markers = pubs.map((pub, index) => {
      const el = document.createElement("div");
      el.className =
        "w-7 h-7 flex items-center justify-center bg-[var(--color-primary)] text-[var(--color-ink)] rounded-full border-2 border-[var(--color-bg)] shadow-lg font-bold text-xs";
      el.textContent = String(index + 1);

      return new maplibregl.Marker({ element: el })
        .setLngLat([pub.longitude, pub.latitude])
        .addTo(map);
    });

    const bounds = new maplibregl.LngLatBounds();
    pubs.forEach((pub) => bounds.extend([pub.longitude, pub.latitude]));
    map.fitBounds(bounds, {
      padding: { top: 80, bottom: 50, left: 40, right: 40 },
    });

    return () => {
      markers.forEach((marker) => marker.remove());
    };
  }, [pubs]);

  useEffect(() => {
    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  if (pubs.length === 0) {
    return null;
  }

  return (
    <div className="relative w-full h-64 lg:h-[32rem] rounded-2xl overflow-hidden border border-[var(--color-border)]">
      <div ref={mapContainer} className="w-full h-full" />
      <div className="absolute top-3 left-3 right-3 z-10 flex justify-between items-center bg-[rgba(13,20,16,0.85)] backdrop-blur border border-[var(--color-border)] rounded-xl px-3 py-2.5 pointer-events-none">
        <span className="text-xs text-[var(--color-text)]">
          {pubs.length} {pubs.length === 1 ? "hole" : "holes"} added
        </span>
        <span className="text-xs text-[var(--color-text-secondary)]">
          {9 - pubs.length} to go
        </span>
      </div>
    </div>
  );
}
