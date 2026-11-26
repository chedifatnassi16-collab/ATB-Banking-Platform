import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import Logo from './Logo';

const links = [
  { to: '/', label: 'Accueil' },
  { to: '/about', label: 'À propos' },
  { to: '/services', label: 'Services' },
  { to: '/dashboard', label: 'Indicateurs' },
  { to: '/branches', label: 'Agences' },
  { to: '/contact', label: 'Contact' },
  { to: '/espace-bancaire', label: 'Espace bancaire', cta: true },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="container nav">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <Logo variant="nav" />
        </Link>

        <button
          className="menu-btn"
          type="button"
          aria-label="Menu"
          onClick={() => setOpen((v) => !v)}
        >
          Menu
        </button>

        <ul className={`nav-links ${open ? 'open' : ''}`}>
          {links.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `${isActive ? 'active' : ''} ${link.cta ? 'nav-cta' : ''}`
                }
                onClick={() => setOpen(false)}
              >
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}
