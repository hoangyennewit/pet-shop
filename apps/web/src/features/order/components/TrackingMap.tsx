"use client";

import "leaflet/dist/leaflet.css";
import type { GeoPointDto } from "@pet-shop/shared";
import type * as Leaflet from "leaflet";
import { useEffect, useRef, useState } from "react";

type Props = {
  courier: GeoPointDto | null;
  destination: GeoPointDto | null;
  /** Các vị trí đã đi qua (cũ → mới). */
  trail?: GeoPointDto[];
  className?: string;
};

function markerIcon(L: typeof Leaflet, emoji: string, bg: string) {
  return L.divIcon({
    className: "pj-marker",
    html: `<div style="width:36px;height:36px;border-radius:9999px;background:${bg};border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-size:18px">${emoji}</div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -18],
  });
}

function popupText(title: string, label: string) {
  const el = document.createElement("div");
  const b = document.createElement("strong");
  b.textContent = title;
  el.append(b, document.createElement("br"), document.createTextNode(label));
  return el;
}

/** Bản đồ Leaflet + OpenStreetMap; leaflet chỉ được nạp ở client. */
export function TrackingMap({ courier, destination, trail = [], className = "h-72" }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [ctx, setCtx] = useState<{ L: typeof Leaflet; map: Leaflet.Map; layer: Leaflet.LayerGroup } | null>(null);
  const fitted = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let map: Leaflet.Map | null = null;
    import("leaflet").then((mod) => {
      const L = (mod.default ?? mod) as typeof Leaflet;
      if (cancelled || !host.current) return;
      map = L.map(host.current, { scrollWheelZoom: false }).setView([10.78, 106.7], 12);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      setCtx({ L, map, layer: L.layerGroup().addTo(map) });
    });
    return () => {
      cancelled = true;
      map?.remove();
      setCtx(null);
      fitted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!ctx) return;
    const { L, map, layer } = ctx;
    layer.clearLayers();
    const pts: Leaflet.LatLngExpression[] = [];
    if (destination) {
      const p: Leaflet.LatLngTuple = [destination.lat, destination.lng];
      L.marker(p, { icon: markerIcon(L, "🏠", "#10b981") }).bindPopup(popupText("Điểm giao", destination.label)).addTo(layer);
      pts.push(p);
    }
    if (courier) {
      const p: Leaflet.LatLngTuple = [courier.lat, courier.lng];
      const path: Leaflet.LatLngTuple[] = trail.map((t) => [t.lat, t.lng]);
      if (path.length > 1) L.polyline(path, { color: "#ff6f0a", weight: 4, opacity: 0.85 }).addTo(layer);
      if (destination) L.polyline([p, [destination.lat, destination.lng]], { color: "#ff6f0a", weight: 3, dashArray: "6 8", opacity: 0.7 }).addTo(layer);
      L.marker(p, { icon: markerIcon(L, "🛵", "#ff6f0a"), zIndexOffset: 1000 }).bindPopup(popupText("Vị trí hiện tại", courier.label)).addTo(layer);
      pts.push(p);
    }
    if (pts.length === 1) map.setView(pts[0], 14);
    else if (pts.length > 1 && !fitted.current) map.fitBounds(L.latLngBounds(pts), { padding: [40, 40] });
    fitted.current = pts.length > 0;
  }, [ctx, courier, destination, trail]);

  return <div ref={host} role="region" aria-label="Bản đồ theo dõi đơn hàng" className={`w-full overflow-hidden rounded-xl border border-neutral-200 ${className}`} />;
}
