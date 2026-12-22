import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { profile } from '../data/profile';
import { projects, categories } from '../data/projects';
import { useGithubData } from '../lib/github';
import ProjectCard from '../components/ProjectCard';
import { FractolPreview, PushSwapPreview, WebservPreview } from '../components/DemoPreviews';
import Icon from '../components/Icon';
import HeroTerminal from '../components/HeroTerminal';
import { usePageTitle } from '../lib/usePageTitle';

function useScrollToSection() {
  const location = useLocation();
  useEffect(() => {
    const target = location.state?.scrollTo;
    if (!target) return;
    if (target === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
    else document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [location.key, location.state]);
}

const LANG_ORDER = ['C', 'C++'];
const byLangOrder = (a, b) => (LANG_ORDER.indexOf(a) + 1 || 99) - (LANG_ORDER.indexOf(b) + 1 || 99);

function Hero({ data }) {
  return (
    <section className="hero" id="top">
      <div className="container hero__grid">
        <div className="hero__text">
          <p className="eyebrow">
            <span className="dot" /> {profile.role}
          </p>
          <h1 className="hero__title">{profile.name}</h1>
          {profile.tagline && <p className="hero__tagline">{profile.tagline}</p>}
          <p className="hero__intro">{profile.intro}</p>
          <div className="hero__actions">
            <Link to="/" state={{ scrollTo: 'projeler' }} className="btn btn--primary">
              Projeleri gör <Icon name="hoverArrow" size={15} className="harrow" />
            </Link>
            <a href={profile.links.github} target="_blank" rel="noreferrer" className="btn btn--ghost">
              <Icon name="github" size={15} /> GitHub
            </a>
          </div>
        </div>

        <HeroTerminal data={data} />
      </div>

      <div className="container">
        <dl className="stats">
          <div><dt>Proje</dt><dd>{projects.length}</dd></div>
          <div><dt>Canlı demo</dt><dd>{projects.filter((p) => p.demo).length}</dd></div>
          <div><dt>Diller</dt><dd>{[...new Set(projects.map((p) => p.lang))].sort(byLangOrder).join(' · ')}</dd></div>
          <div><dt>Takım projesi</dt><dd>{projects.filter((p) => p.team).length}</dd></div>
        </dl>
      </div>
    </section>
  );
}

function Demos() {
  return (
    <section className="section" id="demolar">
      <div className="container">
        <header className="section__head">
          <p className="eyebrow">Tarayıcıda çalıştır</p>
          <h2>Canlı demolar</h2>
          <p className="section__lead">
            Üç projemi satır satır JavaScript’e port ettim. Mantık aynı; çıktılar orijinal programlarla birebir
            karşılaştırılarak doğrulandı. Kurulum yok, derleme yok.
          </p>
        </header>
        <div className="demo-grid">
          <Link to="/demo/webserv" className="card demo-card">
            <div className="demo-card__media">
              <WebservPreview />
              <span className="demo-card__run"><Icon name="play" size={11} /> Çalıştır</span>
            </div>
            <div className="demo-card__body">
              <h3>Webserv <span className="chip">C++ → JS</span></h3>
              <p>Kendi HTTP/1.1 sunucumuza istek gönder. Ham yanıtı, sayfayı ve sunucunun verdiği kararları gör.</p>
            </div>
          </Link>
          <Link to="/demo/fractol" className="card demo-card">
            <div className="demo-card__media">
              <FractolPreview />
              <span className="demo-card__run"><Icon name="play" size={11} /> Çalıştır</span>
            </div>
            <div className="demo-card__body">
              <h3>Fract-ol <span className="chip">C → JS</span></h3>
              <p>Mandelbrot ve Julia kümeleri. İmlecin olduğu yere zoom yap, ok tuşlarıyla gez, kendi Julia sabitini gir.</p>
            </div>
          </Link>
          <Link to="/demo/push-swap" className="card demo-card">
            <div className="demo-card__media">
              <PushSwapPreview />
              <span className="demo-card__run"><Icon name="play" size={11} /> Çalıştır</span>
            </div>
            <div className="demo-card__body">
              <h3>Push_swap <span className="chip">C → JS</span></h3>
              <p>Radix sort’un iki yığın üzerinde yaptığı her hamleyi adım adım izle. 500 sayıya kadar dene, hamleleri say.</p>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}

function CategoryTabs({ active, counts, onChange, resultCount }) {
  const listRef = useRef(null);
  const [indicator, setIndicator] = useState(null);
  const [fade, setFade] = useState(null);

  useEffect(() => {
    const list = listRef.current;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const tab = list.querySelector('[aria-selected="true"]');
        if (tab) {
          const x = tab.offsetLeft;
          const w = tab.offsetWidth;
          setIndicator((prev) => (prev?.x === x && prev?.w === w ? prev : { x, w }));
        }
        const left = list.scrollLeft > 1;
        const right = list.scrollLeft + list.clientWidth < list.scrollWidth - 1;
        setFade(left && right ? 'both' : left ? 'left' : right ? 'right' : null);
      });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(list);
    document.fonts?.ready.then(update);
    list.addEventListener('scroll', update, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      list.removeEventListener('scroll', update);
    };
  }, [active]);

  const select = (id, focus) => {
    onChange(id);
    const tab = listRef.current.querySelector(`#sekme-${id}`);
    if (focus) tab.focus();
    const list = listRef.current;
    if (tab.offsetLeft < list.scrollLeft || tab.offsetLeft + tab.offsetWidth > list.scrollLeft + list.clientWidth) {
      list.scrollTo({ left: tab.offsetLeft - 24, behavior: 'smooth' });
    }
  };

  const onKeyDown = (e) => {
    const i = categories.findIndex((c) => c.id === active);
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: categories.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    select(categories[(next + categories.length) % categories.length].id, true);
  };

  return (
    <div className="tabs">
      <div className="tabs__list" role="tablist" aria-label="Kategori" ref={listRef} onKeyDown={onKeyDown} data-fade={fade ?? undefined}>
        {categories.map((c) => (
          <button
            key={c.id}
            id={`sekme-${c.id}`}
            role="tab"
            aria-selected={active === c.id}
            aria-controls="proje-listesi"
            tabIndex={active === c.id ? 0 : -1}
            className={`tab ${active === c.id ? 'is-active' : ''}`}
            onClick={() => select(c.id)}
          >
            {c.label} <span className="tab__count">{counts[c.id] ?? 0}</span>
          </button>
        ))}
        {indicator && (
          <span className="tabs__indicator" style={{ width: indicator.w, transform: `translateX(${indicator.x}px)` }} aria-hidden="true" />
        )}
      </div>
      <span className="tabs__result" aria-live="polite">
        {resultCount} proje
      </span>
    </div>
  );
}

function Projects({ data }) {
  const [filter, setFilter] = useState('all');
  const counts = useMemo(() => {
    const c = { all: projects.length };
    for (const p of projects) for (const cat of p.categories) c[cat] = (c[cat] ?? 0) + 1;
    return c;
  }, []);
  const shown = filter === 'all' ? projects : projects.filter((p) => p.categories.includes(filter));

  return (
    <section className="section" id="projeler">
      <div className="container">
        <header className="section__head">
          <p className="eyebrow" lang="en">GitHub</p>
          <h2>Projeler</h2>
          <p className="section__lead">
            42’de C ve C++ ile yazdığım projeler ve Python ile geliştirdiğim backend. Her projenin nasıl
            çalıştığını detay sayfasında görebilirsin.
          </p>
        </header>

        <CategoryTabs active={filter} counts={counts} onChange={setFilter} resultCount={shown.length} />

        <div className="project-grid" id="proje-listesi" role="tabpanel" aria-labelledby={`sekme-${filter}`}>
          {shown.map((p) => (
            <ProjectCard key={p.slug} project={p} index={projects.indexOf(p)} repo={data?.repos?.[p.repo]} isPrivate={Boolean(data) && !data.repos?.[p.repo]} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Education({ items }) {
  return (
    <div className="card edu">
      <h3 className="card-title">Eğitim</h3>
      <ol>
        {items.map((item) => (
          <li key={item.title}>
            <span className="edu__period">{item.period}</span>
            <span className="edu__body">
              <span className="edu__title">{item.title}</span>
              <span className="edu__subtitle">{item.subtitle}</span>
              {item.text && <span className="edu__text">{item.text}</span>}
              {item.points && (
                <ul className="edu__points">
                  {item.points.map(([label, text]) => (
                    <li key={label}>
                      <strong>{label}:</strong> {text}
                    </li>
                  ))}
                </ul>
              )}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function About() {
  return (
    <section className="section" id="hakkimda">
      <div className="container about">
        <div>
          <p className="eyebrow">Hakkımda</p>
          <h2>Merhaba, ben {profile.name.split(' ')[0]}.</h2>
          {profile.about.map((p, i) => (
            <p key={i} className="about__p">{p}</p>
          ))}
          {profile.location && <p className="meta">{profile.location}</p>}
          <Education items={profile.education} />
        </div>
        <div className="card about__card">
          <h3 className="card-title">Odak alanları</h3>
          <ul className="checklist">
            {profile.focus.map((f) => <li key={f}>{f}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}

function EmailBox({ user, domain }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  const address = `${user}@${domain}`;
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
    } catch {
      const field = document.createElement('textarea');
      field.value = address;
      document.body.append(field);
      field.select();
      document.execCommand('copy');
      field.remove();
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="email-box">
      <a className="email-box__link" href={`mailto:${address}`}>
        <Icon name="mail" size={15} />
        <span>
          {user}@<wbr />
          {domain}
        </span>
      </a>
      <button
        type="button"
        className={`email-box__copy${copied ? ' is-copied' : ''}`}
        onClick={copy}
        aria-label="E-posta adresini kopyala"
      >
        <span className="email-box__stack" aria-hidden="true">
          <span className="email-box__state">
            <Icon name="copy" size={14} />
            <span className="email-box__label">Kopyala</span>
          </span>
          <span className="email-box__state email-box__state--done">
            <Icon name="check" size={14} />
            <span className="email-box__label">Kopyalandı</span>
          </span>
        </span>
      </button>
      <span className="sr-only" aria-live="polite">{copied ? 'E-posta adresi kopyalandı' : ''}</span>
    </div>
  );
}

function Contact() {
  const { github, linkedin, email } = profile.links;
  return (
    <section className="section" id="iletisim">
      <div className="container">
        <div className="card contact">
          <div>
            <p className="eyebrow">İletişim</p>
            <h2>Birlikte bir şeyler yapalım</h2>
            <p className="section__lead">İş fırsatları, ortak projeler ya da sadece kod üzerine sohbet için bana ulaşabilirsin.</p>
            {profile.availability && (
              <p className="contact__status">
                <span className="dot" /> {profile.availability}
              </p>
            )}
          </div>
          <div className="contact__actions">
            {email?.user && email?.domain && <EmailBox user={email.user} domain={email.domain} />}
            <div className="contact__links">
              {linkedin && (
                <a className="btn btn--ghost btn--linkedin" href={linkedin} target="_blank" rel="noreferrer">
                  <Icon name="linkedin" size={15} /> LinkedIn
                </a>
              )}
              <a className="btn btn--ghost" href={github} target="_blank" rel="noreferrer">
                <Icon name="github" size={15} /> GitHub
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  usePageTitle();
  const data = useGithubData();
  useScrollToSection();
  return (
    <>
      <Hero data={data} />
      <Demos />
      <Projects data={data} />
      <About />
      <Contact />
    </>
  );
}
