import { useState } from 'react';
import { Link } from 'react-router-dom';
import { forgotPassword } from '../api/client';
export default function ForgotPassword() {
  const [email, setEmail] = useState('tahazitoun182@gmail.com');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await forgotPassword({ email });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Impossible d’envoyer l’email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <img src="/atb-logo.png" alt="ATB" className="atb-logo atb-logo--login" />
        <h1>Mot de passe oublié</h1>
        <p className="muted">
          Entrez votre Gmail. Nous générons un nouveau mot de passe et l’envoyons par email.
        </p>

        <form className="form-grid" onSubmit={onSubmit}>
          <label>
            Email Gmail
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="vous@gmail.com"
            />
          </label>
          {error && <div className="alert error">{error}</div>}
          {result && (
            <div className="alert success">
              {result.message}
              {result.demoTempPassword && (
                <>
                  <br />
                  Mot de passe temporaire : <strong>{result.demoTempPassword}</strong>
                </>
              )}
              {result.previewUrl && (
                <>
                  <br />
                  <a
                    className="preview-link"
                    href={result.previewUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Ouvrir l’email envoyé (aperçu)
                  </a>
                </>
              )}
            </div>
          )}
          <button className="primary-btn" type="submit" disabled={loading}>
            {loading ? 'Envoi…' : 'Envoyer le nouveau mot de passe'}
          </button>
        </form>

        <div className="auth-links">
          <Link to="/login">Retour connexion</Link>
          <Link to="/">Site ATB</Link>
        </div>
      </div>
    </div>
  );
}
