export interface RouteStep {
  instruction: string;
  distance: number;
  duration: number;
}

export interface Route {
  coordinates: [number, number][]; // [lat, lon]
  distance: number; // metres
  duration: number; // seconds
  steps: RouteStep[];
}

export interface RoutingResult {
  shortest: Route;
  alternative: Route | null;
}

const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving';

export async function getRoutes(
  origin: { lat: number; lon: number },
  destination: { lat: number; lon: number }
): Promise<RoutingResult> {
  const coords = `${origin.lon},${origin.lat};${destination.lon},${destination.lat}`;
  const url = `${OSRM_BASE}/${coords}?alternatives=true&overview=full&geometries=geojson&steps=true`;

  const res = await fetch(url);
  if (!res.ok) throw new Error('Routing request failed');

  const data = await res.json();
  if (data.code !== 'Ok' || !data.routes?.length) {
    throw new Error('No route found');
  }

  const parseRoute = (r: OsrmRoute): Route => ({
    coordinates: r.geometry.coordinates.map(([lon, lat]: [number, number]) => [lat, lon]),
    distance: r.distance,
    duration: r.duration,
    steps: r.legs.flatMap((leg: OsrmLeg) =>
      leg.steps.map((step: OsrmStep) => ({
        instruction: step.maneuver?.instruction ?? step.name ?? '',
        distance: step.distance,
        duration: step.duration,
      }))
    ),
  });

  return {
    shortest: parseRoute(data.routes[0]),
    alternative: data.routes[1] ? parseRoute(data.routes[1]) : null,
  };
}

export function formatDistance(metres: number): string {
  if (metres < 1000) return `${Math.round(metres)} m`;
  return `${(metres / 1000).toFixed(1)} km`;
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}min`;
  return `${m} min`;
}

// OSRM response types
interface OsrmRoute {
  distance: number;
  duration: number;
  geometry: { coordinates: [number, number][] };
  legs: OsrmLeg[];
}
interface OsrmLeg {
  steps: OsrmStep[];
}
interface OsrmStep {
  name: string;
  distance: number;
  duration: number;
  maneuver?: { instruction?: string };
}
