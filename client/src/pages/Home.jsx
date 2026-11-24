import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchStats } from '../api/client';

// Le bloc Connexion / Inscription (onglets, formulaires, « Pourquoi ouvrir
// un compte ATB ? ») est désormais sur sa page dédiée : pages/EspaceBancaire.jsx.

export default function Home() {
  const [latest, setLatest] = useState(null);

  useEffect(() => {
    fetchStats()
      .then((stats) => setLatest(stats[stats.length - 1]))
      .catch(() => {});
  }, []);

  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <img src="/atb-logo.png" alt="ATB — البنك العربي لتونس" className="atb-logo atb-logo--hero" />
          <h1>La banque partenaire de vos projets en Tunisie</h1>
          <p>
            Arab Tunisian Bank — services bancaires, digital banking et financement pour
            particuliers, PME et entreprises.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary" to="/espace-bancaire">
              Connexion / Inscription
            </Link>
            <Link className="btn btn-ghost" to="/services">
              Découvrir nos services
            </Link>
          </div>
        </div>
      </section>

      {/* Espace sous les cartes (assuré auparavant par le bloc Connexion / Inscription) */}
      <div className="container" style={{ paddingBottom: '4.5rem' }}>
        <div className="stats-strip">
          <div className="stat" style={{ animationDelay: '0.05s' }}>
            <strong>{latest?.branches ?? '108+'}</strong>
            <span>Agences en Tunisie</span>
          </div>
          <div className="stat" style={{ animationDelay: '0.12s' }}>
            <strong>{latest?.employees ?? '1 600+'}</strong>
            <span>Collaborateurs</span>
          </div>
          <div className="stat" style={{ animationDelay: '0.18s' }}>
            <strong>150 MDT</strong>
            <span>Capital social</span>
          </div>
          <div className="stat" style={{ animationDelay: '0.24s' }}>
            <strong>1982</strong>
            <span>Année de création</span>
          </div>
        </div>
      </div>
    </>
  );
}
