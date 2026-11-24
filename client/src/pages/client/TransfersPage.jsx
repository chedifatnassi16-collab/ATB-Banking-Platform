import { useEffect, useMemo, useState } from 'react';
import {
  createTransfer,
  fetchClientOverview,
  fetchClientRequests,
  fetchClientTransactions,
} from '../../api/client';
import { Modal, StatusPill, formatDateTime, formatTnd } from '../../components/Requests';

const QUICK = [
  { beneficiary_name: 'STEG Tunisie', beneficiary_rib: '', motif: 'facture électricité' },
  { beneficiary_name: 'Loyer appartement', beneficiary_rib: '', motif: 'loyer' },
  { beneficiary_name: 'Sara Trabelsi', beneficiary_rib: 'TN59123456789012345', motif: 'remboursement' },
];

const EMPTY = { source_account_id: '', beneficiary_name: '', beneficiary_rib: '', amount: '', motif: '' };

export default function TransfersPage() {
  const [form, setForm] = useState(EMPTY);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [accounts, setAccounts] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [txs, setTxs] = useState([]);
  const [requests, setRequests] = useState([]);
  const [sending, setSending] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const load = () =>
    Promise.all([fetchClientOverview(), fetchClientTransactions(), fetchClientRequests()]).then(
      ([overview, transactions, reqs]) => {
        setAccounts(overview.accounts || []);
        setActiveId(overview.account?.id ?? null);
        setForm((p) => ({ ...p, source_account_id: p.source_account_id || String(overview.account?.id || '') }));
        setTxs(transactions);
        setRequests(reqs.transfer_requests || []);
      }
    );

  useEffect(() => {
    load();
  }, []);

  const transferHistory = useMemo(
    () => txs.filter((t) => String(t.type || '').includes('virement')),
    [txs]
  );

  const source = accounts.find((a) => String(a.id) === String(form.source_account_id));
  const pendingOnSource = requests
    .filter((r) => r.status === 'en_attente' && String(r.source_account_id) === String(form.source_account_id))
    .reduce((s, r) => s + Number(r.amount), 0);
  const available = source ? Number(source.balance) - pendingOnSource : null;
  const active = accounts.find((a) => a.id === activeId);

  const onChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  // Étape 1 : contrôle du formulaire puis récapitulatif.
  const onReview = (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });
    const amount = Number(form.amount);
    if (!source) return setMessage({ type: 'err', text: 'Choisissez un compte source.' });
    if (!(amount > 0)) return setMessage({ type: 'err', text: 'Montant invalide.' });
    if (available != null && amount > available) {
      return setMessage({ type: 'err', text: `Solde disponible insuffisant (${formatTnd(available)}).` });
    }
    setConfirming(true);
  };

  // Étape 2 : envoi de la demande (aucun débit avant validation admin).
  const onConfirm = async () => {
    setSending(true);
    try {
      await createTransfer({
        source_account_id: Number(form.source_account_id),
        beneficiary_name: form.beneficiary_name,
        beneficiary_rib: form.beneficiary_rib,
        amount: Number(form.amount),
        motif: form.motif,
      });
      setForm({ ...EMPTY, source_account_id: form.source_account_id });
      setMessage({
        type: 'ok',
        text: 'Virement enregistré : en attente de validation par l’administration. Aucun montant n’est débité avant approbation.',
      });
      setConfirming(false);
      load();
    } catch (err) {
      setMessage({ type: 'err', text: err.response?.data?.error || 'Échec de la demande de virement.' });
      setConfirming(false);
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <div className="cp-head">
        <div>
          <h1>Virements</h1>
          <p>Chaque virement est validé par l’administration ATB avant son exécution.</p>
        </div>
        {active && (
          <div className="stat-tile accent" style={{ minHeight: 'auto', padding: '0.85rem 1rem' }}>
            <div className="lbl"><span>Solde · {active.account_type}</span></div>
            <div className="val" style={{ fontSize: '1.15rem' }}>
              {Number(active.balance).toFixed(2)} TND
            </div>
          </div>
        )}
      </div>

      <div className="transfer-layout">
        <div className="cp-card">
          <h3>Nouveau virement</h3>
          <div className="filter-row">
            {QUICK.map((q) => (
              <button
                key={q.beneficiary_name}
                type="button"
                className="chip-btn"
                onClick={() => setForm((p) => ({ ...p, ...q }))}
              >
                {q.beneficiary_name}
              </button>
            ))}
          </div>
          <form className="form-stack" onSubmit={onReview}>
            <label>
              Compte source
              <select name="source_account_id" value={form.source_account_id} onChange={onChange} required>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.account_type} · {a.account_number} · {Number(a.balance).toFixed(2)} TND
                  </option>
                ))}
              </select>
            </label>
            {available != null && (
              <p className="rq-note">
                Disponible : {formatTnd(available)}
                {pendingOnSource > 0 && ` (dont ${formatTnd(pendingOnSource)} réservés par des virements en attente)`}
              </p>
            )}
            <div className="form-row-2">
              <label>
                Nom du bénéficiaire
                <input
                  name="beneficiary_name"
                  value={form.beneficiary_name}
                  onChange={onChange}
                  required
                  minLength={2}
                  placeholder="ex. Sara Trabelsi"
                />
              </label>
              <label>
                RIB du bénéficiaire
                <input
                  name="beneficiary_rib"
                  value={form.beneficiary_rib}
                  onChange={onChange}
                  required
                  pattern="\s*[Tt][Nn](\s*\d){10,24}\s*"
                  title="RIB tunisien : TN suivi de chiffres (ex. TN59...)"
                  placeholder="TN59..."
                />
              </label>
            </div>
            <div className="form-row-2">
              <label>
                Montant (TND)
                <input
                  name="amount"
                  type="number"
                  min="0.001"
                  step="0.001"
                  value={form.amount}
                  onChange={onChange}
                  required
                />
              </label>
              <label>
                Motif
                <input
                  name="motif"
                  value={form.motif}
                  onChange={onChange}
                  maxLength={300}
                  placeholder="ex. loyer"
                />
              </label>
            </div>
            {message.text && (
              <div className={`alert-box ${message.type}`}>{message.text}</div>
            )}
            <button className="btn-atb" type="submit" disabled={sending}>
              Vérifier et confirmer
            </button>
          </form>
        </div>

        <div className="cp-card">
          <h3>Mes demandes de virement</h3>
          <div className="list-clean">
            {requests.length === 0 && (
              <div className="empty-state">Aucune demande de virement.</div>
            )}
            {requests.map((r) => (
              <div key={r.id} className="list-row">
                <div className="list-avatar out">↑</div>
                <div className="list-meta">
                  <strong>{r.beneficiary_name} · {formatTnd(r.amount)}</strong>
                  <span>
                    {r.source_account_type} → {r.beneficiary_rib} · {formatDateTime(r.created_at)}
                    {r.decision_reason && ` · Motif : ${r.decision_reason}`}
                  </span>
                </div>
                <StatusPill status={r.status} kind="transfer" />
              </div>
            ))}
          </div>

          <h3 style={{ marginTop: '1.5rem' }}>Historique des virements</h3>
          <div className="list-clean">
            {transferHistory.length === 0 && (
              <div className="empty-state">Aucun virement pour le moment.</div>
            )}
            {transferHistory.map((tx) => (
              <div key={tx.id} className="list-row">
                <div className={`list-avatar ${tx.amount < 0 ? 'out' : 'in'}`}>
                  {tx.amount < 0 ? '↑' : '↓'}
                </div>
                <div className="list-meta">
                  <strong>{tx.label}</strong>
                  <span>
                    {tx.description} · {new Date(tx.created_at).toLocaleString('fr-FR')}
                  </span>
                </div>
                <div className={`amt ${tx.amount < 0 ? 'out' : 'in'}`}>
                  {tx.amount > 0 ? '+' : ''}
                  {Number(tx.amount).toFixed(2)} TND
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {confirming && (
        <Modal
          title="Confirmer le virement"
          onClose={() => !sending && setConfirming(false)}
          footer={
            <>
              <button className="btn-atb ghost" type="button" disabled={sending} onClick={() => setConfirming(false)}>
                Modifier
              </button>
              <button className="btn-atb" type="button" disabled={sending} onClick={onConfirm}>
                {sending ? 'Envoi…' : 'Confirmer la demande'}
              </button>
            </>
          }
        >
          <dl className="rq-recap">
            <div><dt>Compte source</dt><dd>{source?.account_type} · {source?.account_number}</dd></div>
            <div><dt>Bénéficiaire</dt><dd>{form.beneficiary_name}</dd></div>
            <div><dt>RIB</dt><dd>{form.beneficiary_rib.replace(/\s+/g, '').toUpperCase()}</dd></div>
            <div><dt>Montant</dt><dd>{formatTnd(form.amount)}</dd></div>
            <div><dt>Motif</dt><dd>{form.motif || '—'}</dd></div>
          </dl>
          <p className="rq-note">
            Le virement sera enregistré « En attente de validation ». Le montant ne sera transféré
            qu’après approbation par l’administration.
          </p>
        </Modal>
      )}
    </div>
  );
}
