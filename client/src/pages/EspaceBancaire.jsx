import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { fetchBankInfo } from '../api/client';
import { getPendingAccount, useAuth } from '../context/AuthContext';
import './EspaceBancaire.css';

// Formulaires Connexion / Inscription repris tels quels de l'ancien bloc
// « Espace bancaire » de la page d'accueil (mêmes champs, même logique
// AuthContext), désormais présentés sur une page dédiée avec onglets.

const emptyRegister = {
  full_name: '',
  email: '',
  password: '',
  phone: '',
  city: 'Tunis',
  account_type: 'Compte Courant',
  card_number: '',
  card_expiry: '',
  card_type: 'Carte ATB Classic',
};

const TABS = [
  { id: 'login', label: 'Connexion' },
  { id: 'register', label: 'Inscription' },
];

export default function EspaceBancaire() {
  const { login, register, user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [info, setInfo] = useState(null);
  const [tab, setTab] = useState(
    searchParams.get('tab') === 'register' ? 'register' : 'login'
  );
  const [loginForm, setLoginForm] = useState({
    email: 'amine.client.atb@gmail.com',
    password: 'Client@2026',
  });
  const [regForm, setRegForm] = useState(emptyRegister);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchBankInfo()
      .then(setInfo)
      .catch(() => {
        setInfo({
          shortName: 'ATB',
          network: 'Plus de 100 agences et plus de 1 600 collaborateurs.',
        });
      });
  }, []);

  const close = () => navigate('/');

  // Échap ferme l'espace et ramène à l'accueil.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') navigate('/');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  const switchTab = (next) => {
    setTab(next);
    setError('');
    setSearchParams(next === 'register' ? { tab: 'register' } : {}, { replace: true });
  };

  const goAfterAuth = (u) => {
    navigate(u.role === 'admin' ? '/admin' : '/client');
  };

  const onLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const u = await login(loginForm.email, loginForm.password);
      goAfterAuth(u);
    } catch {
      setError('Identifiants incorrects.');
    } finally {
      setBusy(false);
    }
  };

  const onRegister = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const u = await register(regForm);
      goAfterAuth(u);
    } catch (err) {
      setError(err.response?.data?.error || 'Inscription impossible.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="eb">
      {/* ===== Panneau ATB ===== */}
      <aside className="eb-brand">
        <div className="eb-brand-inner">
          <Link to="/" className="eb-brand-logo">
            <img src="/atb-logo.png" alt="ATB — البنك العربي لتونس" className="atb-logo" />
          </Link>

          <div>
            <span className="eb-eyebrow">Espace bancaire</span>
            <h2 className="eb-brand-title">Pourquoi ouvrir un compte ATB ?</h2>
            <ul className="eb-timeline">
              <li>
                <time>Digital</time>
                <div>ATB Mobile, ATB Connect et paiements en ligne.</div>
              </li>
              <li>
                <time>Crédits</time>
                <div>Sakan, Mounassib et crédit personnel avec Assistant Prêts.</div>
              </li>
              <li>
                <time>Réseau</time>
                <div>{info?.network || 'Plus de 100 agences en Tunisie.'}</div>
              </li>
              <li>
                <time>Sécurité</time>
                <div>Espace client sécurisé pour suivre solde, carte et virements.</div>
              </li>
            </ul>
          </div>
        </div>
      </aside>

      {/* ===== Formulaires ===== */}
      <main className="eb-main">
        <div className="eb-topbar">
          <Link to="/" className="eb-back">
            ← Retour à l&apos;accueil
          </Link>
          <button
            type="button"
            className="eb-close"
            onClick={close}
            aria-label="Fermer et revenir à l'accueil"
          >
            ✕
          </button>
        </div>

        <div className="eb-panel">
          <div className="eb-mobile-logo">
            <img src="/atb-logo.png" alt="ATB" className="atb-logo" />
          </div>

          <div className="section-head">
            <span className="eyebrow">Espace bancaire</span>
            <h2>Connexion ou création de compte</h2>
            <p>
              Connectez-vous, ou inscrivez-vous en renseignant vos informations et les
              détails de votre carte ATB.
            </p>
          </div>

          {!user && getPendingAccount() && (
            <div className="alert success" style={{ marginBottom: '1rem' }}>
              Changement de compte : reconnectez-vous pour accéder à votre{' '}
              <strong>
                {getPendingAccount().account_type} · {getPendingAccount().account_number}
              </strong>
              .
            </div>
          )}

          {user ? (
            <div>
              <p>
                Vous êtes connecté en tant que <strong>{user.full_name}</strong>.
              </p>
              <Link className="btn btn-dark" to={user.role === 'admin' ? '/admin' : '/client'}>
                Ouvrir mon espace
              </Link>
            </div>
          ) : (
            <>
              <div className={`eb-tabs is-${tab}`} role="tablist" aria-label="Espace bancaire">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.id}
                    className={tab === t.id ? 'active' : ''}
                    onClick={() => switchTab(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
                <span className="eb-tabs-indicator" aria-hidden="true" />
              </div>

              <div className="eb-form" key={tab}>
                {tab === 'login' ? (
                  <form className="form" onSubmit={onLogin}>
                    <label>
                      Email
                      <input
                        type="email"
                        value={loginForm.email}
                        onChange={(e) =>
                          setLoginForm((p) => ({ ...p, email: e.target.value }))
                        }
                        required
                      />
                    </label>
                    <label>
                      Mot de passe
                      <input
                        type="password"
                        value={loginForm.password}
                        onChange={(e) =>
                          setLoginForm((p) => ({ ...p, password: e.target.value }))
                        }
                        required
                      />
                    </label>
                    {error && <div className="alert error">{error}</div>}
                    <button className="btn btn-primary" type="submit" disabled={busy}>
                      {busy ? 'Connexion…' : 'Se connecter'}
                    </button>
                    <p className="muted">
                      <Link to="/forgot-password">Mot de passe oublié ?</Link>
                    </p>
                  </form>
                ) : (
                  <form className="form" onSubmit={onRegister}>
                    <label>
                      Nom complet
                      <input
                        value={regForm.full_name}
                        onChange={(e) =>
                          setRegForm((p) => ({ ...p, full_name: e.target.value }))
                        }
                        required
                      />
                    </label>
                    <label>
                      Email Gmail
                      <input
                        type="email"
                        value={regForm.email}
                        onChange={(e) =>
                          setRegForm((p) => ({ ...p, email: e.target.value }))
                        }
                        required
                      />
                    </label>
                    <label>
                      Mot de passe
                      <input
                        type="password"
                        value={regForm.password}
                        onChange={(e) =>
                          setRegForm((p) => ({ ...p, password: e.target.value }))
                        }
                        required
                        minLength={6}
                      />
                    </label>
                    <div className="form-row">
                      <label>
                        Téléphone
                        <input
                          value={regForm.phone}
                          onChange={(e) =>
                            setRegForm((p) => ({ ...p, phone: e.target.value }))
                          }
                          placeholder="+216 ..."
                        />
                      </label>
                      <label>
                        Ville
                        <input
                          value={regForm.city}
                          onChange={(e) =>
                            setRegForm((p) => ({ ...p, city: e.target.value }))
                          }
                        />
                      </label>
                    </div>
                    <label>
                      Type de compte
                      <select
                        value={regForm.account_type}
                        onChange={(e) =>
                          setRegForm((p) => ({ ...p, account_type: e.target.value }))
                        }
                      >
                        <option>Compte Courant</option>
                        <option>Compte Épargne</option>
                      </select>
                    </label>

                    <h3 className="card-details-title">Détails de la carte</h3>
                    <label>
                      Numéro de carte
                      <input
                        value={regForm.card_number}
                        onChange={(e) =>
                          setRegForm((p) => ({ ...p, card_number: e.target.value }))
                        }
                        placeholder="ACCT-000035"
                        required
                      />
                    </label>
                    <div className="form-row">
                      <label>
                        Expiration (MM/AA)
                        <input
                          value={regForm.card_expiry}
                          onChange={(e) =>
                            setRegForm((p) => ({ ...p, card_expiry: e.target.value }))
                          }
                          placeholder="09/28"
                          required
                        />
                      </label>
                      <label>
                        Type de carte
                        <select
                          value={regForm.card_type}
                          onChange={(e) =>
                            setRegForm((p) => ({ ...p, card_type: e.target.value }))
                          }
                        >
                          <option>Carte ATB Classic</option>
                          <option>Carte ATB Gold</option>
                          <option>Carte E-Pay</option>
                        </select>
                      </label>
                    </div>

                    {error && <div className="alert error">{error}</div>}
                    <button className="btn btn-primary" type="submit" disabled={busy}>
                      {busy ? 'Création…' : 'Créer mon compte ATB'}
                    </button>
                  </form>
                )}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
