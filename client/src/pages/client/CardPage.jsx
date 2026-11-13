import { useEffect, useState } from 'react';
import { fetchClientCard, toggleClientCard } from '../../api/client';

export default function CardPage() {
  const [card, setCard] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [showDigits, setShowDigits] = useState(false);

  useEffect(() => {
    fetchClientCard().then(setCard);
  }, []);

  if (!card) return <div className="empty-state">Chargement…</div>;

  const active = card.status === 'active';

  const onToggle = async () => {
    setBusy(true);
    setMsg('');
    try {
      const updated = await toggleClientCard();
      setCard(updated);
      setMsg(updated.status === 'active' ? 'Carte réactivée.' : 'Carte bloquée temporairement.');
    } catch (err) {
      setMsg(err.response?.data?.error || 'Action impossible.');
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
        <button className="btn-atb" type="button" disabled={busy} onClick={onToggle}>
          {busy ? '…' : active ? 'Bloquer la carte' : 'Réactiver la carte'}
        </button>
      </div>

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
          {msg && <div className={`alert-box ${msg.includes('impossible') ? 'err' : 'ok'}`}>{msg}</div>}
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
    </div>
  );
}
