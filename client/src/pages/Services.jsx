import { useEffect, useState } from 'react';
import { fetchServices } from '../api/client';

export default function Services() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchServices()
      .then(setServices)
      .catch(() => setError('Impossible de charger les services.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="section page-banner">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Offre</span>
          <h1>Services bancaires ATB</h1>
          <p>
            Comptes, crédits, cartes, banque digitale et solutions entreprises pour tous vos
            besoins financiers.
          </p>
        </div>

        {loading && <div className="loading">Chargement des services…</div>}
        {error && <div className="error-state">{error}</div>}

        {!loading && !error && (
          <div className="service-grid">
            {services.map((service) => (
              <article key={service.id} className="service-item">
                <span className="tag">{service.category}</span>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
