"use client";

import { pubMapStyle } from "@/lib/pubMapStyle";
import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { RouteData } from "@/lib/types";

interface GameMapProps {
  routeData: RouteData;
  userLocation?: [number, number];
}

export default function GameMap({ routeData, userLocation }: GameMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!mapContainer.current || routeData.pubs.length === 0) return;

    if (!map.current) {
      maplibregl.setWorkerUrl(
        new URL(
          "maplibre-gl/dist/maplibre-gl-worker.mjs",
          import.meta.url,
        ).toString(),
      );
      map.current = new maplibregl.Map({
        container: mapContainer.current,
        maxZoom: 18,
        minZoom: 2,
        style: pubMapStyle(),
        attributionControl: { compact: false },
        center: [routeData.pubs[0].longitude, routeData.pubs[0].latitude],
        zoom: 13,
      });

      map.current.addControl(new maplibregl.NavigationControl(), "top-right");
    }

    const markers: maplibregl.Marker[] = [];
    routeData.pubs.forEach((pub) => {
      const el = document.createElement("div");
      el.className = "pub-pin";
      el.textContent = String(pub.hole);
      el.setAttribute("aria-label", "Hole " + pub.hole + " · " + pub.name);

      const detail = document.createElement("div");
      const label = document.createElement("p");
      label.className = "eyebrow";
      label.textContent = "Hole " + pub.hole;
      const name = document.createElement("h3");
      name.textContent = pub.name;
      const directions = document.createElement("a");
      directions.href = `https://maps.google.com/maps?daddr=${pub.latitude},${pub.longitude}&directionsmode=walking`;
      directions.target = "_blank";
      directions.rel = "noopener noreferrer";
      directions.textContent = "Walking directions ↗";
      detail.append(label, name, directions);
      const popup = new maplibregl.Popup({
        offset: 25,
        className: "dark-popup",
      }).setDOMContent(detail);

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([pub.longitude, pub.latitude])
        .setPopup(popup)
        .addTo(map.current!);

      markers.push(marker);
    });

    if (userLocation) {
      const userEl = document.createElement("div");
      userEl.className =
        "w-4 h-4 bg-blue-400 rounded-full border-2 border-white shadow-lg";

      const userMarker = new maplibregl.Marker({ element: userEl })
        .setLngLat(userLocation)
        .addTo(map.current!);

      markers.push(userMarker);
    }

    if (routeData.route) {
      map.current.on("load", () => {
        if (!map.current) return;

        if (!map.current.getSource("route")) {
          map.current.addSource("route", {
            type: "geojson",
            data: {
              type: "Feature",
              properties: {},
              geometry: routeData.route!,
            },
          });

          map.current.addLayer({
            id: "route-outline",
            type: "line",
            source: "route",
            layout: { "line-join": "round", "line-cap": "round" },
            paint: { "line-color": "#15231c", "line-width": 8 },
          });
          map.current.addLayer({
            id: "route",
            type: "line",
            source: "route",
            layout: {
              "line-join": "round",
              "line-cap": "round",
            },
            paint: {
              "line-color": "#e0b95d",
              "line-width": 4,
              "line-opacity": 0.8,
            },
          });
        }
      });
    }

    const bounds = new maplibregl.LngLatBounds();
    routeData.pubs.forEach((pub) =>
      bounds.extend([pub.longitude, pub.latitude]),
    );
    if (userLocation) bounds.extend(userLocation);
    map.current.fitBounds(bounds, { padding: 80 });

    return () => {
      markers.forEach((marker) => marker.remove());
    };
  }, [routeData, userLocation]);

  useEffect(() => {
    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, []);

  return <div ref={mapContainer} className="w-full h-full" />;
}
