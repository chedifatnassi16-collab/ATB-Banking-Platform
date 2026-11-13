import { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { fetchDepositBreakdown, fetchStats } from '../api/client';

const PIE_COLORS = ['#00304D', '#A52834', '#E6DBB9'];

export default function Dashboard() {
  const [stats, setStats] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([fetchStats(), fetchDepositBreakdown(2025)])
      .then(([statsData, depositData]) => {
        setStats(statsData);
        setDeposits(depositData);
      })
      .catch(() => setError('Impossible de charger les indicateurs.'))
      .finally(() => setLoading(false));
  }, []);

  const latest = stats[stats.length - 1];

  const trendData = useMemo(
    () =>
      stats.map((row) => ({
        year: row.year,
        Dépôts: Number(row.deposits_mdt),
        Crédits: Number(row.loans_mdt),
        Actifs: Number(row.total_assets_mdt),
      })),
    [stats]
  );

  const revenueData = useMemo(
    () =>
      stats.map((row) => ({
        year: row.year,
        'Produit net': Number(row.revenue_mdt),
        'Résultat net': Number(row.net_result_mdt),
      })),
    [stats]
  );

  const pieData = useMemo(
    () =>
      deposits.map((d) => ({
        name: d.category,
        value: Number(d.amount_mdt),
      })),
    [deposits]
  );

  return (
    <section className="section page-banner">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Tableau de bord</span>
          <h1>Indicateurs ATB</h1>
          <p>
            Évolution des dépôts, crédits, revenus et structure des dépôts clients (données
            illustratives basées sur des publications publiques).
          </p>
        </div>

        {loading && <div className="loading">Chargement des graphiques…</div>}
        {error && <div className="error-state">{error}</div>}

        {!loading && !error && latest && (
          <>
            <div className="kpi-row">
              <div className="kpi">
                <strong>{Number(latest.deposits_mdt).toLocaleString('fr-TN')} MDT</strong>
                <span>Dépôts clients {latest.year}</span>
              </div>
              <div className="kpi">
                <strong>{Number(latest.revenue_mdt).toLocaleString('fr-TN')} MDT</strong>
                <span>Chiffre d’affaires {latest.year}</span>
              </div>
              <div className="kpi">
                <strong>
                  {Number(latest.net_result_mdt).toLocaleString('fr-TN')} MDT
                </strong>
                <span>Résultat net {latest.year}</span>
              </div>
            </div>

            <div className="chart-grid">
              <div className="panel chart-box">
                <h3>Dépôts, crédits & actifs (MDT)</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={trendData}>
                    <defs>
                      <linearGradient id="depots" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00304D" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#00304D" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="credits" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#A52834" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#A52834" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#d7dee4" />
                    <XAxis dataKey="year" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="Dépôts"
                      stroke="#00304D"
                      fill="url(#depots)"
                      strokeWidth={2.5}
                    />
                    <Area
                      type="monotone"
                      dataKey="Crédits"
                      stroke="#A52834"
                      fill="url(#credits)"
                      strokeWidth={2.5}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="panel chart-box">
                <h3>Répartition des dépôts 2025</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={95}
                      paddingAngle={3}
                      label
                    >
                      {pieData.map((_, index) => (
                        <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `${value} MDT`} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="panel chart-box" style={{ marginTop: '1.25rem' }}>
              <h3>Produit & résultat net (MDT)</h3>
              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d7dee4" />
                  <XAxis dataKey="year" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Produit net" fill="#00304D" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="Résultat net" fill="#A52834" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
