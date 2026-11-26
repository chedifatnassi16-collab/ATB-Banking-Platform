import { useCallback, useEffect, useState } from 'react';
import {
  decideAdminRequest,
  fetchAdminNotifications,
  fetchAdminRequests,
  markAdminNotificationsRead,
} from '../../api/client';
import {
  CARD_ACTION_LABEL,
  Modal,
  StatusPill,
  formatDateTime,
  formatTnd,
} from '../../components/Requests';

const TABS = [
  { id: 'transfer', label: 'Virements', countKey: 'transfers', listKey: 'transfer_requests' },
  { id: 'card', label: 'Cartes (blocage / déblocage)', countKey: 'cards', listKey: 'card_requests' },
  { id: 'account', label: 'Comptes Courant', countKey: 'accounts', listKey: 'account_requests' },
];

function requestTitle(type, r) {
  if (type === 'transfer') return `Virement de ${formatTnd(r.amount)} vers ${r.beneficiary_name}`;
  if (type === 'card') return `${CARD_ACTION_LABEL[r.action]} · ${r.number_masked}`;
  return `Ouverture de compte Courant · ${r.card_type}`;
}

function Details({ type, r }) {
  const common = (
    <>
      <div><dt>Client</dt><dd>{r.full_name}</dd></div>
      <div><dt>Email</dt><dd>{r.email}</dd></div>
      <div><dt>Date de la demande</dt><dd>{formatDateTime(r.created_at)}</dd></div>
    </>
  );
  const decision = r.status !== 'en_attente' && (
    <>
      <div><dt>Décision</dt><dd><StatusPill status={r.status} kind={type} /></dd></div>
      <div><dt>Par</dt><dd>{r.admin_name || '—'}</dd></div>
      <div><dt>Le</dt><dd>{formatDateTime(r.decided_at)}</dd></div>
      {r.decision_reason && <div><dt>Motif</dt><dd>{r.decision_reason}</dd></div>}
    </>
  );

  if (type === 'transfer') {
    return (
      <dl className="rq-recap">
        {common}
        <div><dt>Compte source</dt><dd>{r.source_account_type} · {r.source_account_number}</dd></div>
        <div><dt>RIB source</dt><dd>{r.source_rib}</dd></div>
        <div><dt>Solde actuel du compte source</dt><dd>{formatTnd(r.source_balance)}</dd></div>
        <div><dt>Bénéficiaire</dt><dd>{r.beneficiary_name}</dd></div>
        <div><dt>Compte bénéficiaire / RIB</dt><dd>{r.beneficiary_rib}</dd></div>
        <div><dt>Montant</dt><dd>{formatTnd(r.amount)}</dd></div>
        <div><dt>Motif du virement</dt><dd>{r.motif || '—'}</dd></div>
        {decision}
      </dl>
    );
  }
  if (type === 'card') {
    return (
      <dl className="rq-recap">
        {common}
        <div><dt>Téléphone</dt><dd>{r.phone || '—'}</dd></div>
        <div><dt>Carte</dt><dd>{r.card_label} · {r.number_masked}</dd></div>
        <div><dt>Expiration</dt><dd>{r.expiry}</dd></div>
        <div><dt>État actuel de la carte</dt><dd>{r.card_status === 'active' ? 'Active' : 'Bloquée'}</dd></div>
        <div><dt>Compte lié</dt><dd>{r.account_type ? `${r.account_type} · ${r.account_number}` : '—'}</dd></div>
        <div><dt>Demande</dt><dd>{CARD_ACTION_LABEL[r.action]}</dd></div>
        <div><dt>Motif du client</dt><dd>{r.reason || '—'}</dd></div>
        {decision}
      </dl>
    );
  }
  return (
    <dl className="rq-recap">
      {common}
      <div><dt>Téléphone</dt><dd>{r.phone || '—'}</dd></div>
      <div><dt>Ville</dt><dd>{r.city || '—'}</dd></div>
      <div><dt>Compte Épargne</dt><dd>{r.savings_account_number} · {formatTnd(r.savings_balance)}</dd></div>
      <div><dt>Carte demandée</dt><dd>{r.card_type}</dd></div>
      <div><dt>Profession</dt><dd>{r.profession}</dd></div>
      <div><dt>Revenu mensuel</dt><dd>{formatTnd(r.monthly_income)}</dd></div>
      <div><dt>Adresse</dt><dd>{r.address}</dd></div>
      <div><dt>Usage prévu</dt><dd>{r.purpose || '—'}</dd></div>
      {r.created_account_number && <div><dt>Compte créé</dt><dd>{r.created_account_number}</dd></div>}
      {decision}
    </dl>
  );
}

