import { useEffect, useMemo, useState } from 'react';
import { fetchBranches } from '../api/client';

export default function Branches() {
  const [branches, setBranches] = useState([]);
  const [region, setRegion] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    fetchBranches(region)
      .then(setBranches)
      .catch(() => setError('Impossible de charger les agences.'))
      .finally(() => setLoading(false));
  }, [region]);

  const regions = useMemo(() => {
    const set = new Set(branches.map((b) => b.region));
    return ['all', ...Array.from(set).sort()];
  }, [branches]);

  // Keep full region list even when filtered — load once for chips
  const [allRegions, setAllRegions] = useState(['all']);
  useEffect(() => {
    fetchBranches('all')
      .then((data) => {
        const unique = [...new Set(data.map((b) => b.region))].sort();
        setAllRegions(['all', ...unique]);
      })
      .catch(() => {});
  }, []);

  return (
    <section className="section page-banner">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Réseau</span>
          <h1>Agences ATB</h1>
          <p>Retrouvez une sélection d’agences à travers la Tunisie.</p>
        </div>

        <div className="filters">
          {(allRegions.length > 1 ? allRegions : regions).map((r) => (
            <button
              key={r}
              type="button"
              className={`chip ${region === r ? 'active' : ''}`}
              onClick={() => setRegion(r)}
            >
              {r === 'all' ? 'Toutes' : r}
            </button>
          ))}
        </div>

        {loading && <div className="loading">Chargement des agences…</div>}
        {error && <div className="error-state">{error}</div>}

        {!loading && !error && (
          <div className="branch-grid panel" style={{ padding: 0, overflow: 'hidden' }}>
            {branches.map((branch) => (
              <article key={branch.id} className="branch-item">
                <h3>{branch.name}</h3>
                <p>{branch.address}</p>
                <div className="branch-meta">
                  <span>{branch.city}</span>
                  <span>{branch.region}</span>
                  <span>{branch.phone}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
