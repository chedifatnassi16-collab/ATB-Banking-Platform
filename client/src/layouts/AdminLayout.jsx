import { useEffect, useState } from 'react';
import { NavLink, Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchAdminRequestCounts } from '../api/client';
import '../styles/requests.css';

const links = [
  { to: '/admin', end: true, label: 'Vue d’ensemble', ico: '⌂' },
  { to: '/admin/demandes', label: 'Demandes', ico: '📥', badge: true },
  { to: '/admin/clients', label: 'Utilisateurs', ico: '👥' },
  { to: '/admin/regles', label: 'Règles d’asso.', ico: '📊' },
  { to: '/admin/stats', label: 'Graphiques', ico: '📈' },
];

export default function AdminLayout() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [pending, setPending] = useState(0);
  const isAdmin = user?.role === 'admin';

  // Nombre de demandes en attente (rafraîchi à chaque page et toutes les 30 s).
  useEffect(() => {
    if (!isAdmin) return undefined;
    const refresh = () =>
      fetchAdminRequestCounts()
        .then((c) => setPending(c.total))
        .catch(() => {});
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => clearInterval(timer);
  }, [isAdmin, location.pathname]);

  if (loading) return <div className="loading">Chargement…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/client" replace />;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <img src="/atb-logo.png" alt="ATB" className="atb-logo atb-logo--sidebar" />
          <div>
            <strong>Espace Admin</strong>
            <span>{user.full_name}</span>
          </div>
        </div>
        <nav className="side-nav">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end}>
              <span className="ico">{l.ico}</span>
              {l.label}
              {l.badge && pending > 0 && <span className="rq-count">{pending}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button
            type="button"
            className="logout-btn"
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            Déconnexion
          </button>
        </div>
      </aside>
      <div className="dash-main">
        <Outlet />
      </div>
    </div>
  );
}
