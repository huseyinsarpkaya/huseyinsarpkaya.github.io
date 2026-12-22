const GROUPS = [
  {
    title: 'Karakter sınıfları',
    note: 'ctype.h',
    fns: [
      ['isalpha', 'Harf mi (a–z, A–Z)?'],
      ['isdigit', 'Rakam mı (0–9)?'],
      ['isalnum', 'Harf ya da rakam mı?'],
      ['isascii', '0–127 aralığında, yani ASCII mi?'],
      ['isprint', 'Yazdırılabilir mi (boşluktan ~ işaretine kadar)?'],
      ['toupper', 'Küçük harfi büyüğe çeviriyor, diğerlerini olduğu gibi bırakıyor.'],
      ['tolower', 'Büyük harfi küçüğe çeviriyor, diğerlerini olduğu gibi bırakıyor.'],
    ],
    test: 'libc ile, −1’den 255’e kadar',
  },
  {
    title: 'Bellek',
    note: 'string.h · stdlib.h',
    fns: [
      ['memset', 'Belleğin ilk n baytını verilen değerle dolduruyor.'],
      ['bzero', 'Belleğin ilk n baytını sıfırlıyor.'],
      ['memcpy', 'n baytı bir yerden diğerine kopyalıyor; bölgelerin çakışmadığını varsayıyor.'],
      ['memmove', 'n baytı kopyalıyor; bölgeler çakışsa da veri bozulmuyor.'],
      ['memchr', 'İlk n bayt içinde bir değeri arayıp adresini döndürüyor.'],
      ['memcmp', 'İki bellek bölgesinin ilk n baytını karşılaştırıyor.'],
      ['calloc', 'count × size baytlık bellek ayırıp sıfırlıyor.'],
    ],
    test: 'libc ile, bayt bayt',
  },
  {
    title: 'String',
    note: 'string.h · stdlib.h',
    fns: [
      ['strlen', 'String’in \\0’a kadarki uzunluğu.'],
      ['strlcpy', 'Hedefin boyutunu aşmadan kopyalayıp \\0 ile kapatıyor; kaynağın uzunluğunu döndürüyor.'],
      ['strlcat', 'Hedefin sonuna, toplam boyutu aşmadan ekliyor; oluşturmaya çalıştığı uzunluğu döndürüyor.'],
      ['strchr', 'Bir karakterin ilk geçtiği yeri buluyor.'],
      ['strrchr', 'Bir karakterin son geçtiği yeri buluyor.'],
      ['strncmp', 'İki string’in ilk n karakterini karşılaştırıyor.'],
      ['strnstr', 'Bir string’i, diğerinin yalnızca ilk len karakteri içinde arıyor.'],
      ['strdup', 'String’in malloc ile ayrılmış bir kopyasını döndürüyor.'],
      ['atoi', 'Baştaki boşluk ve işaretten sonra gelen sayıyı int’e çeviriyor.'],
    ],
    test: 'libc ile; strnstr BSD tanımıyla',
  },
  {
    title: 'Ek fonksiyonlar',
    note: 'libc’de karşılığı yok',
    fns: [
      ['substr', 'start’tan başlayan en fazla len karakterlik parçayı yeni bir string olarak döndürüyor.'],
      ['strjoin', 'İki string’i birleştirip yeni bir string döndürüyor.'],
      ['strtrim', 'Baştan ve sondan, verilen kümedeki karakterleri kırpıyor.'],
      ['split', 'String’i ayraçtan bölüp NULL ile biten bir kelime dizisi döndürüyor.'],
      ['itoa', 'int’i yazıya çeviriyor; INT_MIN dahil.'],
      ['strmapi', 'Her karaktere f(i, c) uygulayıp sonucu yeni bir string olarak döndürüyor.'],
      ['striteri', 'Her karaktere f(i, &c) uygulayıp string’i yerinde değiştiriyor.'],
    ],
    test: 'beklenen sonuçla',
  },
  {
    title: 'Dosya tanımlayıcısına yazma',
    note: 'write(2)',
    fns: [
      ['putchar_fd', 'Bir karakteri verilen fd’ye yazıyor.'],
      ['putstr_fd', 'Bir string’i yazıyor.'],
      ['putendl_fd', 'Bir string’i ve ardından satır sonu yazıyor.'],
      ['putnbr_fd', 'Bir tamsayıyı yazıyor; INT_MIN dahil.'],
    ],
    test: 'çıktı kontrolü',
  },
];
const TOTAL = GROUPS.reduce((n, g) => n + g.fns.length, 0);

const STATS = [
  { value: '683.000', label: 'rastgele girdiyle karşılaştırma; libc’den hiçbir fark yok' },
  { value: `${TOTAL}`, label: 'fonksiyon; tamamı test edildi' },
  { value: '0', label: 'Valgrind’de bellek hatası ve sızıntı' },
];

