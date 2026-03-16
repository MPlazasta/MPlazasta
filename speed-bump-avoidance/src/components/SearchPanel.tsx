import { useState, useRef, useEffect } from 'react';
import { geocode, type GeocodingResult } from '../services/geocoding';

interface Props {
  label: string;
  placeholder: string;
  icon: string;
  onSelect: (result: GeocodingResult) => void;
}

export default function SearchPanel({ label, placeholder, icon, onSelect }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodingResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState('');
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  const handleChange = (v: string) => {
    setQuery(v);
    setSelected('');
    clearTimeout(timerRef.current);
    if (v.length < 3) {
      setResults([]);
      return;
    }
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const r = await geocode(v);
        setResults(r);
      } finally {
        setLoading(false);
      }
    }, 400);
  };

  const handleSelect = (r: GeocodingResult) => {
    setSelected(r.displayName.split(',')[0]);
    setQuery(r.displayName.split(',')[0]);
    setResults([]);
    onSelect(r);
  };

  useEffect(() => () => clearTimeout(timerRef.current), []);

  return (
    <div className="search-field">
      <label>
        <span className="search-icon">{icon}</span>
        {label}
      </label>
      <div className="input-wrapper">
        <input
          type="text"
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
        />
        {loading && <span className="spinner" />}
      </div>
      {results.length > 0 && !selected && (
        <ul className="suggestions">
          {results.map((r) => (
            <li key={r.lat + r.lon} onClick={() => handleSelect(r)}>
              <span className="suggestion-icon">📍</span>
              <span>{r.displayName}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
