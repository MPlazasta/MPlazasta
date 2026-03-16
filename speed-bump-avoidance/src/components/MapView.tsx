import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Route } from '../services/routing';
import type { SpeedBump } from '../services/speedBumps';

interface Props {
  origin: { lat: number; lon: number } | null;
  destination: { lat: number; lon: number } | null;
  shortestRoute: Route | null;
  alternativeRoute: Route | null;
  speedBumps: SpeedBump[];
  activeRouteIndex: 0 | 1;
}

const BUMP_ICON = L.divIcon({
  className: '',
  html: `<div style="
    width:20px;height:20px;border-radius:50%;
    background:#ff4444;border:2px solid #fff;
    display:flex;align-items:center;justify-content:center;
    font-size:10px;box-shadow:0 2px 6px rgba(0,0,0,0.6);">⚠</div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const ORIGIN_ICON = L.divIcon({
  className: '',
  html: `<div style="
    width:16px;height:16px;border-radius:50%;
    background:#00e5ff;border:2px solid #fff;
    box-shadow:0 2px 8px rgba(0,229,255,0.8);"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

const DEST_ICON = L.divIcon({
  className: '',
  html: `<div style="
    width:22px;height:32px;background:#b8860b;
    clip-path:polygon(50% 100%,0 40%,0 0,100% 0,100% 40%);
    border-radius:4px 4px 0 0;box-shadow:0 2px 8px rgba(184,134,11,0.8);
    display:flex;align-items:center;justify-content:center;
    color:#fff;font-size:14px;padding-top:2px;">📍</div>`,
  iconSize: [22, 32],
  iconAnchor: [11, 32],
});

export default function MapView({
  origin,
  destination,
  shortestRoute,
  alternativeRoute,
  speedBumps,
  activeRouteIndex,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<L.Layer[]>([]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    mapRef.current = L.map(containerRef.current, {
      center: [48.8566, 2.3522],
      zoom: 12,
      zoomControl: false,
    });

    L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      {
        attribution: '© OpenStreetMap © CARTO',
        maxZoom: 19,
      }
    ).addTo(mapRef.current);

    L.control.zoom({ position: 'bottomright' }).addTo(mapRef.current);
  }, []);

  // Redraw layers when data changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Clear previous layers
    layersRef.current.forEach((l) => map.removeLayer(l));
    layersRef.current = [];

    const add = (layer: L.Layer) => {
      layer.addTo(map);
      layersRef.current.push(layer);
    };

    const bounds: [number, number][] = [];

    // Alternative route (dimmed)
    if (alternativeRoute) {
      const isActive = activeRouteIndex === 1;
      add(
        L.polyline(alternativeRoute.coordinates, {
          color: isActive ? '#f0a500' : '#555',
          weight: isActive ? 6 : 4,
          opacity: isActive ? 0.95 : 0.5,
          dashArray: isActive ? undefined : '8 5',
        })
      );
      alternativeRoute.coordinates.forEach((c) => bounds.push(c));
    }

    // Shortest route
    if (shortestRoute) {
      const isActive = activeRouteIndex === 0;
      add(
        L.polyline(shortestRoute.coordinates, {
          color: isActive ? '#00e5ff' : '#444',
          weight: isActive ? 6 : 4,
          opacity: isActive ? 0.95 : 0.5,
          dashArray: isActive ? undefined : '8 5',
        })
      );
      shortestRoute.coordinates.forEach((c) => bounds.push(c));
    }

    // Speed bumps
    speedBumps.forEach((bump) => {
      const marker = L.marker([bump.lat, bump.lon], { icon: BUMP_ICON });
      marker.bindTooltip(`Ralentisseur — ${bump.type.replace('_', ' ')}`, {
        direction: 'top',
        className: 'bump-tooltip',
      });
      add(marker);
    });

    // Origin & destination markers
    if (origin) {
      add(L.marker([origin.lat, origin.lon], { icon: ORIGIN_ICON }).bindTooltip('Départ'));
      bounds.push([origin.lat, origin.lon]);
    }
    if (destination) {
      add(L.marker([destination.lat, destination.lon], { icon: DEST_ICON }).bindTooltip('Destination'));
      bounds.push([destination.lat, destination.lon]);
    }

    // Fit map to visible content
    if (bounds.length > 1) {
      map.fitBounds(bounds as L.LatLngBoundsExpression, { padding: [40, 40] });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 14);
    }
  }, [origin, destination, shortestRoute, alternativeRoute, speedBumps, activeRouteIndex]);

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />;
}