export function MapFigure() {
  return (
    <figure className="fig">
      <div className="lf-groups">
        {GROUPS.map((g) => (
          <details className="lf-group" key={g.title}>
            <summary>
              <span className="lf-group__head">
                <span className="lf-group__title">
                  {g.title} <b>{g.fns.length}</b>
                </span>
                <code>{g.note}</code>
              </span>
              <span className="lf-fns">
                {g.fns.map(([f]) => (
                  <code key={f}>ft_{f}</code>
                ))}
              </span>
            </summary>
            <dl className="lf-desc">
              {g.fns.map(([f, text]) => (
                <div key={f}>
                  <dt><code>ft_{f}</code></dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
            <div className="lf-group__test">Test: {g.test}</div>
          </details>
        ))}
      </div>
      <ul className="lf-stats">
        {STATS.map((s) => (
          <li key={s.label}>
            <strong>{s.value}</strong>
            <span>{s.label}</span>
          </li>
        ))}
      </ul>
      <figcaption>
        Kütüphanedeki {TOTAL} fonksiyon beş grupta; fonksiyonların ne yaptığını görmek için bir gruba tıkla. libc’de
        karşılığı olanlar, rastgele üretilen girdilerle sistemin kendi fonksiyonlarıyla yan yana çalıştırıldı ve dönüş
        değerleri ile bellekteki sonuç karşılaştırıldı; geri kalanlar beklenen sonuçla kontrol edildi.
      </figcaption>
    </figure>
  );
}

const BUF = '123456789';
const MOVES = [
  { label: 'İleriden kopyalasaydı', note: 'her bayt baştan sona tek tek', out: '121212189', bad: true },
  { label: 'ft_memmove(buf + 2, buf, 5)', note: 'hedef kaynaktan sonra → sondan başa', out: '121234589' },
];
const changed = (out) => out.split('').map((_, i) => i >= 2 && i < 7);

function Cells({ text, mark, tone }) {
  return (
    <span className="lf-cells">
      {text.split('').map((ch, i) => (
        <span key={i} className={mark?.[i] ? `lf-cell lf-cell--${tone}` : 'lf-cell'}>{ch}</span>
      ))}
    </span>
  );
}

const SPLIT_IN = '  42 Istanbul  libft ';
const SPLIT_OUT = ['42', 'Istanbul', 'libft'];

export function InternalsFigure() {
  return (
    <figure className="fig">
      <div className="lf-panels">
        <div className="lf-panel">
          <div className="lf-panel__title">
            Çakışan bellekte kopyalama
            <span>ft_memmove</span>
          </div>
          <div className="lf-row">
            <span className="lf-row__label">buf</span>
            <Cells text={BUF} />
          </div>
          {MOVES.map((m) => (
            <div className="lf-row" key={m.label}>
              <span className="lf-row__label">
                <code>{m.label}</code>
                <em>{m.note}</em>
              </span>
              <Cells text={m.out} mark={changed(m.out)} tone={m.bad ? 'bad' : 'good'} />
            </div>
          ))}
          <div className="lf-panel__note">
            “12345” iki bayt sağa taşınıyor. Baştan kopyalanırsa kaynağın henüz okunmamış kısmı üzerine yazılıp “12121”
            tekrarı oluşuyor. ft_memmove hedef kaynaktan sonra geliyorsa sondan başa doğru kopyalıyor; diğer durumda
            ft_memcpy ile baştan.
          </div>
        </div>
        <div className="lf-panel">
          <div className="lf-panel__title">
            Kelimelere ayırma
            <span>ft_split(&quot;  42 Istanbul  libft &quot;, &apos; &apos;)</span>
          </div>
          <div className="lf-row">
            <span className="lf-row__label">girdi</span>
            <Cells text={SPLIT_IN.replace(/ /g, '·')} />
          </div>
          <ol className="lf-split">
            {SPLIT_OUT.map((w, i) => (
              <li key={w}>
                <code className="lf-split__i">[{i}]</code>
                <span className="lf-split__arrow" aria-hidden="true">→</span>
                <code className="lf-split__w">&quot;{w}&quot;</code>
              </li>
            ))}
            <li>
              <code className="lf-split__i">[{SPLIT_OUT.length}]</code>
              <span className="lf-split__arrow" aria-hidden="true">→</span>
              <code className="lf-split__null">NULL</code>
            </li>
          </ol>
          <div className="lf-panel__note">
            Önce kelimeler sayılıp kelime sayısı + 1 işaretçilik dizi ayrılıyor, sonra her kelime ayrı bir malloc ile
            kopyalanıyor. Baştaki, sondaki ve art arda gelen ayraçlar boş kelime üretmiyor; dizi NULL ile bitiyor.
          </div>
        </div>
      </div>
      <figcaption>
        Kütüphaneden iki fonksiyon yakından; çıktılar fonksiyonların gerçek sonucu. Üstteki “ileriden kopyalasaydı”
        satırı, aynı işlemin yön gözetmeden yapılsaydı vereceği sonucu karşılaştırma için gösteriyor.
      </figcaption>
    </figure>
  );
}
