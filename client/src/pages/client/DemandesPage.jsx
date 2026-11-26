import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchAccountRequestEligibility, fetchClientRequests } from '../../api/client';
import {
  CARD_ACTION_LABEL,
  StatusPill,
  formatDateTime,
  formatTnd,
} from '../../components/Requests';

/** Toutes les demandes du client et leur statut. */
export default function DemandesPage() {
  const [data, setData] = useState(null);
  const [elig, setElig] = useState(null);

  useEffect(() => {
    fetchClientRequests().then(setData);
    fetchAccountRequestEligibility().then(setElig).catch(() => {});
  }, []);

  if (!data) return <div className="empty-state">Chargement…</div>;

  const rows = [
    ...data.card_requests.map((r) => ({
      key: `c${r.id}`,
      title: CARD_ACTION_LABEL[r.action],
      detail: `${r.card_label} · ${r.number_masked}`,
      ...r,
      kind: 'card',
    })),
    ...data.account_requests.map((r) => ({
      key: `a${r.id}`,
      title: 'Ouverture de compte Courant',
      detail: `${r.card_type}${r.created_account_number ? ` · Compte ${r.created_account_number}` : ''}`,
      ...r,
      kind: 'account',
    })),
    ...data.transfer_requests.map((r) => ({
      key: `t${r.id}`,
      title: `Virement · ${formatTnd(r.amount)}`,
      detail: `${r.beneficiary_name} (${r.beneficiary_rib})`,
      ...r,
      kind: 'transfer',
    })),
  ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  const pending = rows.filter((r) => r.status === 'en_attente');

  return (
    <div>
      <div className="cp-head">
        <div>
          <h1>Mes demandes</h1>
          <p>
            {pending.length > 0
              ? `${pending.length} demande(s) en attente de décision de l’administration.`
              : 'Aucune demande en attente.'}
          </p>
        </div>
      </div>

      {elig?.eligible && (
        <div className="rq-banner cta">
          <div>
            <strong>Vous n’avez pas encore de compte Courant</strong>
            <p>Demandez l’ouverture d’un compte Courant et d’une carte, sans nouvelle inscription.</p>
          </div>
          <Link className="btn-atb" to="/client/compte-courant">Faire une demande</Link>
        </div>
      )}

      <div className="cp-card" style={{ padding: 0, overflow: 'hidden' }}>
        {rows.length === 0 && <div className="empty-state">Aucune demande pour le moment.</div>}
        {rows.map((r) => (
          <div key={r.key} className="notif-item">
            <div>
              <strong>{r.title}</strong>
              <div className="list-meta">
                <span>
                  {r.detail}
                  <br />
                  Envoyée le {formatDateTime(r.created_at)}
                  {r.decided_at && ` · Décision le ${formatDateTime(r.decided_at)}`}
                  {r.decision_reason && (
                    <>
                      <br />
                      Motif : {r.decision_reason}
                    </>
                  )}
                </span>
              </div>
            </div>
            <StatusPill status={r.status} kind={r.kind} />
          </div>
        ))}
      </div>
    </div>
  );
}
