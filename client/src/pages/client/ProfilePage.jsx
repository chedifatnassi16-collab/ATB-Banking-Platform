import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { changePassword } from '../../api/client';

export default function ProfilePage() {
  const { user } = useAuth();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });

  const initials = (user?.full_name || 'AT')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const onSubmit = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    if (form.newPassword !== form.confirm) {
      setMsg({ type: 'err', text: 'Les mots de passe ne correspondent pas.' });
      return;
    }
    try {
      await changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      setMsg({ type: 'ok', text: 'Mot de passe mis à jour.' });
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      setMsg({
        type: 'err',
        text: err.response?.data?.error || 'Échec de la mise à jour.',
      });
    }
  };

  return (
    <div>
      <div className="cp-head">
        <div>
          <h1>Profil</h1>
          <p>Informations personnelles et sécurité du compte.</p>
        </div>
      </div>

      <div className="cp-card profile-hero">
        <div className="avatar-lg">{initials}</div>
        <div>
          <h3 style={{ margin: 0 }}>{user?.full_name}</h3>
          <p className="list-meta" style={{ margin: '0.25rem 0 0' }}>
            <span>{user?.email}</span>
          </p>
          <span className="pill ok" style={{ marginTop: '0.55rem' }}>Client ATB</span>
        </div>
      </div>

      <div className="cp-grid-2">
        <div className="cp-card">
          <h3>Coordonnées</h3>
          <div className="feature-list">
            <div className="feature-item">
              <strong>Nom</strong>
              <span>{user?.full_name}</span>
            </div>
            <div className="feature-item">
              <strong>Email</strong>
              <span>{user?.email}</span>
            </div>
            <div className="feature-item">
              <strong>Téléphone</strong>
              <span>{user?.phone || '—'}</span>
            </div>
            <div className="feature-item">
              <strong>Ville</strong>
              <span>{user?.city || '—'}</span>
            </div>
          </div>
        </div>

        <div className="cp-card">
          <h3>Sécurité</h3>
          <form className="form-stack" onSubmit={onSubmit}>
            <label>
              Mot de passe actuel
              <input
                type="password"
                value={form.currentPassword}
                onChange={(e) => setForm((p) => ({ ...p, currentPassword: e.target.value }))}
                required
              />
            </label>
            <label>
              Nouveau mot de passe
              <input
                type="password"
                value={form.newPassword}
                onChange={(e) => setForm((p) => ({ ...p, newPassword: e.target.value }))}
                required
                minLength={6}
              />
            </label>
            <label>
              Confirmer
              <input
                type="password"
                value={form.confirm}
                onChange={(e) => setForm((p) => ({ ...p, confirm: e.target.value }))}
                required
                minLength={6}
              />
            </label>
            {msg.text && <div className={`alert-box ${msg.type}`}>{msg.text}</div>}
            <button className="btn-atb" type="submit">
              Enregistrer
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
