import { formatDistance, formatDuration } from '../services/routing';

interface Props {
  label: string;
  badge: string;
  badgeColor: string;
  distance: number;
  duration: number;
  bumpCount: number;
  isActive: boolean;
  onClick: () => void;
}

export default function RouteCard({
  label,
  badge,
  badgeColor,
  distance,
  duration,
  bumpCount,
  isActive,
  onClick,
}: Props) {
  return (
    <button
      className={`route-card ${isActive ? 'active' : ''}`}
      onClick={onClick}
      style={{ borderColor: isActive ? badgeColor : 'transparent' }}
    >
      <div className="route-card-header">
        <span className="route-label">{label}</span>
        <span className="route-badge" style={{ background: badgeColor }}>
          {badge}
        </span>
      </div>

      <div className="route-stats">
        <div className="stat">
          <span className="stat-icon">📏</span>
          <span className="stat-value">{formatDistance(distance)}</span>
          <span className="stat-label">Distance</span>
        </div>
        <div className="stat">
          <span className="stat-icon">⏱</span>
          <span className="stat-value">{formatDuration(duration)}</span>
          <span className="stat-label">Durée</span>
        </div>
        <div className={`stat ${bumpCount === 0 ? 'clean' : 'bumpy'}`}>
          <span className="stat-icon">{bumpCount === 0 ? '✅' : '⚠️'}</span>
          <span className="stat-value">{bumpCount}</span>
          <span className="stat-label">Ralentisseurs</span>
        </div>
      </div>

      {bumpCount === 0 && (
        <div className="clean-badge">
          <span>🏎️ Trajet hypercar — aucun obstacle au sol</span>
        </div>
      )}
    </button>
  );
}
