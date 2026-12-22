const FILE = 'ab\ncdef\ng';

const CALLS = [
  { read: 'ab\ncd', n: 5, buffer: 'ab\ncd', line: 'ab\n', rest: 'cd' },
  { read: 'ef\ng', n: 4, buffer: 'cdef\ng', line: 'cdef\n', rest: 'g' },
  { read: '', n: 0, buffer: 'g', line: 'g', rest: null },
  { read: '', n: 0, buffer: null, line: null, rest: null },
];

function Chars({ text, tone }) {
  if (text === null) return <span className="gn-null">NULL</span>;
  if (text === '') return <span className="gn-empty">boş</span>;
  return (
    <span className={`gn-chars${tone ? ` gn-chars--${tone}` : ''}`}>
      {text.split('').map((ch, i) => (
        <span key={i} className={ch === '\n' ? 'gn-nl' : undefined}>{ch === '\n' ? '↵' : ch}</span>
      ))}
    </span>
  );
}

export function CallsFigure() {
  return (
    <figure className="fig">
      <div className="gn-file">
        <span className="gn-file__label">Dosya</span>
        <Chars text={FILE} />
        <code className="gn-file__note">BUFFER_SIZE=5</code>
      </div>
      <ol className="gn-calls">
        {CALLS.map((c, i) => (
          <li className="gn-call" key={i}>
            <div className="gn-call__title">{i + 1}. çağrı</div>
            <dl>
              <dt>read()</dt>
              <dd>
                <Chars text={c.read} />
                <span className="gn-n">{c.n} bayt</span>
              </dd>
              <dt>tampon</dt>
              <dd><Chars text={c.buffer} /></dd>
              <dt>döner</dt>
              <dd><Chars text={c.line} tone="line" /></dd>
              <dt>saklanır</dt>
              <dd><Chars text={c.rest} tone="rest" /></dd>
            </dl>
          </li>
        ))}
      </ol>
      <figcaption>
        Her çağrı, bir önceki çağrıdan static tamponda kalan parçayla başlıyor ve satır sonu gelene ya da dosya bitene
        kadar BUFFER_SIZE’lık parçalar okuyup ekliyor. Satır sonuna kadarki kısım döndürülüyor, artan kısım saklanıyor.
        Son satırın sonunda ↵ olmasa da döndürülüyor; dosya bitince tampon serbest bırakılıyor ve fonksiyon NULL
        dönüyor.
      </figcaption>
    </figure>
  );
}

const SIZES = [1, 5, 42, 1024];
const TESTS = [
  { name: 'Boş dosya', detail: 'ilk çağrıda NULL' },
  { name: 'Yalnızca satır sonları', detail: '"\\n\\n\\n" → üç satır' },
  { name: 'Sonda satır sonu yok', detail: 'son satır ↵ olmadan dönüyor' },
  { name: '20.000 karakterlik satır', detail: 'tek satır, BUFFER_SIZE’ın binlerce katı' },
  { name: '5.000 satırlık dosya', detail: '750 KB, 0–300 karakterlik rastgele satırlar' },
  { name: 'Standart girdi', detail: 'fd 0, pipe’tan okuma' },
  { name: 'Geçersiz fd', detail: '-1, açılmamış fd ve dizin → NULL' },
  { name: 'Okuma yarıda kesilirse', detail: 'fd kapatılınca NULL, saklanan tampon serbest' },
];

export function TestsFigure() {
  return (
    <figure className="fig">
      <table className="gn-tests">
        <caption>Her BUFFER_SIZE ayrı derlendi; çıktı girdiyle karşılaştırıldı, Valgrind altında çalıştırıldı</caption>
        <thead>
          <tr>
            <th scope="col" rowSpan={2}>Senaryo</th>
            <th scope="colgroup" colSpan={SIZES.length} className="gn-tests__group">BUFFER_SIZE</th>
          </tr>
          <tr>
            {SIZES.map((s) => (
              <th scope="col" key={s}>{s}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {TESTS.map((t) => (
            <tr key={t.name}>
              <th scope="row">
                <span className="gn-tests__name">{t.name}</span>
                <span className="gn-tests__detail">{t.detail}</span>
              </th>
              {SIZES.map((s) => (
                <td key={s}>
                  <span className="gn-pass" aria-hidden="true" />
                  <span className="sr-only">geçti</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption>
        8 senaryonun hepsi dört BUFFER_SIZE’da geçti: dönen satırlar dosyayla birebir aynı, Valgrind’de bellek
        hatası ya da sızıntı yok. BUFFER_SIZE 1’de fonksiyon her baytı ayrı bir read() ile okurken, 1024’te bir
        okumada birden çok satır geliyor ve fazlası sonraki çağrılara saklanıyor; iki uç da aynı sonucu veriyor.
      </figcaption>
    </figure>
  );
}
