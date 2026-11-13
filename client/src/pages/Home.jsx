import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchBankInfo, fetchStats } from '../api/client';
import { useAuth } from '../context/AuthContext';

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

export default function Home() {
  const { login, register, user } = useAuth();
  const navigate = useNavigate();
  const [info, setInfo] = useState(null);
  const [latest, setLatest] = useState(null);
  const [tab, setTab] = useState('login');
  const [loginForm, setLoginForm] = useState({
    email: 'amine.client.atb@gmail.com',
    password: 'Client@2026',
  });
  const [regForm, setRegForm] = useState(emptyRegister);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([fetchBankInfo(), fetchStats()])
      .then(([bank, stats]) => {
        setInfo(bank);
        setLatest(stats[stats.length - 1]);
      })
      .catch(() => {
        setInfo({
          shortName: 'ATB',
          network: 'Plus de 100 agences et plus de 1 600 collaborateurs.',
        });
      });
  }, []);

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
    <>
      <section className="hero">
        <div className="hero-inner">
          <img src="/atb-logo.png" alt="ATB — البنك العربي لتونس" className="atb-logo atb-logo--hero" />
          <h1>La banque partenaire de vos projets en Tunisie</h1>
          <p>
            Arab Tunisian Bank — services bancaires, digital banking et financement pour
            particuliers, PME et entreprises.
          </p>
          <div className="hero-actions">
            <a className="btn btn-primary" href="#espace-auth">
              Connexion / Inscription
            </a>
            <Link className="btn btn-ghost" to="/services">
              Découvrir nos services
            </Link>
          </div>
        </div>
      </section>

      <div className="container">
        <div className="stats-strip">
          <div className="stat" style={{ animationDelay: '0.05s' }}>
            <strong>{latest?.branches ?? '108+'}</strong>
            <span>Agences en Tunisie</span>
          </div>
          <div className="stat" style={{ animationDelay: '0.12s' }}>
            <strong>{latest?.employees ?? '1 600+'}</strong>
            <span>Collaborateurs</span>
          </div>
          <div className="stat" style={{ animationDelay: '0.18s' }}>
            <strong>150 MDT</strong>
            <span>Capital social</span>
          </div>
          <div className="stat" style={{ animationDelay: '0.24s' }}>
            <strong>1982</strong>
            <span>Année de création</span>
          </div>
        </div>
      </div>

      <section className="section" id="espace-auth">
        <div className="container auth-home-grid">
          <div className="panel">
            <div className="section-head">
              <span className="eyebrow">Espace bancaire</span>
              <h2>Connexion ou création de compte</h2>
              <p>
                Connectez-vous, ou inscrivez-vous en renseignant vos informations et les
                détails de votre carte ATB.
              </p>
            </div>
            {user ? (
              <div>
                <p>
                  Vous êtes connecté en tant que <strong>{user.full_name}</strong>.
                </p>
                <Link
                  className="btn btn-dark"
                  to={user.role === 'admin' ? '/admin' : '/client'}
                >
                  Ouvrir mon espace
                </Link>
              </div>
            ) : (
              <>
                <div className="auth-tabs">
                  <button
                    type="button"
                    className={tab === 'login' ? 'active' : ''}
                    onClick={() => {
                      setTab('login');
                      setError('');
                    }}
                  >
                    Connexion
                  </button>
                  <button
                    type="button"
                    className={tab === 'register' ? 'active' : ''}
                    onClick={() => {
                      setTab('register');
                      setError('');
                    }}
                  >
                    Inscription
                  </button>
                </div>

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
              </>
            )}
          </div>

          <div className="panel">
            <h3>Pourquoi ouvrir un compte ATB ?</h3>
            <ul className="timeline">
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
      </section>
    </>
  );
}
