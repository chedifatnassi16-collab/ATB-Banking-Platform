import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchAccountRequestEligibility, fetchClientOverview } from '../../api/client';

function formatDate(iso) {
  return new Date(iso).toLocaleString('fr-FR');
}

export default function ClientHome() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [eligible, setEligible] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchClientOverview()
      .then(setData)
      .catch(() => setError('Impossible de charger votre espace.'));
    fetchAccountRequestEligibility()
      .then((e) => setEligible(e.eligible))
      .catch(() => {});
  }, []);

  if (error) return <div className="empty-state">{error}</div>;
  if (!data) return <div className="empty-state">Chargement…</div>;

  const { account, transactions, notifications = [] } = data;
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div className="client-home">
      <div className="cp-head">
        <div>
          <h1>Bienvenue dans votre espace bancaire</h1>
          <p>Solde, RIB, actions rapides et activité récente.</p>
        </div>
        <div className="cp-actions">
          <button className="btn-atb" type="button" onClick={() => navigate('/client/virements')}>
            Nouveau virement
          </button>
          <button className="btn-atb ghost" type="button" onClick={() => navigate('/client/notifications')}>
            Notifications {unread > 0 ? `(${unread})` : ''}
          </button>
        </div>
      </div>

      {eligible && (
        <div className="rq-banner cta">
          <div>
            <strong>Ouvrez votre compte Courant</strong>
            <p>Vous avez un compte Épargne : demandez un compte Courant et sa carte, sans nouvelle inscription.</p>
          </div>
          <button className="btn-atb" type="button" onClick={() => navigate('/client/compte-courant')}>
            Faire une demande
          </button>
        </div>
      )}

      {data.pending_requests > 0 && (
        <div className="rq-banner" style={{ marginBottom: '1.2rem' }}>
          {data.pending_requests} demande(s) en attente de validation par l’administration.{' '}
          <button className="btn-atb soft" type="button" onClick={() => navigate('/client/demandes')}>
            Voir mes demandes
          </button>
        </div>
      )}

      <div className="cp-grid-3">
        <div className="stat-tile">
          <div className="lbl"><span>Type de compte</span><span className="ico">▭</span></div>
          <div className="val">{account?.account_type}</div>
        </div>
        <div className="stat-tile">
          <div className="lbl"><span>Numéro de compte</span><span className="ico">#</span></div>
          <div className="val" style={{ fontFamily: 'ui-monospace, Consolas, monospace', fontSize: '1.05rem' }}>
            {account?.account_number}
          </div>
        </div>
        <div className="stat-tile accent">
          <div className="lbl"><span>Solde disponible</span><span className="ico">★</span></div>
          <div className="val">
            {Number(account?.balance || 0).toLocaleString('fr-TN', { minimumFractionDigits: 2 })} TND
          </div>
        </div>
      </div>

      <div className="rib-full">
        <div>
          <span>RIB</span>
          <strong>{account?.rib}</strong>
        </div>
        <button
          className="btn-atb ghost"
          type="button"
          onClick={() => navigator.clipboard?.writeText(account?.rib || '')}
        >
          Copier
        </button>
      </div>

      <div className="home-bottom">
        <div className="cp-card">
          <h3>Actions rapides</h3>
          <div className="action-row">
            <button type="button" onClick={() => navigate('/client/virements')}>
              <span>⇄</span>Virement
            </button>
            <button type="button" onClick={() => navigate('/client/carte')}>
              <span>▭</span>Ma carte
            </button>
            <button type="button" onClick={() => navigate('/client/prets')}>
              <span>✦</span>Prêt
            </button>
          </div>
        </div>

        <div className="cp-card">
          <h3>Dernières opérations</h3>
          <div className="list-clean">
            {transactions.slice(0, 5).map((tx) => (
              <div key={tx.id} className="list-row">
                <div className={`list-avatar ${tx.amount < 0 ? 'out' : 'in'}`}>
                  {tx.amount < 0 ? '↑' : '↓'}
                </div>
                <div className="list-meta">
                  <strong>{tx.label}</strong>
                  <span>{tx.description} · {formatDate(tx.created_at)}</span>
                </div>
                <div className={`amt ${tx.amount < 0 ? 'out' : 'in'}`}>
                  {tx.amount > 0 ? '+' : ''}{Number(tx.amount).toFixed(2)} TND
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
