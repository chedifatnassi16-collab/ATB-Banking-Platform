import { useEffect, useMemo, useState } from 'react';
import { fetchClientOverview, fetchClientTransactions } from '../../api/client';

export default function AccountPage() {
  const [account, setAccount] = useState(null);
  const [txs, setTxs] = useState([]);
  const [filter, setFilter] = useState('all');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    Promise.all([fetchClientOverview(), fetchClientTransactions()]).then(
      ([overview, transactions]) => {
        setAccount(overview.account);
        setTxs(transactions);
      }
    );
  }, []);

  const filtered = useMemo(() => {
    if (filter === 'in') return txs.filter((t) => t.amount > 0);
    if (filter === 'out') return txs.filter((t) => t.amount < 0);
    return txs;
  }, [txs, filter]);

  const totals = useMemo(() => {
    const incoming = txs.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
    const outgoing = txs.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
    return { incoming, outgoing };
  }, [txs]);

  if (!account) return <div className="empty-state">Chargement…</div>;

  const copyRib = async () => {
    await navigator.clipboard?.writeText(account.rib);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div>
      <div className="cp-head">
        <div>
          <h1>Gestion de compte</h1>
          <p>Détails du compte, RIB et historique filtré.</p>
        </div>
        <button className="btn-atb ghost" type="button" onClick={copyRib}>
          {copied ? 'RIB copié ✓' : 'Copier le RIB'}
        </button>
      </div>

      <div className="cp-grid-3">
        <div className="stat-tile">
          <div className="lbl"><span>Type</span><span className="ico">▭</span></div>
          <div className="val">{account.account_type}</div>
        </div>
        <div className="stat-tile">
          <div className="lbl"><span>N° compte</span><span className="ico">#</span></div>
          <div className="val" style={{ fontSize: '1.05rem', fontFamily: 'ui-monospace, Consolas, monospace' }}>
            {account.account_number}
          </div>
        </div>
        <div className="stat-tile accent">
          <div className="lbl"><span>Solde</span><span className="ico">★</span></div>
          <div className="val">{Number(account.balance).toFixed(2)} TND</div>
        </div>
      </div>

      <div className="rib-full">
        <div>
          <span>RIB</span>
          <strong>{account.rib}</strong>
        </div>
        <span className="pill ok">Compte actif</span>
      </div>

      <div className="cp-grid-2">
        <div className="cp-card">
          <h3>Résumé du mois</h3>
          <div className="list-row">
            <div className="list-avatar in">↓</div>
            <div className="list-meta"><strong>Entrées</strong><span>Crédits reçus</span></div>
            <div className="amt in">+{totals.incoming.toFixed(2)} TND</div>
          </div>
          <div className="list-row">
            <div className="list-avatar out">↑</div>
            <div className="list-meta"><strong>Sorties</strong><span>Paiements & virements</span></div>
            <div className="amt out">-{totals.outgoing.toFixed(2)} TND</div>
          </div>
        </div>

        <div className="cp-card">
          <h3>Historique</h3>
          <div className="filter-row">
            {[
              ['all', 'Tous'],
              ['in', 'Entrées'],
              ['out', 'Sorties'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`chip-btn ${filter === key ? 'active' : ''}`}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="list-clean">
            {filtered.length === 0 && <div className="empty-state">Aucune opération.</div>}
            {filtered.map((tx) => (
              <div key={tx.id} className="list-row">
                <div className={`list-avatar ${tx.amount < 0 ? 'out' : 'in'}`}>
                  {tx.amount < 0 ? '↑' : '↓'}
                </div>
                <div className="list-meta">
                  <strong>{tx.label}</strong>
                  <span>{tx.description} · {new Date(tx.created_at).toLocaleString('fr-FR')}</span>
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
