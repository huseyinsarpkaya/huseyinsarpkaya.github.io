import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { initialView, zoomAt, panByKey, parseCommand, WIDTH, MAX_ITER } from '../demos/fractol/fractol';
import { useFractalRenderer } from '../demos/fractol/useFractalRenderer';
import Icon from '../components/Icon';
import { usePageTitle } from '../lib/usePageTitle';

const DEFAULT_COMMAND = './fractol Julia -0.38 -0.61';

const presets = [
  './fractol Mandelbrot',
  DEFAULT_COMMAND,
  './fractol Julia -0.52 0.57',
  './fractol Julia -0.123 0.745',
  './fractol Julia -0.8 0.156',
  './fractol Julia 0.285 0.01',
  './fractol Julia -0.70176 -0.3842',
];

const C_SOURCE = `int\tcolor(int iter)
{
\tred = (iter * 9) % 256;
\tgreen = (iter * 7) % 256;
\tblue = (iter * 14) % 256;
\treturn ((red << 16) | (green << 8) | blue);
}

while (z_re * z_re + z_im * z_im <= 4 && iter < MAX_ITER)
{
\ttmp = z_re * z_re - z_im * z_im + c_re;
\tz_im = 2 * z_re * z_im + c_im;
\tz_re = tmp;
\titer++;
}`;

function zoomByFactor(v, x, y, factor, size) {
  const re = v.minRe + ((v.maxRe - v.minRe) * x) / size;
  const im = v.minIm + ((v.maxIm - v.minIm) * y) / size;
  return {
    minRe: re + (v.minRe - re) * factor,
    maxRe: re + (v.maxRe - re) * factor,
    minIm: im + (v.minIm - im) * factor,
    maxIm: im + (v.maxIm - im) * factor,
  };
}

const num = (n) => Number(n.toPrecision(12));
const fmt = (n) => (Math.abs(n) < 1e-4 && n !== 0 ? n.toExponential(3) : n.toFixed(6));

