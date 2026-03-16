import { useState, useCallback } from 'react';
import MapView from './components/MapView';
import SearchPanel from './components/SearchPanel';
import RouteCard from './components/RouteCard';
import { getRoutes, type Route } from './services/routing';
import { fetchSpeedBumpsAlongRoute, countBumpsOnRoute, type SpeedBump } from './services/speedBumps';
import type { GeocodingResult } from './services/geocoding';

interface Point {
  lat: number;
  lon: number;
  name: string;
}

type Status = 'idle' | 'loading' | 'success' | 'error';

export default function App() {
  const [origin, setOrigin] = useState<Point | null>(null);
  const [destination, setDestination] = useState<Point | null>(null);
  const [shortestRoute, setShortestRoute] = useState<Route | null>(null);
  const [altRoute, setAltRoute] = useState<Route | null>(null);
  const [speedBumps, setSpeedBumps] = useState<SpeedBump[]>([]);
  const [shortestBumps, setShortestBumps] = useState(0);
  const [altBumps, setAltBumps] = useState(0);
  const [activeRouteIndex, setActiveRouteIndex] = useState<0 | 1>(0);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');

  const handleSearch = useCallback(async () => {
    if (!origin || !destination) return;
    setStatus('loading');
    setError('');
    setSpeedBumps([]);
    setShortestRoute(null);
    setAltRoute(null);

    try {
      const routes = await getRoutes(origin, destination);
      setShortestRoute(routes.shortest);
      setAltRoute(routes.alternative);

      // Merge coords from both routes to fetch speed bumps in one call
      const allCoords = [
        ...routes.shortest.coordinates,
        ...(routes.alternative?.coordinates ?? []),
      ];
      const bumps = await fetchSpeedBumpsAlongRoute(allCoords);
      setSpeedBumps(bumps);

      const s = countBumpsOnRoute(bumps, routes.shortest.coordinates);
      const a = routes.alternative ? countBumpsOnRoute(bumps, routes.alternative.coordinates) : 0;
      setShortestBumps(s);
      setAltBumps(a);

      // Auto-select the cleaner route
      if (routes.alternative && a < s) {
        setActiveRouteIndex(1);
      } else {
        setActiveRouteIndex(0);
      }

      setStatus('success');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Une erreur est survenue');
      setStatus('error');
    }
  }, [origin, destination]);

  const handleOriginSelect = (r: GeocodingResult) =>
    setOrigin({ lat: r.lat, lon: r.lon, name: r.displayName.split(',')[0] });

  const handleDestinationSelect = (r: GeocodingResult) =>
    setDestination({ lat: r.lat, lon: r.lon, name: r.displayName.split(',')[0] });

  return (
    <div className="app">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <span className="logo">🏎️</span>
          <div>
            <h1>HyperRoute</h1>
            <p>Navigation sans ralentisseurs</p>
          </div>
        </div>

        <div className="search-section">
          <SearchPanel
            label="Point de départ"
            placeholder="Adresse de départ..."
            icon="🔵"
            onSelect={handleOriginSelect}
          />
          <div className="route-connector" />
          <SearchPanel
            label="Destination"
            placeholder="Où voulez-vous aller ?"
            icon="📍"
            onSelect={handleDestinationSelect}
          />

          <button
            className="search-btn"
            onClick={handleSearch}
            disabled={!origin || !destination || status === 'loading'}
          >
            {status === 'loading' ? (
              <span className="btn-loading">
                <span className="spinner-white" /> Calcul en cours...
              </span>
            ) : (
              '🗺️ Trouver mon trajet'
            )}
          </button>

          {status === 'error' && (
            <div className="error-box">⚠️ {error}</div>
          )}
        </div>

        {status === 'success' && shortestRoute && (
          <div className="results-section">
            <div className="results-header">
              <span>Trajets disponibles</span>
              <span className="bump-total">
                {speedBumps.length} ralentisseur{speedBumps.length !== 1 ? 's' : ''} détecté{speedBumps.length !== 1 ? 's' : ''}
              </span>
            </div>

            <RouteCard
              label="Trajet le plus court"
              badge="RAPIDE"
              badgeColor="#00e5ff"
              distance={shortestRoute.distance}
              duration={shortestRoute.duration}
              bumpCount={shortestBumps}
              isActive={activeRouteIndex === 0}
              onClick={() => setActiveRouteIndex(0)}
            />

            {altRoute ? (
              <RouteCard
                label="Trajet alternatif"
                badge={altBumps < shortestBumps ? 'RECOMMANDÉ' : 'ALT.'}
                badgeColor={altBumps < shortestBumps ? '#b8860b' : '#888'}
                distance={altRoute.distance}
                duration={altRoute.duration}
                bumpCount={altBumps}
                isActive={activeRouteIndex === 1}
                onClick={() => setActiveRouteIndex(1)}
              />
            ) : (
              <div className="no-alt">
                Aucun trajet alternatif disponible pour ce parcours.
              </div>
            )}

            {(shortestBumps === 0 || altBumps === 0) && (
              <div className="hypercar-tip">
                <span>🏆</span>
                <span>Un trajet sans dos d'âne est disponible — idéal pour votre hypercar !</span>
              </div>
            )}

            {shortestBumps > 0 && altBumps > 0 && (
              <div className="all-bumpy-tip">
                <span>⚠️</span>
                <span>
                  Les deux trajets comportent des ralentisseurs. Choisissez le trajet avec le moins d'obstacles.
                </span>
              </div>
            )}
          </div>
        )}

        <footer className="sidebar-footer">
          Données: OpenStreetMap · OSRM · Overpass API
        </footer>
      </aside>

      {/* Map */}
      <main className="map-container">
        <MapView
          origin={origin}
          destination={destination}
          shortestRoute={shortestRoute}
          alternativeRoute={altRoute}
          speedBumps={speedBumps}
          activeRouteIndex={activeRouteIndex}
        />

        {status === 'idle' && (
          <div className="map-overlay">
            <div className="map-overlay-content">
              <span className="overlay-icon">🏎️</span>
              <h2>Protégez votre hypercar</h2>
              <p>
                Entrez votre destination pour obtenir le trajet le plus court
                <br />et une alternative sans dos d'âne ni ralentisseurs.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
