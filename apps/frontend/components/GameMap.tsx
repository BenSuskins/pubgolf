"use client";

import { createPubMap } from "@/lib/pubMap";
import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { PubLocation, RouteData, RouteGeometry } from "@/lib/types";

interface GameMapProps {
  routeData: RouteData;
  userLocation?: [number, number];
}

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

function pubDetail(pub: PubLocation): HTMLElement {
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
  return detail;
}

function pubMarker(pub: PubLocation): maplibregl.Marker {
  const pin = document.createElement("div");
  pin.className = "pub-pin";
  pin.textContent = String(pub.hole);
  pin.setAttribute("aria-label", "Hole " + pub.hole + " · " + pub.name);

  const popup = new maplibregl.Popup({
    offset: 25,
    className: "dark-popup",
  }).setDOMContent(pubDetail(pub));

  return new maplibregl.Marker({ element: pin })
    .setLngLat([pub.longitude, pub.latitude])
    .setPopup(popup);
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

export default function GameMap({ routeData, userLocation }: GameMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    const { pubs, route } = routeData;
    if (!mapContainer.current || pubs.length === 0) return;

    const map = (mapRef.current ??= createRouteMap(
      mapContainer.current,
      pubs[0],
    ));

    const markers = pubs.map(pubMarker);
    if (userLocation) markers.push(userMarker(userLocation));
    markers.forEach((marker) => marker.addTo(map));

    if (route) map.on("load", () => drawRoute(map, route));

    const bounds = new maplibregl.LngLatBounds();
    pubs.forEach((pub) => bounds.extend([pub.longitude, pub.latitude]));
    if (userLocation) bounds.extend(userLocation);
    map.fitBounds(bounds, { padding: 80 });

    return () => {
      markers.forEach((marker) => marker.remove());
    };
  }, [routeData, userLocation]);

  useEffect(() => {
    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  return <div ref={mapContainer} className="w-full h-full" />;
}
