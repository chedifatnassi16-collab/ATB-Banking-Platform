import { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { fetchAdminOverview, fetchStats } from '../../api/client';

const COLORS = ['#a52834', '#00304d', '#5a6b76', '#e6dbb9', '#7a1d27'];

export default function AdminStats() {
  const [admin, setAdmin] = useState(null);
  const [bankStats, setBankStats] = useState([]);

  useEffect(() => {
    Promise.all([fetchAdminOverview(), fetchStats()]).then(([a, s]) => {
      setAdmin(a);
      setBankStats(s);
    });
  }, []);

  if (!admin) return <div className="loading">Chargement…</div>;

  return (
    <>
      <h1 className="dash-title">Graphiques & indicateurs</h1>

      <div className="admin-grid">
        <div className="panel-box">
          <h3>Opérations mensuelles</h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={admin.monthly_ops}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="virements" stroke="#00304d" strokeWidth={2} />
              <Line type="monotone" dataKey="factures" stroke="#a52834" strokeWidth={2} />
              <Line type="monotone" dataKey="recharges" stroke="#7a1d27" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="panel-box">
          <h3>Répartition d’activité</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={admin.activity_by_type}
                dataKey="count"
                nameKey="type"
                cx="50%"
                cy="50%"
                outerRadius={90}
                label
              >
                {admin.activity_by_type.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="panel-box" style={{ marginTop: '1rem' }}>
        <h3>Indicateurs banque ATB (MDT)</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={bankStats}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="year" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="deposits_mdt" name="Dépôts" stroke="#00304d" />
            <Line type="monotone" dataKey="loans_mdt" name="Crédits" stroke="#a52834" />
            <Line type="monotone" dataKey="revenue_mdt" name="Revenus" stroke="#5a6b76" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}