export default function AdminRequests() {
  const [data, setData] = useState(null);
  const [notifs, setNotifs] = useState([]);
  const [tab, setTab] = useState('transfer');
  const [onlyPending, setOnlyPending] = useState(true);
  const [dialog, setDialog] = useState(null); // { mode: 'view'|'approve'|'reject', type, r }
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const load = useCallback(
    () =>
      Promise.all([fetchAdminRequests(), fetchAdminNotifications()]).then(([d, n]) => {
        setData(d);
        setNotifs(n);
      }),
    []
  );

  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  if (!data) return <div className="loading">Chargement des demandes…</div>;

  const current = TABS.find((t) => t.id === tab);
  const list = (data[current.listKey] || []).filter((r) => !onlyPending || r.status === 'en_attente');
  const unread = notifs.filter((n) => !n.read).length;

  const open = (mode, type, r) => {
    setReason('');
    setMsg({ type: '', text: '' });
    setDialog({ mode, type, r });
  };

  const decide = async () => {
    if (busy || !dialog) return; // anti double clic
    setBusy(true);
    try {
      await decideAdminRequest(dialog.type, dialog.r.id, {
        decision: dialog.mode === 'approve' ? 'approve' : 'reject',
        reason,
      });
      setMsg({
        type: 'ok',
        text: dialog.mode === 'approve' ? 'Demande approuvée et exécutée.' : 'Demande refusée.',
      });
      setDialog(null);
      await load();
    } catch (err) {
      setMsg({ type: 'err', text: err.response?.data?.error || 'Action impossible.' });
      setDialog(null);
      await load();
    } finally {
      setBusy(false);
    }
  };

  const markRead = async () => setNotifs(await markAdminNotificationsRead());

  return (
    <>
      <h1 className="dash-title">Gestion des demandes</h1>

      <div className="admin-kpis">
        <div className="admin-kpi">
          <strong>{data.counts.total}</strong>
          <span>Demandes en attente</span>
        </div>
        <div className="admin-kpi">
          <strong>{data.counts.transfers}</strong>
          <span>Virements à valider</span>
        </div>
        <div className="admin-kpi">
          <strong>{data.counts.cards}</strong>
          <span>Cartes (blocage / déblocage)</span>
        </div>
        <div className="admin-kpi">
          <strong>{data.counts.accounts}</strong>
          <span>Comptes Courant</span>
        </div>
      </div>

      {msg.text && (
        <div className={`alert-box ${msg.type}`} style={{ marginBottom: '1rem' }}>
          {msg.text}
        </div>
      )}

      <div className="admin-grid" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(260px, 1fr)' }}>
        <div className="panel-box">
          <div className="rq-tabs">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={tab === t.id ? 'active' : ''}
                onClick={() => setTab(t.id)}
              >
                {t.label}
                {data.counts[t.countKey] > 0 && <span className="rq-count">{data.counts[t.countKey]}</span>}
              </button>
            ))}
          </div>
          <label style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', marginBottom: '0.8rem' }}>
            <input type="checkbox" checked={onlyPending} onChange={(e) => setOnlyPending(e.target.checked)} />
            Afficher uniquement les demandes en attente
          </label>

          <div className="rq-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Demande</th>
                  <th>Date</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.length === 0 && (
                  <tr>
                    <td colSpan={5}>Aucune demande {onlyPending ? 'en attente' : ''}.</td>
                  </tr>
                )}
                {list.map((r) => (
                  <tr key={r.id}>
                    <td>{r.full_name}</td>
                    <td>{requestTitle(tab, r)}</td>
                    <td>{formatDateTime(r.created_at)}</td>
                    <td><StatusPill status={r.status} kind={tab} /></td>
                    <td>
                      <div className="rq-actions">
                        <button type="button" className="rq-btn view" onClick={() => open('view', tab, r)}>
                          Détails
                        </button>
                        {r.status === 'en_attente' && (
                          <>
                            <button type="button" className="rq-btn approve" onClick={() => open('approve', tab, r)}>
                              Approuver
                            </button>
                            <button type="button" className="rq-btn reject" onClick={() => open('reject', tab, r)}>
                              Refuser
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <h3 style={{ margin: 0 }}>Notifications {unread > 0 && <span className="rq-count">{unread}</span>}</h3>
            {unread > 0 && (
              <button type="button" className="rq-btn view" onClick={markRead}>
                Tout marquer lu
              </button>
            )}
          </div>
          <div className="rq-notif-list" style={{ marginTop: '0.8rem' }}>
            {notifs.length === 0 && <p className="rq-note">Aucune notification.</p>}
            {notifs.slice(0, 30).map((n) => (
              <div key={n.id} className={`rq-notif ${n.read ? '' : 'unread'}`}>
                <strong>{n.title}</strong>
                <span>{n.message}</span>
                <br />
                <span>{formatDateTime(n.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {dialog && (
        <Modal
          title={
            dialog.mode === 'view'
              ? 'Détails de la demande'
              : dialog.mode === 'approve'
                ? 'Approuver la demande'
                : 'Refuser la demande'
          }
          onClose={() => !busy && setDialog(null)}
          footer={
            dialog.mode === 'view' ? (
              <button className="btn-atb ghost" type="button" onClick={() => setDialog(null)}>
                Fermer
              </button>
            ) : (
              <>
                <button className="btn-atb ghost" type="button" disabled={busy} onClick={() => setDialog(null)}>
                  Annuler
                </button>
                <button
                  className="btn-atb"
                  type="button"
                  disabled={busy || (dialog.mode === 'reject' && dialog.type === 'account' && reason.trim().length < 3)}
                  onClick={decide}
                >
                  {busy ? 'Traitement…' : dialog.mode === 'approve' ? 'Confirmer l’approbation' : 'Confirmer le refus'}
                </button>
              </>
            )
          }
        >
          <Details type={dialog.type} r={dialog.r} />
          {dialog.mode === 'approve' && dialog.type === 'transfer' && (
            <p className="rq-note">
              Le solde et les comptes seront vérifiés une dernière fois, puis le transfert sera exécuté.
            </p>
          )}
          {dialog.mode === 'approve' && dialog.type === 'account' && (
            <p className="rq-note">Un compte Courant et la carte demandée seront créés pour ce client.</p>
          )}
          {dialog.mode === 'reject' && (
            <div className="form-stack">
              <label>
                Motif du refus {dialog.type === 'account' ? '(obligatoire)' : '(facultatif)'}
                <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
              </label>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
