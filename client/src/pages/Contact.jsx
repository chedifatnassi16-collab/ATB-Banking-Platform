import { useState } from 'react';
import { sendContact } from '../api/client';

const initial = {
  full_name: '',
  email: '',
  subject: '',
  message: '',
};

export default function Contact() {
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState({ type: '', text: '' });
  const [sending, setSending] = useState(false);

  const onChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setStatus({ type: '', text: '' });
    try {
      await sendContact(form);
      setStatus({
        type: 'success',
        text: 'Message envoyé. Notre équipe vous répondra sous peu.',
      });
      setForm(initial);
    } catch {
      setStatus({
        type: 'error',
        text: 'Échec de l’envoi. Vérifiez que le serveur API est démarré.',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="section page-banner">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Contact</span>
          <h1>Écrire à ATB</h1>
          <p>Une question sur un produit, une agence ou un projet ? Envoyez-nous un message.</p>
        </div>

        <div className="contact-layout">
          <div className="panel">
            <h3>Coordonnées</h3>
            <ul className="timeline">
              <li>
                <time>Siège</time>
                <div>9 rue Hédi Nouira, Tunis</div>
              </li>
              <li>
                <time>Tél.</time>
                <div>+216 71 351 311</div>
              </li>
              <li>
                <time>Web</time>
                <div>www.atb.tn</div>
              </li>
              <li>
                <time>Horaires</time>
                <div>Lun–Ven · 8h00 – 16h30</div>
              </li>
            </ul>
          </div>

          <div className="panel">
            <form className="form" onSubmit={onSubmit}>
              <label>
                Nom complet
                <input
                  name="full_name"
                  value={form.full_name}
                  onChange={onChange}
                  required
                  placeholder="Votre nom"
                />
              </label>
              <label>
                Email
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={onChange}
                  required
                  placeholder="vous@email.com"
                />
              </label>
              <label>
                Sujet
                <input
                  name="subject"
                  value={form.subject}
                  onChange={onChange}
                  required
                  placeholder="Objet du message"
                />
              </label>
              <label>
                Message
                <textarea
                  name="message"
                  value={form.message}
                  onChange={onChange}
                  required
                  placeholder="Votre message…"
                />
              </label>

              {status.text && (
                <div className={`alert ${status.type}`}>{status.text}</div>
              )}

              <button className="btn btn-primary" type="submit" disabled={sending}>
                {sending ? 'Envoi…' : 'Envoyer le message'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
