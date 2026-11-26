import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { createAccountRequest, fetchAccountRequestEligibility } from '../../api/client';
import { StatusPill, formatDateTime, formatTnd } from '../../components/Requests';

const CARD_TYPES = ['Carte ATB Classic', 'Carte ATB Gold', 'Carte E-Pay'];

const EMPTY = {
  card_type: 'Carte ATB Classic',
  profession: '',
  monthly_income: '',
  address: '',
  purpose: '',
  accept_terms: false,
};

export default function CompteCourantPage() {
  const [elig, setElig] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [step, setStep] = useState('form'); // form | recap | sent
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => fetchAccountRequestEligibility().then(setElig);

  useEffect(() => {
    load();
  }, []);

  if (!elig) return <div className="empty-state">Chargement…</div>;

  const p = elig.profile;
  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  const onReview = (e) => {
    e.preventDefault();
    setError('');
    if (!form.accept_terms) return setError('Veuillez accepter les conditions.');
    setStep('recap');
  };

  const onConfirm = async () => {
    setBusy(true);
    setError('');
    try {
      await createAccountRequest({ ...form, monthly_income: Number(form.monthly_income) });
      setStep('sent');
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Envoi impossible.');
      setStep('form');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="cp-head">
        <div>
          <h1>Ouvrir un compte Courant</h1>
          <p>Demande d’ouverture de compte Courant et de carte, liée à votre profil existant.</p>
        </div>
        <Link className="btn-atb ghost" to="/client/demandes">
          Mes demandes
        </Link>
      </div>

      {step === 'sent' && (
        <div className="alert-box ok" style={{ marginBottom: '1rem' }}>
          Votre demande a été envoyée à l’administration. Vous serez notifié de la décision.
        </div>
      )}

      {!elig.eligible && step !== 'sent' && (
        <div className="cp-card">
          <h3>Demande indisponible</h3>
          <p>{elig.reason}</p>
          {elig.pending_request && (
            <div className="list-row">
              <div className="list-meta">
                <strong>Demande de compte Courant · {elig.pending_request.card_type}</strong>
                <span>Envoyée le {formatDateTime(elig.pending_request.created_at)}</span>
              </div>
              <StatusPill status={elig.pending_request.status} />
            </div>
          )}
        </div>
      )}

      {elig.eligible && step !== 'sent' && (
        <div className="cp-grid-2">
          <div className="cp-card">
            <div className="rq-steps">
              <span className={step === 'form' ? 'active' : ''}>1. Informations</span>
              <span>›</span>
              <span className={step === 'recap' ? 'active' : ''}>2. Récapitulatif</span>
            </div>

            {step === 'form' && (
              <form className="form-stack" onSubmit={onReview}>
                <label>
                  Type de carte souhaitée
                  <select name="card_type" value={form.card_type} onChange={onChange}>
                    {CARD_TYPES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <div className="form-row-2">
                  <label>
                    Profession
                    <input name="profession" value={form.profession} onChange={onChange} required minLength={2} />
                  </label>
                  <label>
                    Revenu mensuel (TND)
                    <input
                      name="monthly_income"
                      type="number"
                      min="0"
                      step="0.001"
                      value={form.monthly_income}
                      onChange={onChange}
                      required
                    />
                  </label>
                </div>
                <label>
                  Adresse complète
                  <input name="address" value={form.address} onChange={onChange} required minLength={5} />
                </label>
                <label>
                  Usage prévu du compte (facultatif)
                  <input
                    name="purpose"
                    value={form.purpose}
                    onChange={onChange}
                    maxLength={500}
                    placeholder="ex. domiciliation du salaire"
                  />
                </label>
                <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', justifyContent: 'flex-start' }}>
                  <input
                    type="checkbox"
                    name="accept_terms"
                    checked={form.accept_terms}
                    onChange={onChange}
                    style={{ width: 'auto', flex: 'none' }}
                  />
                  J’accepte les conditions d’ouverture de compte ATB.
                </label>
                {error && <div className="alert-box err">{error}</div>}
                <button className="btn-atb" type="submit">Voir le récapitulatif</button>
              </form>
            )}

            {step === 'recap' && (
              <div className="form-stack">
                <dl className="rq-recap">
                  <div><dt>Client</dt><dd>{p.full_name}</dd></div>
                  <div><dt>Email</dt><dd>{p.email}</dd></div>
                  <div><dt>Téléphone</dt><dd>{p.phone || '—'}</dd></div>
                  <div><dt>Compte Épargne</dt><dd>{elig.savings_account?.account_number}</dd></div>
                  <div><dt>Nouveau compte</dt><dd>Compte Courant</dd></div>
                  <div><dt>Carte</dt><dd>{form.card_type}</dd></div>
                  <div><dt>Profession</dt><dd>{form.profession}</dd></div>
                  <div><dt>Revenu mensuel</dt><dd>{formatTnd(form.monthly_income)}</dd></div>
                  <div><dt>Adresse</dt><dd>{form.address}</dd></div>
                  <div><dt>Usage prévu</dt><dd>{form.purpose || '—'}</dd></div>
                </dl>
                {error && <div className="alert-box err">{error}</div>}
                <div className="cp-actions">
                  <button className="btn-atb ghost" type="button" disabled={busy} onClick={() => setStep('form')}>
                    Modifier
                  </button>
                  <button className="btn-atb" type="button" disabled={busy} onClick={onConfirm}>
                    {busy ? 'Envoi…' : 'Confirmer et envoyer'}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="cp-card">
            <h3>Vos informations (profil existant)</h3>
            <p className="rq-note">
              Ces informations sont reprises de votre profil : aucune nouvelle inscription n’est nécessaire.
            </p>
            <dl className="rq-recap">
              <div><dt>Nom</dt><dd>{p.full_name}</dd></div>
              <div><dt>Email</dt><dd>{p.email}</dd></div>
              <div><dt>Téléphone</dt><dd>{p.phone || '—'}</dd></div>
              <div><dt>Ville</dt><dd>{p.city || '—'}</dd></div>
              <div>
                <dt>Compte Épargne</dt>
                <dd>{elig.savings_account?.account_number} · {formatTnd(elig.savings_account?.balance)}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
