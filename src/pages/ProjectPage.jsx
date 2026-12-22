import { Link, useParams } from 'react-router-dom';
import { projects, getProject } from '../data/projects';
import { useGithubData, formatMonth } from '../lib/github';
import { LangBadge } from '../components/ProjectCard';
import Icon from '../components/Icon';
import NotFound from './NotFound';
import { RadixPassFigure, MoveCompareFigure } from '../components/figures/PushSwapFigures';
import { TableFigure, TimelineFigure } from '../components/figures/PhilosopherFigures';
import { SetsFigure, PaletteFigure } from '../components/figures/FractolFigures';
import { PipelineFigure, FeaturesFigure } from '../components/figures/MinishellFigures';
import { RoutingFigure, LoadFigure } from '../components/figures/WebservFigures';
import { ModulesFigure, CloseupsFigure } from '../components/figures/CppFigures';
import { SignalsFigure, MessageFigure } from '../components/figures/MinitalkFigures';
import { CallsFigure, TestsFigure } from '../components/figures/GnlFigures';
import { DispatchFigure, CompareFigure } from '../components/figures/PrintfFigures';
import { MapFigure, InternalsFigure } from '../components/figures/LibftFigures';
import { usePageTitle } from '../lib/usePageTitle';

const FIGURES = {
  'pushswap-radix': RadixPassFigure,
  'pushswap-moves': MoveCompareFigure,
  'philo-table': TableFigure,
  'philo-timeline': TimelineFigure,
  'fractol-sets': SetsFigure,
  'fractol-palette': PaletteFigure,
  'minishell-pipeline': PipelineFigure,
  'minishell-features': FeaturesFigure,
  'webserv-routing': RoutingFigure,
  'webserv-load': LoadFigure,
  'cpp-modules': ModulesFigure,
  'cpp-closeups': CloseupsFigure,
  'minitalk-signals': SignalsFigure,
  'minitalk-message': MessageFigure,
  'gnl-calls': CallsFigure,
  'gnl-tests': TestsFigure,
  'printf-dispatch': DispatchFigure,
  'printf-compare': CompareFigure,
  'libft-map': MapFigure,
  'libft-internals': InternalsFigure,
};

function ListItem({ text }) {
  const m = text.match(/^([^:.]{2,40}): (.+)$/s);
  if (!m) return text;
  return (
    <>
      <strong className="item-label">{m[1]}:</strong> {m[2]}
    </>
  );
}

function Architecture({ layers }) {
  return (
    <ol className="arch">
      {layers.map((layer) => (
        <li key={layer.title} className="arch__layer">
          <p className="arch__title">
            {layer.title}
            {layer.note && <span>{layer.note}</span>}
          </p>
          <ul>
            {layer.items.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </li>
      ))}
    </ol>
  );
}

export default function ProjectPage() {
  const { slug } = useParams();
  const project = getProject(slug);
  const data = useGithubData();
  usePageTitle(project ? project.title : 'Sayfa bulunamadı');
  if (!project) return <NotFound />;

  const repo = data?.repos?.[project.repo];
  const repoUrl = repo?.htmlUrl ?? (data ? null : `https://github.com/huseyinsarpkaya/${project.repo}`);
  const index = projects.indexOf(project);
  const prev = projects[(index - 1 + projects.length) % projects.length];
  const next = projects[(index + 1) % projects.length];

  return (
    <article className="page container">
      <Link to="/" state={{ scrollTo: 'projeler' }} className="back-link">
        <Icon name="arrowLeft" size={14} /> Tüm projeler
      </Link>

      <header className="page__head">
        <div className="project-card__head">
          <LangBadge lang={project.lang} />
          {project.team && (
            <span className="pill pill--team">
              <Icon name="users" size={12} /> {project.team.note}
            </span>
          )}
          {project.status === 'wip' && (
            <span className="pill pill--wip">
              <span className="dot" /> Geliştiriliyor
            </span>
          )}
        </div>
        <h1>{project.title}</h1>
        <p className="page__lead">{project.summary}</p>

        <div className="page__actions">
          {project.demo && (
            <Link to={project.demo} className="btn btn--primary">
              <Icon name="play" size={13} /> Canlı demoyu aç
            </Link>
          )}
          {repoUrl && (
            <a href={repoUrl} target="_blank" rel="noreferrer" className="btn btn--ghost">
              <Icon name="github" size={15} /> Kaynak kod
            </a>
          )}
        </div>
      </header>

      <div className="page__grid">
        <div className="prose">
          <h2>Proje hakkında</h2>
          {project.about.map((p, i) => <p key={i}>{p}</p>)}
          {project.figures?.map((key) => {
            const Figure = FIGURES[key];
            return Figure && <Figure key={key} />;
          })}

          {project.architecture && (
            <>
              <h2>Mimari</h2>
              <Architecture layers={project.architecture} />
            </>
          )}

          <h2>Teknik detaylar</h2>
          <ul className="dotlist section-box">
            {project.highlights.map((h) => <li key={h}><ListItem text={h} /></li>)}
          </ul>

          {project.progress && (
            <>
              <h2>Durum</h2>
              <div className="progress">
                <div>
                  <h3 className="progress__title">Tamamlananlar</h3>
                  <ul className="checklist">
                    {project.progress.done.map((d) => <li key={d}>{d}</li>)}
                  </ul>
                </div>
                <div>
                  <h3 className="progress__title">Planlananlar</h3>
                  <ul className="bullets">
                    {project.progress.planned.map((d) => <li key={d}>{d}</li>)}
                  </ul>
                </div>
              </div>
            </>
          )}

          <h2>Kazanımlar</h2>
          <ul className="bullets section-box">
            {project.learned.map((l) => <li key={l}><ListItem text={l} /></li>)}
          </ul>
        </div>

        <aside className="page__aside">
          <div className="card">
            <h3 className="card-title">Kullanım</h3>
            <pre className="code"><code>{project.usage}</code></pre>
          </div>
          <div className="card">
            <h3 className="card-title">Repo</h3>
            <dl className="facts">
              <div><dt>Dil</dt><dd>{project.lang}</dd></div>
              {repo && (
                <>
                  <div><dt>Dosya</dt><dd>{repo.files}</dd></div>
                  <div><dt>Oluşturulma</dt><dd>{formatMonth(repo.createdAt)}</dd></div>
                  <div><dt>Son güncelleme</dt><dd>{formatMonth(repo.pushedAt)}</dd></div>
                </>
              )}
              {project.team?.name && <div><dt>Takım arkadaşı</dt><dd>{project.team.name}</dd></div>}
              {project.team?.role && <div><dt>Rolüm</dt><dd>{project.team.role}</dd></div>}
              {project.status === 'wip' && <div><dt>Durum</dt><dd>Geliştiriliyor</dd></div>}
              {!repoUrl && data && <div><dt>Kaynak kod</dt><dd>Şimdilik özel</dd></div>}
            </dl>
          </div>
          <div className="tags-card">
            <ul className="tags">{project.tags.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
        </aside>
      </div>

      <nav className="pager" aria-label="Diğer projeler">
        <Link to={`/proje/${prev.slug}`} className="pager__link">
          <span><Icon name="arrowLeft" size={13} /> Önceki</span>
          <strong>{prev.title}</strong>
        </Link>
        <Link to={`/proje/${next.slug}`} className="pager__link pager__link--next">
          <span>Sonraki <Icon name="arrowRight" size={13} /></span>
          <strong>{next.title}</strong>
        </Link>
      </nav>
    </article>
  );
}
