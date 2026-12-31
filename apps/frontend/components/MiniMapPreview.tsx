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
      interactive: false,
      center: [pubs[0].longitude, pubs[0].latitude],
      zoom: 12,
    }));

    const markers = pubs.map((pub, index) => {
      const el = document.createElement("div");
      el.className = "pub-dot";
      el.textContent = String(index + 1);

      return new maplibregl.Marker({ element: el })
        .setLngLat([pub.longitude, pub.latitude])
        .addTo(map);
    });

    const bounds = new maplibregl.LngLatBounds();
    pubs.forEach((pub) => bounds.extend([pub.longitude, pub.latitude]));
    map.fitBounds(bounds, {
      padding: 32,
      maxZoom: 15,
      animate: false,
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

  return <div ref={mapContainer} className="h-full w-full" />;
}
