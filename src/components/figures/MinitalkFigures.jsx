const CHAR = 'M';
const CODE = CHAR.charCodeAt(0);
const ROWS = Array.from({ length: 8 }, (_, i) => {
  const bit = 7 - i;
  const value = (CODE >> bit) & 1;
  const c = CODE & (0xff << bit) & 0xff;
  return { bit, value, mask: 1 << bit, c };
});
const bin = (n) => n.toString(2).padStart(8, '0');

function Bits({ c, bit }) {
  const at = 7 - bit;
  return (
    <code className="mt-bits">
      {bin(c).split('').map((d, i) => (
        <span key={i} className={i === at ? 'mt-bits__now' : i > at ? 'mt-bits__wait' : undefined}>{d}</span>
      ))}
    </code>
  );
}

export function SignalsFigure() {
  return (
    <figure className="fig">
      <table className="mt-table">
        <caption>
          ./client &lt;pid&gt; &quot;Merhaba&quot; · ilk karakter <code>{CHAR}</code> = {bin(CODE)}
        </caption>
        <thead>
          <tr>
            <th scope="col">Bit</th>
            <th scope="col">İstemci gönderir</th>
            <th scope="col">Sunucudaki karakter</th>
            <th scope="col">Onay</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.bit}>
              <th scope="row">
                <code className="mt-n">{r.bit}</code>
              </th>
              <td>
                <code className={`mt-sig mt-sig--${r.value}`}>{r.value ? 'SIGUSR1' : 'SIGUSR2'}</code>
                <span className="mt-val">bit = {r.value}</span>
              </td>
              <td>
                <Bits c={r.c} bit={r.bit} />
                {r.bit === 0 && <span className="mt-out">write → {CHAR}</span>}
              </td>
              <td>
                <code className="mt-ack">← SIGUSR2</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption>
        Bir karakter 8 sinyal ve 8 onay demek. Sunucuda 128’den başlayan maske her sinyalde bir sağa kayıyor; SIGUSR1
        geldiyse maskedeki bit karaktere ekleniyor (vurgulu hane), soluk haneler henüz gelmedi. İstemci onayı almadan
        bir sonraki biti göndermiyor. Onay sinyali bonus sürümdeki gibi gösterildi; zorunlu sürüm onay için SIGUSR1
        kullanıyor.
      </figcaption>
    </figure>
  );
}

const UTF8 = ['M', 'ğ', '🚀'].map((ch) => {
  const bytes = [...new TextEncoder().encode(ch)];
  return { ch, bytes, signals: bytes.length * 8 };
});

const STATS = [
  { value: '1,5–1,8 sn', label: '10.000 karakterlik mesaj; gelen metin gönderilenle bayt bayt aynı' },
  { value: '≈ 6.000', label: 'saniyede karakter; her yönde saniyede yaklaşık 48.000 sinyal' },
  { value: '160.000', label: 'sinyal: 10.000 karakter × 8 bit, her biri için bir onay' },
];

export function MessageFigure() {
  return (
    <figure className="fig">
      <div className="mt-flow">
        <div className="mt-lane">
          <span className="mt-lane__who">İstemci</span>
          <span className="mt-lane__steps">
            <code>M</code><code>e</code><code>r</code><span className="mt-lane__more">…</span><code>a</code>
            <code className="mt-zero">\0</code>
          </span>
        </div>
        <div className="mt-lane">
          <span className="mt-lane__who">Sunucu</span>
          <span className="mt-lane__steps">
            <span className="mt-lane__text">Merhaba</span>
            <code className="mt-done">SIGUSR1 → “successful”</code>
          </span>
        </div>
      </div>
      <ul className="mt-utf">
        {UTF8.map((u) => (
          <li key={u.ch}>
            <span className="mt-utf__ch">{u.ch}</span>
            <span className="mt-utf__bytes">
              {u.bytes.map((b, i) => <code key={i}>{bin(b)}</code>)}
            </span>
            <span className="mt-utf__n">
              {u.bytes.length} bayt · {u.signals} sinyal
            </span>
          </li>
        ))}
      </ul>
      <ul className="mt-stats">
        {STATS.map((s) => (
          <li key={s.label}>
            <strong>{s.value}</strong>
            <span>{s.label}</span>
          </li>
        ))}
      </ul>
      <figcaption>
        Bonus sürümde mesajın sonuna \0 ekleniyor; sunucu onu görünce bit onaylarından ayrı bir sinyalle (SIGUSR1)
        mesajın tamamlandığını bildiriyor. Program karakterleri değil baytları taşıdığı için Türkçe harfler ve emojiler
        UTF-8 olarak değişmeden ulaşıyor: ğ iki, 🚀 dört bayt. Süreler bonus sürümle, 10.000 rastgele karakterlik
        mesajlarla ölçüldü.
      </figcaption>
    </figure>
  );
}
