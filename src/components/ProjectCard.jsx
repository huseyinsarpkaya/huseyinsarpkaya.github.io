import { Link } from 'react-router-dom';
import { categories } from '../data/projects';
import { formatMonth } from '../lib/github';
import Icon from './Icon';

export function LangBadge({ lang }) {
  const variant = { 'C++': 'cpp', Python: 'py' }[lang] ?? 'c';
  return <span className={`lang-badge lang-badge--${variant}`}>{lang}</span>;
}

const SHELL_CMD = /^(\.\/|cat$|docker$|make$)/;

function highlight(line) {
  const tokens = line.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b[A-Za-z_]\w*(?=\()|^\S+)/);
  return tokens.map((t, i) => {
    if (i % 2 === 0) return t;
    if (/^["']/.test(t)) return <span key={i} className="hl-str">{t}</span>;
    if (tokens[i + 1]?.startsWith('(')) return <span key={i} className="hl-fn">{t}</span>;
    if (i === 1 && SHELL_CMD.test(t)) return <span key={i} className="hl-cmd">{t}</span>;
    return <span key={i} className="hl-kw">{t}</span>;
  });
}

const categoryLabel = Object.fromEntries(categories.map((c) => [c.id, c.label]));

function trackPointer(e) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
}

export default function ProjectCard({ project, repo, index, isPrivate }) {
  const isShell = SHELL_CMD.test(project.usage.split(' ')[0]);
  return (
    <article className="pcard" onPointerMove={trackPointer}>
      <div className="pcard__cover">
        <div className="pcard__cover-top">
          <span className="pcard__index">{String(index + 1).padStart(2, '0')}</span>
          <span className="pcard__category">{categoryLabel[project.categories[0]]}</span>
          {project.team && (
            <span className="pcard__flag pcard__flag--team">
              <Icon name="users" size={12} /> Takım
            </span>
          )}
          {project.status === 'wip' && (
            <span className="pcard__flag pcard__flag--wip">
              <span className="dot" /> Geliştiriliyor
            </span>
          )}
          {project.demo && (
            <span className="pcard__flag pcard__flag--live">
              <span className="dot" /> Canlı
            </span>
          )}
        </div>
        <code className="pcard__usage">
          <span className="hl-prompt">{isShell ? '$' : '›'}</span>
          <span className="pcard__usage-text">{highlight(project.usage)}</span>
        </code>
      </div>

      <div className="pcard__body">
        <div className="pcard__title-row">
          <h3 className="pcard__title">
            <Link to={`/proje/${project.slug}`} className="stretched">
              {project.title}
            </Link>
          </h3>
          <LangBadge lang={project.lang} />
        </div>
        <p className="pcard__summary">{project.summary}</p>
        <ul className="tags">
          {project.tags.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>

      <div className="pcard__foot">
        <span className="meta">
          {isPrivate && 'Kaynak kod özel'}
          {repo && (
            <>
              {formatMonth(repo.pushedAt)}
              <span className="pcard__files">
                <span className="meta__sep" />
                {repo.files} dosya
              </span>
            </>
          )}
        </span>
        <span className="pcard__actions">
          {project.demo && (
            <Link to={project.demo} className="pcard__action" aria-label={`${project.title} canlı demo`}>
              <Icon name="play" size={11} /> Demo
            </Link>
          )}
          {repo && (
            <a href={repo.htmlUrl} target="_blank" rel="noreferrer" className="pcard__action pcard__action--icon" aria-label={`${project.title} GitHub reposu`} title="GitHub'da aç">
              <Icon name="github" size={16} />
            </a>
          )}
          <span className="pcard__go" aria-hidden="true" title="Detaylar">
            <Icon name="arrowRight" size={16} />
          </span>
        </span>
      </div>
    </article>
  );
}
