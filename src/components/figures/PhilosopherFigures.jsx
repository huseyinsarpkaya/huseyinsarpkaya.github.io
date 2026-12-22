const N = 5;
const CX = 160;
const CY = 150;
const deg = (d) => (d * Math.PI) / 180;
const at = (r, angle) => [CX + r * Math.cos(deg(angle)), CY + r * Math.sin(deg(angle))];

const philoAngle = (k) => -90 + (k - 1) * (360 / N);
const forkAngle = (k) => philoAngle(k) + 180 / N;

const firstFork = (k) => (k % 2 === 1 ? k : k - 1 || N);
const secondFork = (k) => (k % 2 === 1 ? k - 1 || N : k);

function Arrow({ from, to, kind }) {
  const [x1, y1] = at(92, philoAngle(from));
  const [fx, fy] = at(64, forkAngle(to));
  const dx = fx - x1;
  const dy = fy - y1;
  const len = Math.hypot(dx, dy);
  const x2 = fx - (dx / len) * 12;
  const y2 = fy - (dy / len) * 12;
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      className={`ptable__arrow ptable__arrow--${kind}`}
      markerEnd={kind === 'first' ? 'url(#ptable-head)' : undefined}
    />
  );
}

export function TableFigure() {
  const ks = Array.from({ length: N }, (_, i) => i + 1);
  return (
    <figure className="fig">
      <div className="ptable">
        <svg
          viewBox="0 0 320 300"
          role="img"
          aria-label="Beş filozof ve beş çatal. 1 ve 2 numaralı filozoflar ilk olarak aralarındaki çatala, 3 ve 4 de aralarındaki çatala, 5 ise 1 ile arasındaki çatala uzanıyor."
        >
          <defs>
            <marker id="ptable-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" className="ptable__head" />
            </marker>
          </defs>
          <circle cx={CX} cy={CY} r="64" className="ptable__table" />
          {ks.map((k) => (
            <Arrow key={`s${k}`} from={k} to={secondFork(k)} kind="second" />
          ))}
          {ks.map((k) => (
            <Arrow key={`f${k}`} from={k} to={firstFork(k)} kind="first" />
          ))}
          {ks.map((k) => {
            const [x, y] = at(64, forkAngle(k));
            return (
              <rect
                key={`c${k}`}
                x={x - 3}
                y={y - 11}
                width="6"
                height="22"
                rx="3"
                className="ptable__fork"
                transform={`rotate(${forkAngle(k) + 90} ${x} ${y})`}
              />
            );
          })}
          {ks.map((k) => {
            const [x, y] = at(112, philoAngle(k));
            return (
              <g key={`p${k}`}>
                <circle cx={x} cy={y} r="19" className="ptable__philo" />
                <text x={x} y={y} className="ptable__label">{k}</text>
              </g>
            );
          })}
        </svg>
        <ul className="ptable__legend">
          <li><i className="ptable__key ptable__key--first" /> İlk uzandığı çatal</li>
          <li><i className="ptable__key ptable__key--second" /> İkinci çatal</li>
          <li><i className="ptable__key ptable__key--fork" /> Çatal (mutex)</li>
        </ul>
      </div>
      <figcaption>
        Tek numaralı filozoflar önce sağ, çift numaralılar önce sol çatala uzanıyor. Bu yüzden 1 ile 2, 3 ile 4 ilk
        olarak aynı çatal için yarışıyor; kaybeden elinde hiç çatal tutmadan bekliyor. Herkesin bir çatal tutup
        komşusunu beklediği döngü (deadlock) bu sırayla hiç oluşamıyor.
      </figcaption>
    </figure>
  );
}

const END = 1600;
const STATES = {
  eat: 'Yemek',
  sleep: 'Uyku',
  think: 'Düşünme veya çatal bekleme',
};
const TIMELINE = {
  1: [[0, 200, 'think'], [200, 400, 'eat'], [400, 600, 'sleep'], [600, 800, 'think'], [800, 1000, 'eat'], [1000, 1200, 'sleep'], [1200, 1400, 'think'], [1400, 1600, 'eat']],
  2: [[0, 400, 'think'], [400, 600, 'eat'], [600, 800, 'sleep'], [800, 1000, 'think'], [1000, 1200, 'eat'], [1200, 1400, 'sleep'], [1400, 1600, 'think']],
  3: [[0, 201, 'eat'], [201, 401, 'sleep'], [401, 601, 'think'], [601, 801, 'eat'], [801, 1001, 'sleep'], [1001, 1201, 'think'], [1201, 1401, 'eat'], [1401, 1600, 'sleep']],
  4: [[0, 201, 'think'], [201, 401, 'eat'], [401, 601, 'sleep'], [601, 801, 'think'], [801, 1001, 'eat'], [1001, 1201, 'sleep'], [1201, 1401, 'think'], [1401, 1600, 'eat']],
  5: [[0, 200, 'eat'], [200, 400, 'sleep'], [400, 600, 'think'], [600, 800, 'eat'], [800, 1000, 'sleep'], [1000, 1200, 'think'], [1200, 1400, 'eat'], [1400, 1600, 'sleep']],
};
const TICKS = [0, 400, 800, 1200, 1600];
const pct = (ms) => `${(ms / END) * 100}%`;

export function TimelineFigure() {
  return (
    <figure className="fig">
      <ul className="tl-legend">
        {Object.entries(STATES).map(([key, label]) => (
          <li key={key}><i className={`tl-key tl-seg--${key}`} /> {label}</li>
        ))}
      </ul>
      <div className="tl" aria-hidden="true">
        {Object.entries(TIMELINE).map(([id, segs]) => (
          <div className="tl-row" key={id}>
            <span className="tl-row__label">Filozof {id}</span>
            <span className="tl-row__track">
              {TICKS.slice(1, -1).map((t) => (
                <span key={t} className="tl-grid" style={{ left: pct(t) }} />
              ))}
              {segs.map(([a, b, s]) => (
                <span
                  key={a}
                  className={`tl-seg tl-seg--${s}${a < END * 0.15 ? ' tl-seg--tip-start' : b > END * 0.85 ? ' tl-seg--tip-end' : ''}`}
                  style={{ left: pct(a), width: pct(b - a) }}
                  data-tip={`Filozof ${id} · ${STATES[s]} · ${a}–${b} ms`}
                />
              ))}
            </span>
          </div>
        ))}
        <div className="tl-axis">
          {TICKS.map((t) => (
            <span key={t} style={{ left: pct(t) }}>{t === END ? `${t} ms` : t}</span>
          ))}
        </div>
      </div>
      <div className="sr-only">
        <table>
          <caption>./philo 5 800 200 200, ilk 1.600 ms: yemek aralıkları</caption>
          <thead>
            <tr><th>Filozof</th><th>Yemek aralıkları (ms)</th></tr>
          </thead>
          <tbody>
            {Object.entries(TIMELINE).map(([id, segs]) => (
              <tr key={id}>
                <td>{id}</td>
                <td>{segs.filter((s) => s[2] === 'eat').map(([a, b]) => `${a}–${b}`).join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption>
        <code>./philo 5 800 200 200</code> çalışmasının ilk 1,6 saniyesi, programın kendi çıktısından. Her an en fazla
        iki filozof yiyor (beş çatalla mümkün olan en yüksek sayı) ve sıra düzenli olarak dönüyor. İki yemek
        arasındaki en uzun süre 601 ms; ölüm sınırı 800 ms.
      </figcaption>
    </figure>
  );
}
