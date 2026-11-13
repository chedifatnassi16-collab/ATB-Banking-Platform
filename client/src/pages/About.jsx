export default function About() {
  return (
    <section className="section page-banner">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">À propos</span>
          <h1>Arab Tunisian Bank</h1>
          <p>
            Banque commerciale de droit tunisien créée le 30 juin 1982 par l’intégration de
            l’agence de Tunis d’Arab Bank Plc et l’apport d’investisseurs tunisiens.
          </p>
        </div>

        <div className="feature-grid">
          <div className="panel">
            <h3>Héritage du groupe Arab Bank</h3>
            <p>
              L’Arab Bank a été fondée en 1930 par Abdul Hameed Shoman. Le groupe compte
              aujourd’hui des centaines d’agences dans de nombreux pays. En Tunisie, l’ATB
              poursuit cette mission de service bancaire au service de l’économie nationale.
            </p>
            <p>
              Cotée à la Bourse de Tunis (BVMT: ATB), la banque propose une gamme complète de
              solutions pour les particuliers, les professionnels et les entreprises.
            </p>
          </div>

          <div className="panel">
            <h3>Chiffres clés</h3>
            <ul className="timeline">
              <li>
                <time>1982</time>
                <div>Création de l’Arab Tunisian Bank.</div>
              </li>
              <li>
                <time>Capital</time>
                <div>150 millions de dinars.</div>
              </li>
              <li>
                <time>Actionnaire</time>
                <div>Arab Bank Plc détient 64,24 % du capital.</div>
              </li>
              <li>
                <time>Réseau</time>
                <div>Plus de 100 agences et plus de 1 600 collaborateurs.</div>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
