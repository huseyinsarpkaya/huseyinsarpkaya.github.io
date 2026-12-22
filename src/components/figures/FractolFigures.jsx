import { useEffect, useRef } from 'react';
import { color, MAX_ITER } from '../../demos/fractol/fractol';
import { whenNear } from '../../lib/whenNear';

const VIEW = { minRe: -2, maxRe: 2, minIm: -2, maxIm: 2 };
const SIZE = 400;

function FractalCanvas({ fractal, label }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    let worker;
    const stop = whenNear(canvas, () => {
      worker = new Worker(new URL('../../demos/fractol/fractol.worker.js', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }) => {
        canvas.getContext('2d').putImageData(new ImageData(data.buf, SIZE, SIZE), 0, 0);
        worker.terminate();
      };
      worker.postMessage({ id: 0, fractal, view: VIEW, width: SIZE, height: SIZE, palette: 'original' });
    });
    return () => {
      stop();
      worker?.terminate();
    };
  }, [fractal]);
  return <canvas ref={ref} width={SIZE} height={SIZE} className="fr-canvas" role="img" aria-label={label} />;
}

const pos = (re, im) => ({
  left: `${((re - VIEW.minRe) / (VIEW.maxRe - VIEW.minRe)) * 100}%`,
  top: `${((im - VIEW.minIm) / (VIEW.maxIm - VIEW.minIm)) * 100}%`,
});

const POINTS = [
  { key: 'A', re: -0.123, im: 0.745, inside: true },
  { key: 'B', re: -0.38, im: -0.61, inside: false },
];
const MANDELBROT = { kind: 'mandelbrot' };
const JULIAS = POINTS.map((p) => ({ kind: 'julia', re: p.re, im: p.im }));
const formatC = (re, im) => `${re < 0 ? '−' : ''}${Math.abs(re)} ${im < 0 ? '−' : '+'} ${Math.abs(im)}i`;

export function SetsFigure() {
  return (
    <figure className="fig">
      <div className="fr-sets">
        <div className="fr-cell">
          <p className="fr-cell__title">
            Mandelbrot
            <span>./fractol Mandelbrot</span>
          </p>
          <div className="fr-frame">
            <FractalCanvas fractal={MANDELBROT} label="Mandelbrot kümesi; A noktası kümenin içinde, B noktası hemen dışında." />
            {POINTS.map((p) => (
              <span key={p.key} className="fr-marker" style={pos(p.re, p.im)}>
                {p.key}
              </span>
            ))}
          </div>
        </div>
        {POINTS.map((p, i) => (
          <div className="fr-cell" key={p.key}>
            <p className="fr-cell__title">
              Julia {p.key}
              <span>
                c = {formatC(p.re, p.im)} · {p.inside ? 'kümenin içinde' : 'kümenin dışında'}
              </span>
            </p>
            <div className="fr-frame">
              <FractalCanvas
                fractal={JULIAS[i]}
                label={`Julia kümesi, c = ${p.re} ${p.im}i; ${p.inside ? 'tek parça' : 'kopuk adacıklar'}.`}
              />
            </div>
          </div>
        ))}
      </div>
      <figcaption>
        Üçü de programın açılış görünümünde ve orijinal paletle, Fractol kodunun birebir JS portuyla çizildi. Mandelbrot
        kümesindeki her nokta bir Julia kümesine karşılık geliyor: c kümenin içindeyse (A) Julia kümesi tek parça
        oluyor; dışındaysa (B, 136. adımda kaçıyor) birbirinden kopuk adacıklara ayrılıyor. Programdaki gibi sanal eksen
        aşağı doğru artıyor; bu yüzden A aşağıda, B yukarıda.
      </figcaption>
    </figure>
  );
}

const SAMPLES = [
  { n: 1, name: 'Uzak nokta', c: '1 + 1i', iter: 2 },
  { n: 2, name: 'Sınıra yakın', c: '−0.75 + 0.1i', iter: 33 },
  { n: 3, name: 'Sınıra çok yakın', c: '−0.745 + 0.113i', iter: 127 },
  { n: 4, name: 'Kümenin içi', c: '−0.2 + 0.1i', iter: MAX_ITER },
];
const hex = (iter) => `#${color(iter).toString(16).padStart(6, '0')}`;
const TICKS = [0, 50, 100, 150, 200];

function PaletteStrip() {
  const ref = useRef(null);
  useEffect(() => {
    const ctx = ref.current.getContext('2d');
    for (let i = 0; i <= MAX_ITER; i++) {
      ctx.fillStyle = hex(i);
      ctx.fillRect(i, 0, 1, 1);
    }
  }, []);
  return (
    <canvas
      ref={ref}
      width={MAX_ITER + 1}
      height={1}
      className="fr-strip__canvas"
      role="img"
      aria-label="0'dan 200'e kadar kaçış adımına karşılık gelen renkler"
    />
  );
}

export function PaletteFigure() {
  return (
    <figure className="fig">
      <div className="fr-strip">
        <div className="fr-strip__bar">
          <PaletteStrip />
          {SAMPLES.map((s) => (
            <span key={s.n} className="fr-strip__mark" style={{ left: `${(s.iter / MAX_ITER) * 100}%` }} aria-hidden="true">
              {s.n}
            </span>
          ))}
        </div>
        <div className="fr-strip__axis" aria-hidden="true">
          {TICKS.map((t) => (
            <span key={t} style={{ left: `${(t / MAX_ITER) * 100}%` }}>{t === MAX_ITER ? `${t} adım` : t}</span>
          ))}
        </div>
      </div>
      <ul className="fr-samples">
        {SAMPLES.map((s) => (
          <li key={s.n}>
            <span className="fr-samples__n">{s.n}</span>
            <i style={{ background: hex(s.iter) }} />
            <span>
              <strong>{s.name}</strong> · c = {s.c}
            </span>
            <code>{s.iter === MAX_ITER ? '200 adımda kaçmadı' : `${s.iter} adımda kaçtı`} · {hex(s.iter)}</code>
          </li>
        ))}
      </ul>
      <figcaption>
        Bir pikselin rengi, z → z² + c dizisinin kaçıncı adımda |z| &gt; 2 olduğuna göre seçiliyor: kırmızı = adım × 9,
        yeşil = adım × 7, mavi = adım × 14, hepsi mod 256. Kanallar yaklaşık 28, 37 ve 18 adımda bir başa döndüğü için
        kümenin çevresinde renk halkaları oluşuyor. Hiç kaçmayan noktalar (200 adım) hep aynı maviyle boyanıyor.
      </figcaption>
    </figure>
  );
}
