export interface SpeedBump {
  id: number;
  lat: number;
  lon: number;
  type: 'speed_bump' | 'speed_table' | 'chicane' | 'rumble_strip';
}

const OVERPASS_API = 'https://overpass-api.de/api/interpreter';

/**
 * Fetch all speed bumps within a bounding box derived from route coordinates.
 */
export async function fetchSpeedBumpsAlongRoute(
  coords: [number, number][]
): Promise<SpeedBump[]> {
  if (!coords.length) return [];

  const lats = coords.map(([lat]) => lat);
  const lons = coords.map(([, lon]) => lon);
  const padding = 0.003; // ~300m padding
  const bbox = [
    Math.min(...lats) - padding,
    Math.min(...lons) - padding,
    Math.max(...lats) + padding,
    Math.max(...lons) + padding,
  ].join(',');

  const query = `
[out:json][timeout:15];
(
  node["traffic_calming"~"bump|table|chicane|rumble_strip"](${bbox});
  node["highway"="speed_bump"](${bbox});
  way["traffic_calming"~"bump|table|chicane|rumble_strip"](${bbox});
);
out center;`;

  const res = await fetch(OVERPASS_API, {
    method: 'POST',
    body: `data=${encodeURIComponent(query)}`,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });

  if (!res.ok) return [];

  const data = await res.json();
  const bumps: SpeedBump[] = [];

  for (const el of data.elements ?? []) {
    const lat = el.type === 'node' ? el.lat : el.center?.lat;
    const lon = el.type === 'node' ? el.lon : el.center?.lon;
    if (lat == null || lon == null) continue;

    const calming = el.tags?.traffic_calming ?? el.tags?.highway ?? 'speed_bump';
    bumps.push({
      id: el.id,
      lat,
      lon,
      type: calming as SpeedBump['type'],
    });
  }

  return bumps;
}

/**
 * Count how many speed bumps are within ~50m of a route polyline.
 */
export function countBumpsOnRoute(
  bumps: SpeedBump[],
  routeCoords: [number, number][]
): number {
  const THRESHOLD = 0.0005; // ~50m in degrees
  return bumps.filter((bump) =>
    routeCoords.some(
      ([lat, lon]) =>
        Math.abs(bump.lat - lat) < THRESHOLD && Math.abs(bump.lon - lon) < THRESHOLD
    )
  ).length;
}
