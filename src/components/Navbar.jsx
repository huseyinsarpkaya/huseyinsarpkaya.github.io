import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { profile } from '../data/profile';
import Icon from './Icon';
import logo from '../assets/logo.svg';

const links = [
  { id: 'demolar', label: 'Demolar' },
  { id: 'projeler', label: 'Projeler' },
  { id: 'hakkimda', label: 'Hakkımda' },
  { id: 'iletisim', label: 'İletişim' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.key]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`nav ${scrolled ? 'nav--scrolled' : ''}`}>
      <div className="container nav__inner">
        <Link to="/" state={{ scrollTo: 'top' }} className="nav__brand">
          <img src={logo} className="nav__logo" width="30" height="30" alt="" />
          <span>{profile.name}</span>
        </Link>

        <nav className={`nav__links ${open ? 'is-open' : ''}`} aria-label="Ana menü">
          {links.map((l) => (
            <Link key={l.id} to="/" state={{ scrollTo: l.id }} className="nav__link">
              {l.label}
            </Link>
          ))}
          <a className="nav__link nav__link--icon" href={profile.links.github} target="_blank" rel="noreferrer">
            <Icon name="github" size={15} />
            <span>GitHub</span>
          </a>
        </nav>

        <button
          className="nav__toggle"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? 'Menüyü kapat' : 'Menüyü aç'}
          aria-expanded={open}
        >
          <Icon name={open ? 'close' : 'menu'} size={20} />
        </button>
      </div>
    </header>
  );
}
