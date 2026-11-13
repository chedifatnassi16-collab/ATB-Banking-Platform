import { useState } from 'react';
import { NavLink, Outlet, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const links = [
  {
    to: '/client',
    end: true,
    label: 'Accueil',
    ico: (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M3 11.5 12 4l9 7.5" />
        <path d="M6.5 10.5V20h11V10.5" />
      </svg>
    ),
  },
  {
    to: '/client/compte',
    label: 'Gestion de compte',
    ico: (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="8" r="3.2" />
        <path d="M5 19c1.8-3.2 4-4.8 7-4.8s5.2 1.6 7 4.8" />
      </svg>
    ),
  },
  {
    to: '/client/carte',
    label: 'Carte bancaire',
    ico: (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="6" width="18" height="12" rx="2.5" />
        <path d="M3 10h18" />
      </svg>
    ),
  },
  {
    to: '/client/virements',
    label: 'Virements',
    ico: (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M7 7h11l-2.5-2.5M17 17H6l2.5 2.5" />
        <path d="M18 7v4M6 13v4" />
      </svg>
    ),
  },
  {
    to: '/client/prets',
    label: 'Prêts',
    ico: (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 3v18" />
        <path d="M8 7.5c0-1.7 1.8-3 4-3s4 1.3 4 3-1.8 3-4 3-4 1.3-4 3 1.8 3 4 3 4-1.3 4-3" />
      </svg>
    ),
  },
  {
    to: '/client/notifications',
    label: 'Notifications',
    ico: (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M6 16h12l-1.2-1.2V10a4.8 4.8 0 1 0-9.6 0v4.8L6 16Z" />
        <path d="M10 18a2 2 0 0 0 4 0" />
      </svg>
    ),
  },
  {
    to: '/client/profil',
    label: 'Profil',
    ico: (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a7.7 7.7 0 0 0 .1-6l-2.1.6a5.1 5.1 0 0 0-2.1-2.1l.6-2.1a7.7 7.7 0 0 0-6-.1l.6 2.1a5.1 5.1 0 0 0-2.1 2.1L5.5 9a7.7 7.7 0 0 0-.1 6l2.1-.6a5.1 5.1 0 0 0 2.1 2.1l-.6 2.1a7.7 7.7 0 0 0 6 .1l-.6-2.1a5.1 5.1 0 0 0 2.1-2.1l2.1.6Z" />
      </svg>
    ),
  },
];

export default function ClientLayout() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  if (loading) return <div className="loading">Chargement…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'client') return <Navigate to="/admin" replace />;

  return (
    <div className={`client-shell ${open ? 'nav-open' : ''}`}>
      <aside className="client-sidebar">
        <div className="client-brand">
          <img src="/atb-logo.png" alt="ATB" />
          <div>
            <strong>Espace Client</strong>
            <span>{user.full_name}</span>
          </div>
        </div>

        <nav className="client-nav">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              onClick={() => setOpen(false)}
            >
              <span className="nav-ico">{l.ico}</span>
              <span>{l.label}</span>
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          className="client-logout"
          onClick={() => {
            logout();
            navigate('/login');
          }}
        >
          Déconnexion
        </button>
      </aside>

      {open && <button type="button" className="client-backdrop" aria-label="Fermer" onClick={() => setOpen(false)} />}

      <div className="client-content">
        <header className="client-topbar">
          <button type="button" className="client-menu-btn" onClick={() => setOpen((v) => !v)}>
            Menu
          </button>
          <div>
            <p className="topbar-kicker">Arab Tunisian Bank</p>
            <h2>Bonjour, {user.full_name.split(' ')[0]}</h2>
          </div>
          <div className="topbar-badge">Client</div>
        </header>
        <main className="client-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
