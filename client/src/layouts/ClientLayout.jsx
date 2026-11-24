import { useEffect, useState } from 'react';
import { NavLink, Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchClientAccounts, fetchClientRequests } from '../api/client';
import { Modal } from '../components/Requests';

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
    to: '/client/demandes',
    label: 'Mes demandes',
    badge: 'pending',
    ico: (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="M9 4.5h6M9 10h6M9 14h6M9 18h3" />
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
  const { user, loading, logout, switchAccount } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [accounts, setAccounts] = useState([]);
  const [activeAccountId, setActiveAccountId] = useState(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [switchOpen, setSwitchOpen] = useState(false);
  const [target, setTarget] = useState(null);
  const [switching, setSwitching] = useState(false);

  const isClient = user?.role === 'client';

  // Comptes du client et nombre de demandes en attente (rafraîchis à chaque page).
  useEffect(() => {
    if (!isClient) return;
    fetchClientAccounts()
      .then((d) => {
        setAccounts(d.accounts || []);
        setActiveAccountId(d.active_account_id);
      })
      .catch(() => {});
    fetchClientRequests()
      .then((d) =>
        setPendingCount(
          [...d.card_requests, ...d.account_requests, ...d.transfer_requests].filter(
            (r) => r.status === 'en_attente'
          ).length
        )
      )
      .catch(() => {});
  }, [isClient, location.pathname]);

  if (loading) return <div className="loading">Chargement…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'client') return <Navigate to="/admin" replace />;

  const activeAccount = accounts.find((a) => a.id === activeAccountId);

  const confirmSwitch = async () => {
    if (!target) return;
    setSwitching(true);
    await switchAccount(target);
    navigate('/login', { replace: true });
  };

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
              {l.badge === 'pending' && pendingCount > 0 && <span className="rq-count">{pendingCount}</span>}
            </NavLink>
          ))}
        </nav>

        {accounts.length > 1 && activeAccount && (
          <div className="rq-account-switch">
            <small>Compte actif</small>
            <strong>
              {activeAccount.account_type} · {activeAccount.account_number}
            </strong>
            <button
              type="button"
              onClick={() => {
                setTarget(accounts.find((a) => a.id !== activeAccountId) || null);
                setSwitchOpen(true);
              }}
            >
              Changer de compte
            </button>
          </div>
        )}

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

      {switchOpen && (
        <Modal
          title="Changer de compte"
          onClose={() => !switching && setSwitchOpen(false)}
          footer={
            <>
              <button className="btn-atb ghost" type="button" disabled={switching} onClick={() => setSwitchOpen(false)}>
                Annuler
              </button>
              <button className="btn-atb" type="button" disabled={switching || !target} onClick={confirmSwitch}>
                {switching ? 'Déconnexion…' : 'Confirmer et me reconnecter'}
              </button>
            </>
          }
        >
          <p className="rq-note">Choisissez le compte auquel accéder :</p>
          {accounts.map((a) => {
            const current = a.id === activeAccountId;
            return (
              <label
                key={a.id}
                className={`rq-account-option ${target?.id === a.id ? 'selected' : ''} ${current ? 'disabled' : ''}`}
              >
                <input
                  type="radio"
                  name="switch-account"
                  disabled={current}
                  checked={target?.id === a.id}
                  onChange={() => setTarget(a)}
                />
                <span>
                  <strong>{a.account_type}</strong> · {a.account_number}
                  {current && ' (compte actuel)'}
                </span>
              </label>
            );
          })}
          <div className="rq-banner">
            Pour votre sécurité, votre session va être fermée. Reconnectez-vous avec vos identifiants
            habituels : vous arriverez directement sur le compte choisi.
          </div>
        </Modal>
      )}
    </div>
  );
}
