const SEGMENTS = [
  { fmt: '%s', fn: 'ft_putstr', arg: '"n"', out: 'n' },
  { fmt: ': ', fn: 'ft_putchar ×2', out: ': ' },
  { fmt: '%d', fn: 'ft_putnbr', arg: '-42', out: '-42' },
  { fmt: ' (0x', fn: 'ft_putchar ×4', out: ' (0x' },
  { fmt: '%x', fn: 'ft_hex', arg: '255', out: 'ff' },
  { fmt: ')\\n', fn: 'ft_putchar ×2', out: ')↵', len: 2 },
];
const lenOf = (s) => s.len ?? s.out.length;
const TOTAL = SEGMENTS.reduce((n, s) => n + lenOf(s), 0);
const vis = (t) => t.replace(/ /g, '·');

export function DispatchFigure() {
  return (
    <figure className="fig">
      <div className="pf-call">
        <code>ft_printf(&quot;%s: %d (0x%x)\n&quot;, &quot;n&quot;, -42, 255)</code>
      </div>
      <ol className="pf-segs">
        {SEGMENTS.map((s, i) => (
          <li key={i} className={s.arg ? 'pf-seg pf-seg--conv' : 'pf-seg'}>
            <span className="pf-seg__row pf-seg__fmt"><code>{vis(s.fmt)}</code></span>
            <span className="pf-seg__row pf-seg__arg">
              {s.arg ? <><em>va_arg</em> <code>{s.arg}</code></> : <em>düz metin</em>}
            </span>
            <span className="pf-seg__row pf-seg__fn"><code>{s.fn}</code></span>
            <span className="pf-seg__row pf-seg__out"><code>{vis(s.out)}</code></span>
            <span className="pf-seg__row pf-seg__len">{lenOf(s)}</span>
          </li>
        ))}
      </ol>
      <div className="pf-total">
        dönüş değeri = {SEGMENTS.map(lenOf).join(' + ')} = <b>{TOTAL}</b>
      </div>
      <figcaption>
        Format string karakter karakter okunuyor. Düz metin olduğu gibi yazılıyor; % görülünce sonraki harfe göre
        uygun fonksiyon seçiliyor ve va_arg ile sıradaki argüman doğru türde alınıyor. Her fonksiyon kaç karakter
        yazdığını döndürüyor, toplam ft_printf’in dönüş değeri oluyor. Boşluklar · olarak gösterildi; çıktı ve 14
        değeri, libc printf’le aynı.
      </figcaption>
    </figure>
  );
}

const CASES = [
  ['%c', "'A'", 'A', 1],
  ['%s', '"merhaba"', 'merhaba', 7],
  ['%s', 'NULL', '(null)', 6],
  ['%d', 'INT_MIN', '-2147483648', 11],
  ['%i', 'INT_MAX', '2147483647', 10],
  ['%u', '-1', '4294967295', 10],
  ['%x', '255', 'ff', 2],
  ['%X', 'UINT_MAX', 'FFFFFFFF', 8],
  ['%p', 'NULL', '(nil)', 5],
  ['%p', 'ULONG_MAX', '0xffffffffffffffff', 18],
  ['%%', '—', '%', 1],
];

const STATS = [
  { value: '5.016', label: 'çağrı; çıktı ve dönüş değeri libc printf’le birebir aynı' },
  { value: '5.000', label: 'rastgele format: 1–6 dönüşüm, aralarında düz metin, sınır değerler dahil' },
  { value: '−1', label: 'stdout kapalıyken dönüş değeri; her write() hatası yukarı iletiliyor' },
];

export function CompareFigure() {
  return (
    <figure className="fig">
      <table className="pf-cases">
        <caption>Kenar değerler: ft_printf ve printf aynı argümanlarla çağrıldı</caption>
        <thead>
          <tr>
            <th scope="col">Dönüşüm</th>
            <th scope="col">Argüman</th>
            <th scope="col">Çıktı</th>
            <th scope="col">Dönüş</th>
          </tr>
        </thead>
        <tbody>
          {CASES.map(([conv, arg, out, ret], i) => (
            <tr key={i}>
              <th scope="row"><code className="pf-conv">{conv}</code></th>
              <td><code className="pf-arg">{arg}</code></td>
              <td><code className="pf-out">{out}</code></td>
              <td><code className="pf-ret">{ret}</code></td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="pf-stats">
        {STATS.map((s) => (
          <li key={s.label}>
            <strong>{s.value}</strong>
            <span>{s.label}</span>
          </li>
        ))}
      </ul>
      <figcaption>
        Her satır, ft_printf’in ve sistemin printf’inin aynı argümanla verdiği çıktı; iki taraf her durumda aynı. NULL
        string ve NULL işaretçi Linux’taki printf gibi (null) ve (nil) olarak yazılıyor; %u ve %x, negatif sayıyı
        işaretsiz olarak yorumluyor. Rastgele testlerde 5.000 farklı format üretildi ve hiçbirinde fark çıkmadı.
      </figcaption>
    </figure>
  );
}
