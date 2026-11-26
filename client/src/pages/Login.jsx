import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getPendingAccount, useAuth } from '../context/AuthContext';
export default function Login() {
  const { login, user, loading } = useAuth();
  const pendingAccount = getPendingAccount();
  const navigate = useNavigate();
  const [email, setEmail] = useState('amine.client.atb@gmail.com');
  const [password, setPassword] = useState('Client@2026');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      navigate(user.role === 'admin' ? '/admin' : '/client', { replace: true });
    }
  }, [user, loading, navigate]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const u = await login(email, password);
      navigate(u.role === 'admin' ? '/admin' : '/client');
    } catch {
      setError('Identifiants incorrects.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <img src="/atb-logo.png" alt="ATB" className="atb-logo atb-logo--login" />
        <h1>Connexion ATB</h1>
        <p className="muted">Accédez à votre espace client ou administrateur.</p>

        {pendingAccount && (
          <div className="alert success" style={{ marginBottom: '1rem' }}>
            Changement de compte : reconnectez-vous pour accéder à votre{' '}
            <strong>
              {pendingAccount.account_type} · {pendingAccount.account_number}
            </strong>
            .
          </div>
        )}

        <div className="demo-box">
          <strong>Client (votre Gmail)</strong>
          <br />
          <code>tahazitoun182@gmail.com</code> / <code>Tahaz@2026</code>
          <br />
          <br />
          <strong>Client démo</strong>
          <br />
          <code>amine.client.atb@gmail.com</code> / <code>Client@2026</code>
          <br />
          <br />
          <strong>Admin — Chedy Mansouri</strong>
          <br />
          <code>admin.atb.tunisie@gmail.com</code> / <code>Admin@2026</code>
        </div>

        <form className="form-grid" onSubmit={onSubmit}>
          <label>
            Email Gmail
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label>
            Mot de passe
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error && <div className="alert error">{error}</div>}
          <button className="primary-btn" type="submit" disabled={submitting}>
            {submitting ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>

        <div className="auth-links">
          <Link to="/forgot-password">Mot de passe oublié ?</Link>
          <Link to="/">Retour au site</Link>
        </div>
      </div>
    </div>
  );
}
