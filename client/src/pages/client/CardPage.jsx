import { useEffect, useState } from 'react';
import { createCardRequest, fetchClientCard, fetchClientRequests } from '../../api/client';
import {
  CARD_ACTION_LABEL,
  Modal,
  StatusPill,
  formatDateTime,
} from '../../components/Requests';

export default function CardPage() {
  const [card, setCard] = useState(null);
  const [requests, setRequests] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [showDigits, setShowDigits] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null); // 'block' | 'unblock'
  const [reason, setReason] = useState('');

  const load = () =>
    Promise.all([fetchClientCard(), fetchClientRequests()]).then(([c, r]) => {
      setCard(c);
      setRequests((r.card_requests || []).filter((x) => x.card_id === c?.id));
    });

  useEffect(() => {
    load();
  }, []);

  if (!card) return <div className="empty-state">Chargement…</div>;

  const active = card.status === 'active';
  const pending = requests.find((r) => r.status === 'en_attente');

  const onSubmitRequest = async () => {
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      await createCardRequest({ action: confirmAction, reason });
      setMsg({
        type: 'ok',
        text: 'Votre demande a été envoyée à l’administration. Vous serez notifié de la décision.',
      });
      setConfirmAction(null);
      setReason('');
      await load();
    } catch (err) {
      setMsg({ type: 'err', text: err.response?.data?.error || 'Action impossible.' });
      setConfirmAction(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="cp-head">
        <div>
          <h1>Carte bancaire</h1>
          <p>Visualisez, sécurisez et gérez votre carte ATB.</p>
        </div>
        {pending ? (
          <span className="pill warn">Demande de {pending.action === 'block' ? 'blocage' : 'déblocage'} en attente</span>
        ) : active ? (
          <button className="btn-atb" type="button" disabled={busy} onClick={() => setConfirmAction('block')}>
            Demander le blocage de ma carte
          </button>
        ) : (
          <button className="btn-atb" type="button" disabled={busy} onClick={() => setConfirmAction('unblock')}>
            Demander le déblocage de ma carte
          </button>
        )}
      </div>

      {confirmAction && (
        <Modal
          title={confirmAction === 'block' ? 'Demander le blocage de ma carte' : 'Demander le déblocage de ma carte'}
          onClose={() => !busy && setConfirmAction(null)}
          footer={
            <>
              <button className="btn-atb ghost" type="button" disabled={busy} onClick={() => setConfirmAction(null)}>
                Annuler
              </button>
              <button className="btn-atb" type="button" disabled={busy} onClick={onSubmitRequest}>
                {busy ? 'Envoi…' : 'Envoyer la demande'}
              </button>
            </>
          }
        >
          <dl className="rq-recap">
            <div><dt>Carte</dt><dd>{card.label} · {card.number_masked}</dd></div>
            <div><dt>État actuel</dt><dd>{active ? 'Active' : 'Bloquée'}</dd></div>
            <div><dt>Demande</dt><dd>{CARD_ACTION_LABEL[confirmAction]}</dd></div>
          </dl>
          <div className="form-stack">
            <label>
              Motif (facultatif)
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={500}
                placeholder={confirmAction === 'block' ? 'ex. carte perdue' : 'ex. carte retrouvée'}
              />
            </label>
          </div>
          <p className="rq-note">
            La carte ne sera {confirmAction === 'block' ? 'bloquée' : 'débloquée'} qu’après validation par
            l’administration ATB.
          </p>
        </Modal>
      )}

      <div className="card-layout">
        <div className="plastic-card">
          <div>
            <div className="chip" />
            <p style={{ marginTop: '1rem', opacity: 0.9 }}>{card.label}</p>
          </div>
          <div>
            <div className="num">
              {showDigits ? '4556 1200 8891 ' + (card.number_masked.slice(-4)) : card.number_masked}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', opacity: 0.95 }}>
              <span>Exp. {card.expiry}</span>
              <span>{card.type}</span>
            </div>
          </div>
        </div>

        <div className="cp-card">
          <h3>Contrôles & infos</h3>
          {msg.text && <div className={`alert-box ${msg.type}`}>{msg.text}</div>}
          <div className="feature-list">
            <div className="feature-item">
              <div>
                <strong>Statut</strong>
                <div className="list-meta"><span>État actuel de la carte</span></div>
              </div>
              <span className={`pill ${active ? 'ok' : 'bad'}`}>
                {active ? 'Active' : 'Bloquée'}
              </span>
            </div>
            <div className="feature-item">
              <div>
                <strong>Afficher le numéro</strong>
                <div className="list-meta"><span>Masquer / révéler (démo)</span></div>
              </div>
              <button className="btn-atb soft" type="button" onClick={() => setShowDigits((v) => !v)}>
                {showDigits ? 'Masquer' : 'Afficher'}
              </button>
            </div>
            <div className="feature-item">
              <div>
                <strong>Plafond journalier</strong>
                <div className="list-meta"><span>Paiements & retraits</span></div>
              </div>
              <strong>2 000 TND</strong>
            </div>
            <div className="feature-item">
              <div>
                <strong>Paiement en ligne</strong>
                <div className="list-meta"><span>E-commerce & ATB Pay</span></div>
              </div>
              <span className="pill ok">Activé</span>
            </div>
            <div className="feature-item">
              <div>
                <strong>Contactless</strong>
                <div className="list-meta"><span>Paiement sans contact</span></div>
              </div>
              <span className="pill ok">Activé</span>
            </div>
          </div>
        </div>
      </div>

      <div className="cp-card" style={{ marginTop: '1.25rem' }}>
        <h3>Mes demandes concernant cette carte</h3>
        {requests.length === 0 && <div className="empty-state">Aucune demande pour le moment.</div>}
        <div className="list-clean">
          {requests.map((r) => (
            <div key={r.id} className="list-row">
              <div className="list-meta">
                <strong>{CARD_ACTION_LABEL[r.action]}</strong>
                <span>
                  Envoyée le {formatDateTime(r.created_at)}
                  {r.decided_at && ` · Décision le ${formatDateTime(r.decided_at)}`}
                  {r.decision_reason && ` · Motif : ${r.decision_reason}`}
                </span>
              </div>
              <StatusPill status={r.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
