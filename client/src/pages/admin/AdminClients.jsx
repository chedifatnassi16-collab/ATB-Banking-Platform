import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  createAdminUser,
  deleteAdminUser,
  fetchAdminOverview,
  updateAdminUser,
} from '../../api/client';

const emptyForm = {
  full_name: '',
  email: '',
  password: '',
  phone: '',
  city: 'Tunis',
  role: 'client',
  account_type: 'Compte Courant',
  balance: '100',
};

export default function AdminClients() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const d = await fetchAdminOverview();
    setUsers(d.users || []);
    setRequests(d.loan_requests || []);
  };

  useEffect(() => {
    load().catch(() => setError('Impossible de charger les utilisateurs.'));
  }, []);

  const visible = useMemo(() => {
    if (filter === 'all') return users;
    return users.filter((u) => u.role === filter);
  }, [users, filter]);

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const startEdit = (u) => {
    setEditingId(u.id);
    setForm({
      full_name: u.full_name || '',
      email: u.email || '',
      password: '',
      phone: u.phone || '',
      city: u.city || 'Tunis',
      role: u.role || 'client',
      account_type: u.account_type || 'Compte Courant',
      balance: String(u.balance ?? 0),
    });
    setMsg('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    setError('');
    try {
      const payload = {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        role: form.role,
        account_type: form.account_type,
        balance: form.balance,
      };
      if (form.password.trim()) payload.password = form.password.trim();

      if (editingId) {
        if (!payload.password) delete payload.password;
        await updateAdminUser(editingId, payload);
        setMsg('Utilisateur mis à jour.');
      } else {
        if (!payload.password) {
          throw new Error('Mot de passe requis pour créer un compte.');
        }
        await createAdminUser(payload);
        setMsg('Utilisateur créé.');
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Action impossible.');
    } finally {
      setBusy(false);
    }
  };

  const makeAdmin = async (u) => {
    if (!window.confirm(`Promouvoir ${u.full_name} en administrateur ?`)) return;
    setBusy(true);
    setError('');
    try {
      await updateAdminUser(u.id, { role: 'admin' });
      setMsg(`${u.full_name} est maintenant admin.`);
      if (editingId === u.id) setForm((f) => ({ ...f, role: 'admin' }));
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Promotion impossible.');
    } finally {
      setBusy(false);
    }
  };

  const makeClient = async (u) => {
    if (!window.confirm(`Rétrograder ${u.full_name} en client ?`)) return;
    setBusy(true);
    setError('');
    try {
      await updateAdminUser(u.id, { role: 'client' });
      setMsg(`${u.full_name} est maintenant client.`);
      if (editingId === u.id) setForm((f) => ({ ...f, role: 'client' }));
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Modification impossible.');
    } finally {
      setBusy(false);
    }
  };

  const removeUser = async (u) => {
    if (u.id === me?.id) {
      setError('Vous ne pouvez pas supprimer votre propre compte.');
      return;
    }
    if (!window.confirm(`Supprimer définitivement ${u.full_name} ?`)) return;
    setBusy(true);
    setError('');
    try {
      await deleteAdminUser(u.id);
      setMsg('Utilisateur supprimé.');
      if (editingId === u.id) resetForm();
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Suppression impossible.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1 className="dash-title">Gestion des utilisateurs</h1>
      <p className="muted" style={{ marginTop: '-0.4rem', marginBottom: '1rem' }}>
        Créer, modifier, supprimer, et passer un client en admin.
      </p>

      {(msg || error) && (
        <div className={`admin-flash ${error ? 'err' : 'ok'}`}>{error || msg}</div>
      )}

      <div className="panel-box" style={{ marginBottom: '1rem' }}>
        <h3>{editingId ? 'Modifier l’utilisateur' : 'Ajouter un utilisateur'}</h3>
        <form className="form-grid admin-user-form" onSubmit={onSubmit}>
          <label>
            Nom complet
            <input
              required
              value={form.full_name}
              onChange={(e) => setField('full_name', e.target.value)}
            />
          </label>
          <label>
            Email
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
            />
          </label>
          <label>
            Mot de passe {editingId ? '(optionnel)' : ''}
            <input
              type="text"
              required={!editingId}
              value={form.password}
              onChange={(e) => setField('password', e.target.value)}
              placeholder={editingId ? 'Laisser vide pour ne pas changer' : 'Min. 6 caractères'}
            />
          </label>
          <label>
            Téléphone
            <input value={form.phone} onChange={(e) => setField('phone', e.target.value)} />
          </label>
          <label>
            Ville
            <input value={form.city} onChange={(e) => setField('city', e.target.value)} />
          </label>
          <label>
            Rôle
            <select value={form.role} onChange={(e) => setField('role', e.target.value)}>
              <option value="client">Client</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          {form.role === 'client' && (
            <>
              <label>
                Type de compte
                <select
                  value={form.account_type}
                  onChange={(e) => setField('account_type', e.target.value)}
                >
                  <option>Compte Courant</option>
                  <option>Compte Épargne</option>
                  <option>Compte Jeune</option>
                </select>
              </label>
              <label>
                Solde (TND)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.balance}
                  onChange={(e) => setField('balance', e.target.value)}
                />
              </label>
            </>
          )}
          <div className="admin-form-actions">
            <button className="btn-primary" type="submit" disabled={busy}>
              {editingId ? 'Enregistrer' : 'Créer'}
            </button>
            {editingId && (
              <button className="btn-ghost" type="button" onClick={resetForm} disabled={busy}>
                Annuler
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="panel-box" style={{ marginBottom: '1rem' }}>
        <div className="admin-table-head">
          <h3>Tous les utilisateurs</h3>
          <div className="admin-filters">
            <button
              type="button"
              className={filter === 'all' ? 'active' : ''}
              onClick={() => setFilter('all')}
            >
              Tous ({users.length})
            </button>
            <button
              type="button"
              className={filter === 'client' ? 'active' : ''}
              onClick={() => setFilter('client')}
            >
              Clients ({users.filter((u) => u.role === 'client').length})
            </button>
            <button
              type="button"
              className={filter === 'admin' ? 'active' : ''}
              onClick={() => setFilter('admin')}
            >
              Admins ({users.filter((u) => u.role === 'admin').length})
            </button>
          </div>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nom</th>
                <th>Email</th>
                <th>Rôle</th>
                <th>Compte</th>
                <th>Solde</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((u) => (
                <tr key={u.id}>
                  <td>
                    <strong>{u.full_name}</strong>
                    {u.id === me?.id ? <span className="you-pill">vous</span> : null}
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`role-pill ${u.role}`}>{u.role}</span>
                  </td>
                  <td>{u.account_number || '—'}</td>
                  <td>
                    {u.role === 'client'
                      ? `${Number(u.balance || 0).toFixed(2)} TND`
                      : '—'}
                  </td>
                  <td>
                    <div className="row-actions">
                      <button type="button" onClick={() => startEdit(u)} disabled={busy}>
                        Modifier
                      </button>
                      {u.role === 'client' ? (
                        <button
                          type="button"
                          className="promote"
                          onClick={() => makeAdmin(u)}
                          disabled={busy}
                        >
                          → Admin
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => makeClient(u)}
                          disabled={busy || u.id === me?.id}
                        >
                          → Client
                        </button>
                      )}
                      <button
                        type="button"
                        className="danger"
                        onClick={() => removeUser(u)}
                        disabled={busy || u.id === me?.id}
                      >
                        Supprimer
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr>
                  <td colSpan={6} className="muted">
                    Aucun utilisateur.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel-box">
        <h3>Demandes de prêt</h3>
        {requests.length === 0 ? (
          <p className="muted">Aucune demande pour le moment.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Client ID</th>
                <th>Produit</th>
                <th>Montant</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id}>
                  <td>{r.user_id}</td>
                  <td>{r.product}</td>
                  <td>{r.amount} TND</td>
                  <td>{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
