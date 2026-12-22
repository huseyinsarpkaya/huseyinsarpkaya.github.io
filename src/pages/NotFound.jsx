import { Link } from 'react-router-dom';
import { usePageTitle } from '../lib/usePageTitle';

export default function NotFound() {
  usePageTitle('Sayfa bulunamadı');
  return (
    <section className="page container not-found">
      <pre className="code"><code>$ cd bu-sayfa{'\n'}cd: no such file or directory: bu-sayfa</code></pre>
      <h1>Sayfa bulunamadı</h1>
      <Link to="/" className="btn btn--primary">Ana sayfaya dön</Link>
    </section>
  );
}
