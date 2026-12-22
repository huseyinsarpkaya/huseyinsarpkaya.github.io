import { profile } from '../data/profile';
import { useGithubData, formatMonth } from '../lib/github';
import logo from '../assets/logo.svg';

export default function Footer() {
  const data = useGithubData();
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <span className="footer__brand">
          <img src={logo} width="18" height="18" alt="" />© {new Date().getFullYear()} {profile.name}
        </span>
        <span className="footer__meta">
          React + Vite · GitHub Pages
          {data && <> · GitHub verisi: {formatMonth(data.generatedAt)}</>}
        </span>
      </div>
    </footer>
  );
}
