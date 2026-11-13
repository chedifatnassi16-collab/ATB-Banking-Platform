import { Link } from 'react-router-dom';
import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <Logo variant="footer" />
          <p>
            L’Arab Tunisian Bank accompagne les particuliers, les professionnels et les
            entreprises depuis 1982, au sein du groupe Arab Bank.
          </p>
        </div>
        <div>
          <h4>Navigation</h4>
          <ul>
            <li><Link to="/services">Services</Link></li>
            <li><Link to="/dashboard">Indicateurs</Link></li>
            <li><Link to="/branches">Réseau d’agences</Link></li>
            <li><Link to="/contact">Nous contacter</Link></li>
          </ul>
        </div>
        <div>
          <h4>Coordonnées</h4>
          <ul>
            <li>9 rue Hédi Nouira, Tunis</li>
            <li>+216 71 351 311</li>
            <li>www.atb.tn</li>
            <li>BVMT: ATB</li>
          </ul>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} Arab Tunisian Bank — projet démonstratif PFE</span>
        <span>Données financières à titre illustratif</span>
      </div>
    </footer>
  );
}
