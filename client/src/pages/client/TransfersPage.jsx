import { useEffect, useMemo, useState } from 'react';
import {
  createTransfer,
  fetchClientOverview,
  fetchClientTransactions,
} from '../../api/client';

const QUICK = [
  { beneficiary: 'STEG Tunisie', motif: 'facture électricité' },
  { beneficiary: 'Loyer appartement', motif: 'loyer' },
  { beneficiary: 'Sara Trabelsi', motif: 'remboursement' },
];

export default function TransfersPage() {
  const [form, setForm] = useState({ beneficiary: '', amount: '', motif: '' });
  const [message, setMessage] = useState({ type: '', text: '' });
  const [balance, setBalance] = useState(null);
  const [txs, setTxs] = useState([]);
  const [sending, setSending] = useState(false);

  const load = () =>
    Promise.all([fetchClientOverview(), fetchClientTransactions()]).then(
      ([overview, transactions]) => {
        setBalance(overview.account?.balance);
        setTxs(transactions);
      }
    );

  useEffect(() => {
    load();
  }, []);

  const transferHistory = useMemo(
    () => txs.filter((t) => String(t.type || '').includes('virement')),
    [txs]
  );

  const onChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setMessage({ type: '', text: '' });
    try {
      const result = await createTransfer({
        beneficiary: form.beneficiary,
        amount: Number(form.amount),
        motif: form.motif,
      });
      setBalance(result.account.balance);
      setForm({ beneficiary: '', amount: '', motif: '' });
      setMessage({ type: 'ok', text: 'Virement effectué avec succès.' });
      load();
    } catch (err) {
      setMessage({
        type: 'err',
        text: err.response?.data?.error || 'Échec du virement.',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <div className="cp-head">
        <div>
          <h1>Virements</h1>
          <p>Envoyez de l’argent et suivez vos virements récents.</p>
        </div>
        {balance != null && (
          <div className="stat-tile accent" style={{ minHeight: 'auto', padding: '0.85rem 1rem' }}>
            <div className="lbl"><span>Solde</span></div>
            <div className="val" style={{ fontSize: '1.15rem' }}>
              {Number(balance).toFixed(2)} TND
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
                key={q.beneficiary}
                type="button"
                className="chip-btn"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    beneficiary: q.beneficiary,
                    motif: q.motif,
                  }))
                }
              >
                {q.beneficiary}
              </button>
            ))}
          </div>
          <form className="form-stack" onSubmit={onSubmit}>
            <label>
              Bénéficiaire / RIB
              <input
                name="beneficiary"
                value={form.beneficiary}
                onChange={onChange}
                required
                placeholder="Nom ou RIB TN59..."
              />
            </label>
            <div className="form-row-2">
              <label>
                Montant (TND)
                <input
                  name="amount"
                  type="number"
                  min="1"
                  step="0.01"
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
                  placeholder="ex. loyer"
                />
              </label>
            </div>
            {message.text && (
              <div className={`alert-box ${message.type}`}>{message.text}</div>
            )}
            <button className="btn-atb" type="submit" disabled={sending}>
              {sending ? 'Envoi…' : 'Confirmer le virement'}
            </button>
          </form>
        </div>

        <div className="cp-card">
          <h3>Historique des virements</h3>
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
    </div>
  );
}