export default function FractolPage() {
  usePageTitle('Fract-ol demosu');
  const canvasRef = useRef(null);
  const [command, setCommand] = useState(DEFAULT_COMMAND);
  const [fractal, setFractal] = useState(() => parseCommand(DEFAULT_COMMAND));
  const [error, setError] = useState(false);
  const [view, setView] = useState(initialView);
  const [size, setSize] = useState(WIDTH);
  const [palette, setPalette] = useState('glow');
  const ms = useFractalRenderer(canvasRef, fractal, view, size, palette);

  const sizeRef = useRef(size);
  sizeRef.current = size;

  const run = useCallback((line) => {
    const parsed = parseCommand(line);
    setCommand(line);
    if (!parsed) {
      setError(true);
      return;
    }
    setError(false);
    setFractal(parsed);
    setView(initialView());
  }, []);

  const toPixel = (clientX, clientY) => {
    const r = canvasRef.current.getBoundingClientRect();
    return [((clientX - r.left) / r.width) * sizeRef.current, ((clientY - r.top) / r.height) * sizeRef.current];
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    let acc = 0;
    const onWheel = (e) => {
      e.preventDefault();
      let steps;
      if (e.deltaMode !== 0 || Math.abs(e.deltaY) >= 50) {
        steps = Math.sign(e.deltaY);
        acc = 0;
      } else {
        acc += e.deltaY;
        steps = Math.trunc(acc / 50);
        acc -= steps * 50;
      }
      if (!steps) return;
      const [x, y] = toPixel(e.clientX, e.clientY);
      setView((v) => {
        let next = v;
        for (let i = 0; i < Math.abs(steps); i++) next = zoomAt(next, x, y, steps < 0 ? 4 : 5, sizeRef.current, sizeRef.current);
        return next;
      });
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, []);

  const pointers = useRef(new Map());
  const onPointerDown = (e) => {
    canvasRef.current.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
  };
  const onPointerMove = (e) => {
    const map = pointers.current;
    if (!map.has(e.pointerId)) return;
    const prev = [...map.values()];
    map.set(e.pointerId, [e.clientX, e.clientY]);
    const cur = [...map.values()];
    const s = sizeRef.current;
    const scale = s / canvasRef.current.getBoundingClientRect().width;
    if (cur.length === 1) {
      const dx = (cur[0][0] - prev[0][0]) * scale;
      const dy = (cur[0][1] - prev[0][1]) * scale;
      setView((v) => {
        const re = (dx / s) * (v.maxRe - v.minRe);
        const im = (dy / s) * (v.maxIm - v.minIm);
        return { minRe: v.minRe - re, maxRe: v.maxRe - re, minIm: v.minIm - im, maxIm: v.maxIm - im };
      });
    } else if (cur.length === 2) {
      const dist = (p) => Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]);
      const factor = dist(prev) / dist(cur);
      const [x, y] = toPixel((cur[0][0] + cur[1][0]) / 2, (cur[0][1] + cur[1][1]) / 2);
      if (Number.isFinite(factor) && factor > 0) setView((v) => zoomByFactor(v, x, y, factor, s));
    }
  };
  const onPointerUp = (e) => pointers.current.delete(e.pointerId);

  const onKeyDown = (e) => {
    if (!e.key.startsWith('Arrow')) return;
    e.preventDefault();
    setView((v) => panByKey(v, e.key));
  };

  const zoomCenter = (button) =>
    setView((v) => {
      let next = v;
      for (let i = 0; i < 5; i++) next = zoomAt(next, size / 2, size / 2, button, size, size);
      return next;
    });

  const zoom = 4 / (view.maxRe - view.minRe);

  return (
    <section className="page container demo-page">
      <Link to="/proje/fractol" className="back-link">
        <Icon name="arrowLeft" size={14} /> Fract-ol projesi
      </Link>
      <header className="page__head page__head--compact">
        <h1>Fract-ol <span className="chip">C → JS</span></h1>
        <p className="page__lead">
          Orijinal C kodunun birebir portu: aynı iterasyon, aynı zoom katsayıları. Mavi palet web için eklendi;
          “Orijinal C” ile programın kendi renklerine geçebilirsin. Tekerlekle imlecin olduğu yere zoom yap, ok
          tuşlarıyla kaydır.
        </p>
      </header>

      <div className="demo-layout">
        <div className="demo-main">
          <form
            className="cmd"
            onSubmit={(e) => {
              e.preventDefault();
              run(command);
            }}
          >
            <span className="cmd__prompt">$</span>
            <input
              className="cmd__input"
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              spellCheck="false"
              autoComplete="off"
              aria-label="fractol komutu"
            />
            <button className="btn btn--primary btn--sm" type="submit">
              <Icon name="play" size={11} /> Çalıştır
            </button>
          </form>
          {error && (
            <p className="cmd__error">
              Error <span>· kullanım: ./fractol Mandelbrot  |  ./fractol Julia &lt;re&gt; &lt;im&gt;</span>
            </p>
          )}

          <div className="presets">
            {presets.map((p) => (
              <button key={p} className={`filter ${p === command && !error ? 'is-active' : ''}`} onClick={() => run(p)}>
                {p.replace('./fractol ', '')}
              </button>
            ))}
          </div>

          <div className="fractal-frame">
            <canvas
              ref={canvasRef}
              width={size}
              height={size}
              className="fractal-canvas"
              tabIndex={0}
              aria-label="Fraktal görüntüsü. Ok tuşlarıyla kaydırılabilir."
              onKeyDown={onKeyDown}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            />
            <div className="fractal-tools">
              <button className="icon-btn" onClick={() => zoomCenter(4)} aria-label="Yakınlaştır" title="Yakınlaştır">
                <Icon name="zoomIn" size={16} />
              </button>
              <button className="icon-btn" onClick={() => zoomCenter(5)} aria-label="Uzaklaştır" title="Uzaklaştır">
                <Icon name="zoomOut" size={16} />
              </button>
              <button className="icon-btn" onClick={() => setView(initialView())} aria-label="Görünümü sıfırla" title="Sıfırla">
                <Icon name="reset" size={15} />
              </button>
            </div>
          </div>
        </div>

        <aside className="demo-side">
          <div className="card">
            <h2 className="card-title">Durum</h2>
            <dl className="facts facts--mono">
              <div><dt>Fraktal</dt><dd>{fractal?.kind === 'julia' ? `Julia (${num(fractal.re)}, ${num(fractal.im)})` : 'Mandelbrot'}</dd></div>
              <div><dt>Zoom</dt><dd>{zoom < 1000 ? zoom.toFixed(2) : zoom.toExponential(2)}×</dd></div>
              <div><dt>Re</dt><dd>{fmt(view.minRe)} … {fmt(view.maxRe)}</dd></div>
              <div><dt>Im</dt><dd>{fmt(view.minIm)} … {fmt(view.maxIm)}</dd></div>
              <div><dt>Çizim</dt><dd>{ms != null ? `${ms.toFixed(0)} ms` : '…'}</dd></div>
              <div><dt>İterasyon</dt><dd>en fazla {MAX_ITER}</dd></div>
            </dl>
            <p className="field-label">Renk paleti</p>
            <div className="segmented segmented--flush" role="radiogroup" aria-label="Renk paleti">
              {[['glow', 'Mavi'], ['original', 'Orijinal C']].map(([p, label]) => (
                <button key={p} role="radio" aria-checked={palette === p} className={palette === p ? 'is-active' : ''} onClick={() => setPalette(p)}>
                  {label}
                </button>
              ))}
            </div>
            <p className="field-label">Çözünürlük</p>
            <div className="segmented segmented--flush" role="radiogroup" aria-label="Çözünürlük">
              {[[400, 'Orijinal 400²'], [800, 'HD 800²']].map(([s, label]) => (
                <button key={s} role="radio" aria-checked={size === s} className={size === s ? 'is-active' : ''} onClick={() => setSize(s)}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">Kontroller</h2>
            <ul className="keys">
              <li><kbd>Tekerlek</kbd> imlece zoom (0.95 / 1.1)</li>
              <li><kbd>← ↑ → ↓</kbd> 0.05 birim kaydır</li>
              <li><kbd>Sürükle</kbd> kaydır <em>web eklentisi</em></li>
              <li><kbd>İki parmak</kbd> zoom <em>web eklentisi</em></li>
            </ul>
          </div>

          <details className="card source">
            <summary>C kaynağı: renk ve iterasyon</summary>
            <pre className="code"><code>{C_SOURCE}</code></pre>
          </details>
        </aside>
      </div>
    </section>
  );
}
