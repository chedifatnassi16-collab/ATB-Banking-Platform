import { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import { fetchAdminRules } from '../../api/client';

export default function AdminRules() {
  const [data, setData] = useState(null);
  const [minSupport, setMinSupport] = useState(30);
  const [minConfidence, setMinConfidence] = useState(70);

  useEffect(() => {
    fetchAdminRules().then(setData);
  }, []);

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.rules.filter(
      (r) => r.support >= minSupport && r.confidence >= minConfidence
    );
  }, [data, minSupport, minConfidence]);

  if (!data) return <div className="loading">Chargement des règles…</div>;

  return (
    <>
      <h1 className="dash-title">Mesures des règles</h1>

      <div className="legend-row">
        {Object.entries(data.legend).map(([k, v]) => (
          <span key={k} className="legend-pill">
            {k} = {v}
          </span>
        ))}
      </div>

      <div className="filters" style={{ marginBottom: '1rem' }}>
        <label className="muted">
          Support ≥{' '}
          <input
            type="number"
            value={minSupport}
            onChange={(e) => setMinSupport(Number(e.target.value))}
            style={{ width: 70, marginLeft: 6 }}
          />
          %
        </label>
        <label className="muted">
          Confiance ≥{' '}
          <input
            type="number"
            value={minConfidence}
            onChange={(e) => setMinConfidence(Number(e.target.value))}
            style={{ width: 70, marginLeft: 6 }}
          />
          %
        </label>
      </div>

      <div className="admin-grid">
        <div className="panel-box">
          <h3>Table des règles</h3>
          <table className="data-table">
            <thead>
              <tr>
                <th>Règle</th>
                <th>Support</th>
                <th>Confiance</th>
                <th>Lift</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td>{r.rule}</td>
                  <td>{r.support}%</td>
                  <td>{r.confidence}%</td>
                  <td className={r.lift >= 1 ? 'lift-good' : 'lift-bad'}>{r.lift}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted" style={{ marginTop: '0.8rem' }}>
            Affichage filtré : Support ≥ {minSupport}% et Confiance ≥ {minConfidence}%
          </p>
        </div>

        <div className="panel-box">
          <h3>Interprétation</h3>
          <ul className="interp-list">
            {data.interpretation.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="panel-box" style={{ marginTop: '1rem' }}>
        <h3>Support / Confiance / Lift</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data.rules}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="rule" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="support" fill="#00304d" name="Support %" />
            <Bar dataKey="confidence" fill="#a52834" name="Confiance %" />
            <Bar dataKey="lift" fill="#e6dbb9" name="Lift" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}
