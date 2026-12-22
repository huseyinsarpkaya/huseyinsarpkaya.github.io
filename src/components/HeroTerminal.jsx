import { useEffect, useRef, useState } from 'react';
import { projects } from '../data/projects';

const SCRIPT = [
  { cmd: './push_swap 3 2 1', out: ['sa', 'rra'] },
  { cmd: 'curl -si localhost:8080 | head -3', out: ['HTTP/1.1 200 OK', 'Content-Length: 829', 'Content-Type: text/html'] },
  { cmd: './philo 1 800 200 200', out: ['0 1 has taken a fork', '801 1 died'] },
  { cmd: 'curl -s localhost:8000/health', out: ['{"status":"ok"}'] },
];

const TYPE_MS = 45;
const OUTPUT_DELAY_MS = 350;
const HOLD_MS = 2800;
const OUTPUT_LINES = Math.max(...SCRIPT.map((s) => s.out.length));

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function useTypewriter(ref) {
  const [step, setStep] = useState({ index: 0, chars: SCRIPT[0].cmd.length, output: true });
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let visible = false;
    const update = () => setRunning(visible && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(ref.current);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, [ref]);

  useEffect(() => {
    if (!running) return;
    const { index, chars, output } = step;
    const cmd = SCRIPT[index].cmd;
    let next, delay;
    if (chars < cmd.length) [next, delay] = [{ ...step, chars: chars + 1 }, TYPE_MS];
    else if (!output) [next, delay] = [{ ...step, output: true }, OUTPUT_DELAY_MS];
    else [next, delay] = [{ index: (index + 1) % SCRIPT.length, chars: 0, output: false }, HOLD_MS];
    const timer = setTimeout(() => setStep(next), delay);
    return () => clearTimeout(timer);
  }, [running, step]);

  return step;
}

export default function HeroTerminal({ data }) {
  const ref = useRef(null);
  const { index, chars, output } = useTypewriter(ref);
  const { cmd, out } = SCRIPT[index];

  const [fallback, setFallback] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setFallback(true), 2000);
    return () => clearTimeout(timer);
  }, []);
  const pushedAt = (p) => data?.repos?.[p.repo]?.pushedAt ?? p.updatedAt ?? '';
  const listed = data ? [...projects].sort((a, b) => pushedAt(b).localeCompare(pushedAt(a))) : projects;
  const showList = Boolean(data) || fallback;

  const lines = [...out, ...Array(OUTPUT_LINES - out.length).fill('')];

  return (
    <div className="terminal" aria-hidden="true" ref={ref}>
      <div className="terminal__bar">
        <span /><span /><span />
        <em>~/projects</em>
      </div>
      <pre className="terminal__body">
        <span className="t-prompt">$</span> ls -t{'\n'}
        <span style={showList ? undefined : { visibility: 'hidden' }}>
          {listed.map((p) => (
            <span key={p.slug} className={p.lang === 'C++' ? 't-cpp' : 't-c'}>
              {p.repo}/{'  '}
            </span>
          ))}
        </span>
        {'\n\n'}
        <span className="t-prompt">$</span> {cmd.slice(0, chars)}
        {!output && <span className="t-caret" />}
        {'\n'}
        {lines.map((line, i) => (
          <span key={i} className="t-out" style={output ? undefined : { visibility: 'hidden' }}>
            {line}
            {'\n'}
          </span>
        ))}
        {'\n'}
        <span style={output ? undefined : { visibility: 'hidden' }}>
          <span className="t-prompt">$</span> <span className="t-caret" />
        </span>
      </pre>
    </div>
  );
}
