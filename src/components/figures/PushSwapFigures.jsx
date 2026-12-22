const BITS = 3;
const bin = (n) => n.toString(2).padStart(BITS, '0');

function Chip({ n, bit, tone }) {
  const digits = bin(n).split('');
  const at = BITS - 1 - bit;
  return (
    <li className={`radix-chip${tone ? ` radix-chip--${tone}` : ''}`}>
      <span className="radix-chip__n">{n}</span>
      <code>
        {digits.map((d, i) => (i === at ? <b key={i}>{d}</b> : <span key={i}>{d}</span>))}
      </code>
    </li>
  );
}

function Stack({ label, items }) {
  return (
    <div className="radix-stack">
      <span className="radix-stack__label">{label}</span>
      <ol>
        {items.length ? items.map((it) => <Chip key={it.n} {...it} />) : <li className="radix-stack__empty">boş</li>}
      </ol>
    </div>
  );
}

const STEPS = [
  {
    title: 'Başlangıç',
    note: 'Bit 0’a bakılır',
    a: [5, 2, 7, 0, 3, 6, 1, 4].map((n) => ({ n, bit: 0 })),
    b: [],
  },
  {
    title: '1. tur',
    note: '0 → pb, 1 → ra · 8 hamle',
    a: [5, 7, 3, 1].map((n) => ({ n, bit: 0 })),
    b: [4, 6, 0, 2].map((n) => ({ n, bit: 0 })),
  },
  {
    title: 'İyileştirme',
    note: 'B’de bit 1’e bakılır · 4 hamle',
    a: [
      { n: 2, bit: 1, tone: 'back' },
      { n: 6, bit: 1, tone: 'back' },
      ...[5, 7, 3, 1].map((n) => ({ n, bit: 1, tone: 'dim' })),
    ],
    b: [4, 0].map((n) => ({ n, bit: 1, tone: 'stay' })),
  },
];

export function RadixPassFigure() {
  return (
    <figure className="fig">
      <div className="radix">
        {STEPS.map((step, i) => (
          <div className="radix-step" key={step.title}>
            {i > 0 && <span className="radix-step__arrow" aria-hidden="true" />}
            <p className="radix-step__title">
              {step.title}
              <span>{step.note}</span>
            </p>
            <div className="radix-step__stacks">
              <Stack label="A" items={step.a} />
              <Stack label="B" items={step.b} />
            </div>
          </div>
        ))}
      </div>
      <figcaption>
        Örnek: 0–7 arası 8 sayı, üç bit. Yığınların üstü yukarıda. 1. turda biti 0 olanlar B’ye itilir, 1 olanlar
        A’nın altına döndürülür. Tur sonunda B’den yalnızca bir sonraki biti 1 olanlar (2 ve 6) A’ya döner; 4 ve 0
        B’de bekler. Düz radix sort’ta bu ikisi önce geri alınıp bir sonraki turda yeniden itilirdi: her biri için 2
        hamle yerine 1. Adımlar programın gerçek çıktısıyla aynı.
      </figcaption>
    </figure>
  );
}

const RESULTS = [
  { size: 100, plain: 1084, mine: 857, trials: '1.000' },
  { size: 500, plain: 6784, mine: 5741, trials: '300' },
];

const fmt = (n) => n.toLocaleString('tr-TR');

function Bar({ label, value, max, tone, detail }) {
  return (
    <div className="mbar">
      <span className="mbar__label">{label}</span>
      <span className="mbar__track">
        <span className={`mbar__fill mbar__fill--${tone}`} style={{ width: `${(value / max) * 100}%` }} />
        <span className="mbar__value">{fmt(value)}</span>
      </span>
      <span className="mbar__tip" role="tooltip">
        {detail}
      </span>
    </div>
  );
}

export function MoveCompareFigure() {
  return (
    <figure className="fig">
      <div className="mcompare">
        {RESULTS.map((r) => {
          const saved = Math.round((1 - r.mine / r.plain) * 100);
          return (
            <div className="mcompare__panel" key={r.size} aria-hidden="true">
              <p className="mcompare__title">
                {r.size} sayı <span>−%{saved}</span>
              </p>
              <Bar label="Düz radix" value={r.plain} max={r.plain} tone="base" detail={`Düz radix: ${fmt(r.plain)} hamle`} />
              <Bar
                label="Bu çözüm"
                value={r.mine}
                max={r.plain}
                tone="mine"
                detail={`Bu çözüm: ${fmt(r.mine)} hamle (${r.trials} denemenin en kötüsü)`}
              />
            </div>
          );
        })}
      </div>
      <div className="sr-only">
        <table>
          <caption>En kötü durumda hamle sayısı</caption>
          <thead>
            <tr><th>Sayı adedi</th><th>Düz radix</th><th>Bu çözüm</th><th>Fark</th></tr>
          </thead>
          <tbody>
            {RESULTS.map((r) => (
              <tr key={r.size}>
                <td>{r.size}</td><td>{fmt(r.plain)}</td><td>{fmt(r.mine)}</td><td>−%{Math.round((1 - r.mine / r.plain) * 100)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption>
        En kötü durumda hamle sayısı. “Bu çözüm”: 1.000 rastgele 100’lük ve 300 rastgele 500’lük girdinin en kötüsü.
        “Düz radix”: aynı girdilerde iyileştirmesiz radix sort. Her panel kendi ölçeğinde.
      </figcaption>
    </figure>
  );
}
