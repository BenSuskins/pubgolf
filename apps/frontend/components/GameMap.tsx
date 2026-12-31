"use client";

import { createPubMap } from "@/lib/pubMap";
import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { PubLocation, RouteData, RouteGeometry } from "@/lib/types";

interface GameMapProps {
  routeData: RouteData;
  userLocation?: [number, number];
  selectedHole: number;
  playedHoles?: number[];
  onSelect: (hole: number) => void;
}

/** Keeps the pins clear of the back button and the map credits. */
const MAP_PADDING = { top: 90, bottom: 56, left: 48, right: 48 };

function createRouteMap(container: HTMLElement, firstPub: PubLocation) {
  const map = createPubMap({
    container,
    maxZoom: 18,
    minZoom: 2,
    center: [firstPub.longitude, firstPub.latitude],
    zoom: 13,
  });
  map.addControl(new maplibregl.NavigationControl(), "top-right");
  return map;
}

type Pin = { hole: number; element: HTMLButtonElement };

function pubPin(pub: PubLocation, onSelect: (hole: number) => void): Pin {
  const element = document.createElement("button");
  element.type = "button";
  element.className = "pub-pin";
  element.textContent = String(pub.hole);
  element.setAttribute("aria-label", "Hole " + pub.hole + " · " + pub.name);
  element.addEventListener("click", () => onSelect(pub.hole));
  return { hole: pub.hole, element };
}

function userMarker(location: [number, number]): maplibregl.Marker {
  const dot = document.createElement("div");
  dot.className =
    "w-4 h-4 bg-blue-400 rounded-full border-2 border-white shadow-lg";
  return new maplibregl.Marker({ element: dot }).setLngLat(location);
}

function drawRoute(map: maplibregl.Map, route: RouteGeometry) {
  if (map.getSource("route")) return;

  map.addSource("route", {
    type: "geojson",
    data: { type: "Feature", properties: {}, geometry: route },
  });
  map.addLayer({
    id: "route-outline",
    type: "line",
    source: "route",
    layout: { "line-join": "round", "line-cap": "round" },
    paint: { "line-color": "#15231c", "line-width": 8 },
  });
  map.addLayer({
    id: "route",
    type: "line",
    source: "route",
    layout: { "line-join": "round", "line-cap": "round" },
    paint: { "line-color": "#e0b95d", "line-width": 4, "line-opacity": 0.8 },
  });
}

export default function GameMap({
  routeData,
  userLocation,
  selectedHole,
  playedHoles,
  onSelect,
}: GameMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const pinsRef = useRef<Pin[]>([]);

  useEffect(() => {
    const { pubs, route } = routeData;
    if (!mapContainer.current || pubs.length === 0) return;

    const map = (mapRef.current ??= createRouteMap(
      mapContainer.current,
      pubs[0],
    ));

    const pins = pubs.map((pub) => pubPin(pub, onSelect));
    pinsRef.current = pins;
    const markers = pubs.map((pub, index) =>
      new maplibregl.Marker({ element: pins[index].element }).setLngLat([
        pub.longitude,
        pub.latitude,
      ]),
    );
    if (userLocation) markers.push(userMarker(userLocation));
    markers.forEach((marker) => marker.addTo(map));

    if (route) map.on("load", () => drawRoute(map, route));

    const bounds = new maplibregl.LngLatBounds();
    pubs.forEach((pub) => bounds.extend([pub.longitude, pub.latitude]));
    if (userLocation) bounds.extend(userLocation);
    map.fitBounds(bounds, { padding: MAP_PADDING, maxZoom: 16 });

    return () => {
      markers.forEach((marker) => marker.remove());
    };
  }, [routeData, userLocation, onSelect]);

  useEffect(() => {
    for (const { hole, element } of pinsRef.current) {
      element.setAttribute("aria-pressed", String(hole === selectedHole));
      element.setAttribute(
        "data-played",
        String(playedHoles?.includes(hole) ?? false),
      );
    }
  }, [routeData, userLocation, selectedHole, playedHoles]);

  useEffect(() => {
    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  return <div ref={mapContainer} className="w-full h-full" />;
}
