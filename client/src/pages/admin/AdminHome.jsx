import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { fetchAdminOverview } from '../../api/client';

export default function AdminHome() {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetchAdminOverview().then(setData);
  }, []);

  if (!data) return <div className="loading">Chargement admin…</div>;

  return (
    <>
      <h1 className="dash-title">Tableau de bord administrateur</h1>

      <div className="admin-kpis">
        <div className="admin-kpi">
          <strong>{data.clients_count}</strong>
          <span>Clients</span>
        </div>
        <div className="admin-kpi">
          <strong>{data.total_deposits.toFixed(0)} TND</strong>
          <span>Dépôts gérés</span>
        </div>
        <div className="admin-kpi">
          <strong>{data.transactions_count}</strong>
          <span>Opérations</span>
        </div>
        <div className="admin-kpi">
          <strong>{data.association_rules.length}</strong>
          <span>Règles d’association</span>
        </div>
      </div>

      <div className="admin-grid">
        <div className="panel-box">
          <h3>Activité par type d’opération</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.activity_by_type}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="type" tick={{ fontSize: 11 }} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#a52834" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="panel-box">
          <h3>Règles utiles (Lift &gt; 1)</h3>
          <table className="data-table">
            <thead>
              <tr>
                <th>Règle</th>
                <th>Conf.</th>
                <th>Lift</th>
              </tr>
            </thead>
            <tbody>
              {data.association_rules
                .filter((r) => r.lift > 1)
                .map((r) => (
                  <tr key={r.id}>
                    <td>{r.rule}</td>
                    <td>{r.confidence}%</td>
                    <td className="lift-good">{r.lift}</td>
                  </tr>
                ))}
            </tbody>
          </table>
          <p style={{ marginTop: '1rem' }}>
            <Link to="/admin/regles">Voir toutes les mesures →</Link>
          </p>
        </div>
      </div>
    </>
  );
}
