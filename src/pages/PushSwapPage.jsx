import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { runPushSwap, applyOp, inverseOp, randomInput } from '../demos/pushswap/pushswap';
import { drawStacks, toRanks } from '../demos/pushswap/drawStacks';
import Icon from '../components/Icon';
import { usePageTitle } from '../lib/usePageTitle';

const sizes = [3, 5, 10, 100, 500];
const speeds = [5, 30, 150, 600, 3000];
const OP_NAMES = ['sa', 'sb', 'pa', 'pb', 'ra', 'rb', 'rra'];

export default function PushSwapPage() {
  usePageTitle('Push_swap demosu');
  const canvasRef = useRef(null);
  const [input, setInput] = useState(() => randomInput(100));
  const [run, setRun] = useState(() => runPushSwap(input));
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [speed, setSpeed] = useState(150);

  const ranks = useMemo(() => (run.error ? [] : toRanks(run.values)), [run]);
  const ops = run.error ? [] : run.ops;
  const n = ranks.length;

  const sim = useRef({ state: { a: [], b: [] }, step: 0 });
  const seek = useCallback(
    (target) => {
      const s = sim.current;
      if (target < s.step && s.step - target > target) {
        s.state = { a: [...ranks], b: [] };
        s.step = 0;
      }
      while (s.step < target) applyOp(s.state, ops[s.step++]);
      while (s.step > target) applyOp(s.state, inverseOp[ops[--s.step]]);
    },
    [ranks, ops],
  );

  const draw = useCallback(() => {
    const s = sim.current;
    if (canvasRef.current) drawStacks(canvasRef.current, s.state, Math.max(n, 1), s.step > 0 ? ops[s.step - 1] : null);
  }, [n, ops]);

  useEffect(() => {
    sim.current = { state: { a: [...ranks], b: [] }, step: 0 };
    setStep(0);
    draw();
  }, [ranks, draw]);

  useEffect(() => {
    seek(step);
    draw();
  }, [step, seek, draw]);

  useEffect(() => {
    const ro = new ResizeObserver(draw);
    ro.observe(canvasRef.current);
    return () => ro.disconnect();
  }, [draw]);

  useEffect(() => {
    if (!playing) return;
    let raf;
    let last = performance.now();
    let carry = 0;
    const tick = (now) => {
      carry += ((now - last) / 1000) * speed;
      last = now;
      const k = Math.floor(carry);
      if (k > 0) {
        carry -= k;
        setStep((s) => {
          const next = Math.min(ops.length, s + k);
          if (next >= ops.length) setPlaying(false);
          return next;
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, ops.length]);

  const execute = (line) => {
    setPlaying(false);
    setInput(line);
    const r = runPushSwap(line);
    setRun(r);
    if (!r.error && r.ops.length) setPlaying(true);
  };

  const togglePlay = () => {
    if (step >= ops.length) setStep(0);
    setPlaying((p) => !p);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input, textarea, button, select')) return;
      if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight') {
        setPlaying(false);
        setStep((s) => Math.min(ops.length, s + 1));
      } else if (e.key === 'ArrowLeft') {
        setPlaying(false);
        setStep((s) => Math.max(0, s - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const counts = useMemo(() => {
    const c = Object.fromEntries(OP_NAMES.map((o) => [o, 0]));
    for (const o of ops) c[o]++;
    return c;
  }, [ops]);

  const logStart = Math.max(0, step - 10);
  const log = ops.slice(logStart, Math.min(ops.length, step + 4));
  const done = !run.error && step === ops.length;

  return (
    <section className="page container demo-page">
      <Link to="/proje/push-swap" className="back-link">
        <Icon name="arrowLeft" size={14} /> Push_swap projesi
      </Link>
      <header className="page__head page__head--compact">
        <h1>Push_swap <span className="chip">C → JS</span></h1>
        <p className="page__lead">
          Orijinal C kodunun birebir portu: aynı girdi kontrolleri, aynı küçük sıralamalar, aynı radix sort. 1.600’den fazla
          girdide C sürümüyle aynı hamle dizisini ürettiği doğrulandı.
        </p>
      </header>

      <div className="demo-layout">
        <div className="demo-main">
          <form
            className="cmd"
            onSubmit={(e) => {
              e.preventDefault();
              execute(input);
            }}
          >
            <span className="cmd__prompt">$ ./push_swap</span>
            <input
              className="cmd__input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              spellCheck="false"
              autoComplete="off"
              aria-label="Sıralanacak sayılar"
            />
            <button className="btn btn--primary btn--sm" type="submit">
              <Icon name="play" size={11} /> Çalıştır
            </button>
          </form>
          {run.error && <p className="cmd__error">Error <span>· sayı olmayan değer, INT taşması ya da tekrar eden sayı</span></p>}

          <div className="presets">
            <span className="presets__label"><Icon name="shuffle" size={13} /> Rastgele</span>
            {sizes.map((s) => (
              <button key={s} className={`filter ${n === s ? 'is-active' : ''}`} onClick={() => execute(randomInput(s))}>
                {s} sayı
              </button>
            ))}
          </div>

          <div className="stack-frame">
            <canvas ref={canvasRef} className={`stack-canvas ${n <= 10 ? 'stack-canvas--small' : ''}`} aria-label="A ve B yığınları" />
            {done && n > 0 && (
              <span className="stack-frame__done">
                <span className="dot" /> Sıralandı · {ops.length} hamle
              </span>
            )}
          </div>

          <div className="player">
            <div className="player__buttons">
              <button className="icon-btn" onClick={() => { setPlaying(false); setStep(0); }} aria-label="Başa sar" title="Başa sar">
                <Icon name="reset" size={15} />
              </button>
              <button className="icon-btn" onClick={() => { setPlaying(false); setStep((s) => Math.max(0, s - 1)); }} aria-label="Bir adım geri" title="Geri (←)">
                <Icon name="stepBack" size={15} />
              </button>
              <button className="icon-btn icon-btn--primary" onClick={togglePlay} disabled={!ops.length} aria-label={playing ? 'Duraklat' : 'Oynat'} title="Oynat / duraklat (boşluk)">
                <Icon name={playing ? 'pause' : 'play'} size={15} />
              </button>
              <button className="icon-btn" onClick={() => { setPlaying(false); setStep((s) => Math.min(ops.length, s + 1)); }} aria-label="Bir adım ileri" title="İleri (→)">
                <Icon name="stepForward" size={15} />
              </button>
            </div>
            <input
              type="range"
              className="player__range"
              min={0}
              max={ops.length}
              value={step}
              onChange={(e) => { setPlaying(false); setStep(Number(e.target.value)); }}
              aria-label="Hamle"
            />
            <span className="player__count">{step} / {ops.length}</span>
          </div>
        </div>

        <aside className="demo-side">
          <div className="card">
            <h2 className="card-title">Hız · hamle/sn</h2>
            <div className="segmented segmented--flush" role="radiogroup" aria-label="Hız (hamle/sn)">
              {speeds.map((s) => (
                <button key={s} role="radio" aria-checked={speed === s} className={speed === s ? 'is-active' : ''} onClick={() => setSpeed(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">stdout</h2>
            <ol className="oplog" start={logStart + 1}>
              {log.map((o, i) => {
                const idx = logStart + i;
                return (
                  <li key={idx} className={idx === step - 1 ? 'is-current' : idx >= step ? 'is-future' : ''}>
                    <span>{idx + 1}</span>{o}
                  </li>
                );
              })}
              {!ops.length && <li className="is-future"><span>—</span>{run.error ? 'Error' : 'zaten sıralı'}</li>}
            </ol>
          </div>

          <div className="card">
            <h2 className="card-title">Komut dağılımı</h2>
            <ul className="opcounts">
              {OP_NAMES.map((o) => (
                <li key={o}>
                  <code>{o}</code>
                  <span className="opcounts__bar"><i style={{ width: `${ops.length ? (counts[o] / ops.length) * 100 : 0}%` }} /></span>
                  <span>{counts[o]}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </section>
  );
}
