import { useEffect, useRef, useState } from 'react';
import { askLoanAssistant, fetchClientLoans, requestLoan } from '../../api/client';

const PRODUCTS = [
  {
    name: 'Crédit Sakan',
    desc: 'Habitat · taux indicatif 7,5%',
  },
  {
    name: 'Crédit Mounassib',
    desc: 'Études & rentrée scolaire',
  },
  {
    name: 'Crédit personnel',
    desc: 'Projets & besoins divers',
  },
];

const STARTER_QUESTIONS = [
  'Quelle différence entre Sakan, Mounassib et personnel ?',
  'Quels documents pour un Crédit Sakan ?',
  'Comment estimer ma mensualité ?',
  'Puis-je faire une demande en ligne ?',
  'Quel prêt pour financer mes études ?',
];

export default function LoansPage() {
  const [loans, setLoans] = useState([]);
  const [form, setForm] = useState({ product: 'Crédit Sakan', amount: '', duration: '36' });
  const [msg, setMsg] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [suggestions, setSuggestions] = useState(STARTER_QUESTIONS);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Bonjour, je suis Assistant Prêts ATB. Choisissez une suggestion ou posez votre question sur Sakan, Mounassib, documents ou mensualités.',
      suggestions: STARTER_QUESTIONS,
    },
  ]);
  const chatEndRef = useRef(null);

  const load = () => fetchClientLoans().then((d) => setLoans(d.loans || []));

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatBusy, suggestions]);

  const estimate =
    form.amount && Number(form.amount) > 0
      ? (Number(form.amount) * (1 + 0.075 * (Number(form.duration) / 12))) /
        Number(form.duration)
      : null;

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      await requestLoan({ product: form.product, amount: Number(form.amount) });
      setMsg('Demande envoyée. Suivi disponible côté notifications / admin.');
      setForm((p) => ({ ...p, amount: '' }));
      load();
    } catch {
      setMsg('Impossible d’envoyer la demande.');
    }
  };

  const sendChat = async (rawText) => {
    const text = String(rawText || '').trim();
    if (!text || chatBusy) return;
    const nextHistory = [...messages, { role: 'user', content: text }];
    setMessages(nextHistory);
    setChatInput('');
    setSuggestions([]);
    setChatBusy(true);
    try {
      const data = await askLoanAssistant({ message: text, history: nextHistory });
      const nextSuggestions = data.suggestions?.length ? data.suggestions : STARTER_QUESTIONS.slice(0, 3);
      setSuggestions(nextSuggestions);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply,
          source: data.source,
          suggestions: nextSuggestions,
        },
      ]);
    } catch {
      const fallback = STARTER_QUESTIONS.slice(0, 3);
      setSuggestions(fallback);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Assistant indisponible. Réessayez ou choisissez une suggestion.',
          source: 'local',
          suggestions: fallback,
        },
      ]);
    } finally {
      setChatBusy(false);
    }
  };

  return (
    <div>
      <div className="cp-head">
        <div>
          <h1>Prêts</h1>
          <p>Crédits en cours, simulation et Assistant Prêts.</p>
        </div>
      </div>

      <div className="loan-products">
        {PRODUCTS.map((p) => (
          <button
            key={p.name}
            type="button"
            className={`product-tile ${form.product === p.name ? 'active' : ''}`}
            onClick={() => setForm((f) => ({ ...f, product: p.name }))}
          >
            <strong>{p.name}</strong>
            <span>{p.desc}</span>
          </button>
        ))}
      </div>

      <div className="cp-card" style={{ marginBottom: '1rem' }}>
        <h3>Mes crédits</h3>
        {loans.length === 0 && <div className="empty-state">Aucun crédit en cours.</div>}
        {loans.map((loan) => {
          const progress = Math.min(
            100,
            Math.round(((loan.amount - loan.remaining) / loan.amount) * 100)
          );
          return (
            <div key={loan.id} style={{ marginBottom: '0.9rem' }}>
              <div className="list-row" style={{ border: 0, paddingInline: 0 }}>
                <div className="list-avatar">P</div>
                <div className="list-meta">
                  <strong>{loan.product}</strong>
                  <span>
                    Restant {loan.remaining} / {loan.amount} TND · Taux {loan.rate}%
                  </span>
                </div>
                <span className="pill neutral">{loan.status}</span>
              </div>
              <div className="loan-progress">
                <i style={{ width: `${progress}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="loans-layout">
        <div className="cp-card">
          <h3>Demander un prêt</h3>
          <form className="form-stack" onSubmit={onSubmit}>
            <label>
              Produit
              <select
                value={form.product}
                onChange={(e) => setForm((p) => ({ ...p, product: e.target.value }))}
              >
                {PRODUCTS.map((p) => (
                  <option key={p.name}>{p.name}</option>
                ))}
              </select>
            </label>
            <div className="form-row-2">
              <label>
                Montant (TND)
                <input
                  type="number"
                  min="500"
                  value={form.amount}
                  onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                  required
                />
              </label>
              <label>
                Durée (mois)
                <select
                  value={form.duration}
                  onChange={(e) => setForm((p) => ({ ...p, duration: e.target.value }))}
                >
                  <option value="12">12</option>
                  <option value="24">24</option>
                  <option value="36">36</option>
                  <option value="60">60</option>
                </select>
              </label>
            </div>
            {estimate && (
              <div className="alert-box ok">
                Mensualité estimative : <strong>{estimate.toFixed(2)} TND</strong>
              </div>
            )}
            {msg && <div className="alert-box ok">{msg}</div>}
            <button className="btn-atb" type="submit">
              Envoyer la demande
            </button>
          </form>
        </div>

        <div className="cp-card assistant-box">
          <h3>Assistant Prêts</h3>
          <p className="list-meta" style={{ marginBottom: '0.7rem' }}>
            <span>Suggestions + réponses guidées · API gratuite en secours enrichi</span>
          </p>
          <div className="chat-window">
            {messages.map((m, idx) => (
              <div key={idx} className={`chat-bubble ${m.role}`}>
                <div>{m.content}</div>
                {m.source && m.role === 'assistant' && (
                  <small>{m.source === 'api' ? 'API' : 'Local'}</small>
                )}
              </div>
            ))}
            {chatBusy && <div className="chat-bubble assistant">Assistant écrit…</div>}
            <div ref={chatEndRef} />
          </div>

          {!chatBusy && suggestions.length > 0 && (
            <div className="chat-suggestions">
              <span className="chat-suggestions-label">
                {messages.length <= 1 ? 'Questions suggérées' : 'Continuer avec'}
              </span>
              <div className="chat-suggestion-list">
                {suggestions.map((q) => (
                  <button key={q} type="button" className="chat-chip" onClick={() => sendChat(q)}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form
            className="chat-form"
            onSubmit={(e) => {
              e.preventDefault();
              sendChat(chatInput);
            }}
          >
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ou écrivez votre question…"
              disabled={chatBusy}
            />
            <button className="btn-atb" type="submit" disabled={chatBusy || !chatInput.trim()}>
              Envoyer
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
