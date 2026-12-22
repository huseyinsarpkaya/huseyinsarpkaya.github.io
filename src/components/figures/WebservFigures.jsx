const SOURCES = [
  { title: 'Dinleme soketleri', note: ':8080 · :8081', action: 'accept() ile yeni bağlantı' },
  { title: 'İstemci soketleri', note: 'bağlantı başına tampon', action: 'okunan baytlar birikir, istek tamamlanınca yanıt yazılır' },
  { title: 'CGI pipe’ları', note: 'betik başına iki uç', action: 'gövde betiğe yazılır, çıktısı parça parça okunur' },
];

const ROUTES = [
  ['GET', '/', 'location /', 'index index.html', 200, 'OK', 'index.html'],
  ['GET', '/kapouet/pouic/toto/pouet', 'location /kapouet', 'root ./www/kapouet', 200, 'OK', './www/kapouet/pouic/toto/pouet'],
  ['GET', '/gallery/', 'location /gallery', 'autoindex on', 200, 'OK', 'üretilen dizin listesi'],
  ['GET', '/old', 'location /old', 'return 301 /index.html', 301, 'Moved Permanently', 'Location: /index.html'],
  ['POST', '/uploads/not.txt', 'location /uploads', 'upload_dir ./www/uploads', 201, 'Created', 'dosya kaydedildi'],
  ['DELETE', '/uploads/not.txt', 'location /uploads', 'allow_methods GET POST DELETE', 200, 'OK', 'dosya silindi'],
  ['POST', '/uploads/ (21 MB)', 'location /uploads', 'client_max_body_size 20M', 413, 'Payload Too Large', 'gövde reddedildi'],
  ['GET', '/cgi-bin/hello.py?x=1', 'location /cgi-bin', 'cgi_extension .py python3', 200, 'OK', 'betiğin çıktısı'],
  ['DELETE', '/index.html', 'location /', 'allow_methods GET', 405, 'Method Not Allowed', 'yönteme izin yok'],
  ['GET', '/nope', 'sunucu bloğu', 'error_page 404 /errors/404.html', 404, 'Not Found', 'özel hata sayfası'],
];

export function RoutingFigure() {
  return (
    <figure className="fig">
      <div className="wf-loop">
        <div className="wf-loop__core">
          <code>poll()</code>
          <span>tek iş parçacığı · tüm tanımlayıcılar O_NONBLOCK</span>
        </div>
        <ul className="wf-loop__sources">
          {SOURCES.map((s) => (
            <li key={s.title}>
              <strong>{s.title}</strong>
              <code>{s.note}</code>
              <span>{s.action}</span>
            </li>
          ))}
        </ul>
        <div className="wf-loop__tick">
          Her turun sonunda zaman aşımları: CGI 5 sn · başlıklar 30 sn · boşta bağlantı 30 sn
        </div>
      </div>
      <table className="wf-routes">
        <caption>configs/default.conf ile 8080 portuna gönderilen istekler</caption>
        <thead>
          <tr>
            <th scope="col">İstek</th>
            <th scope="col">Eşleşen kural</th>
            <th scope="col">Yanıt</th>
          </tr>
        </thead>
        <tbody>
          {ROUTES.map(([method, path, loc, directive, code, text, result]) => (
            <tr key={method + path}>
              <td data-label="İstek">
                <code className="wf-req">
                  <b>{method}</b> {path}
                </code>
              </td>
              <td data-label="Kural">
                <code className="wf-loc">{loc}</code>
                <code className="wf-dir">{directive}</code>
              </td>
              <td data-label="Yanıt">
                <span className={`wf-status wf-status--${String(code)[0]}xx`}>
                  {code} {text}
                </span>
                <span className="wf-result">{result}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption>
        Üstte sunucunun tek olay döngüsü: bir tanımlayıcı hazır olduğunda yalnızca ona dokunuluyor, hiçbir okuma ya da
        yazma döngüyü bekletmiyor. Altta, istek tamamlandığında yolun en uzun eşleşen location’a göre yönlendirilmesi;
        satırlar sunucuya curl ile gönderilen isteklerin gerçek yanıtları.
      </figcaption>
    </figure>
  );
}

const SAMPLES = [
  [0.0, 0.40], [0.1, 0.67], [0.2, 0.65], [0.3, 0.64], [0.4, 0.55], [0.5, 0.78], [0.6, 0.75], [0.7, 0.56],
  [0.8, 0.71], [0.9, 0.48], [1.0, 0.53], [1.1, 0.56], [1.2, 0.57], [1.3, 0.77], [1.4, 0.76], [1.5, 0.69],
  [1.6, 0.69], [1.7, 0.84], [1.8, 0.58], [1.9, 0.91], [2.1, 10.31], [2.2, 1.23], [2.3, 1.30], [2.4, 1.13],
  [2.5, 0.97], [2.6, 1.38], [2.7, 1.14], [2.8, 1.34], [2.9, 1.40], [3.0, 1.12], [3.1, 1.15], [3.2, 1.07],
  [3.3, 0.88], [3.4, 0.82], [3.5, 0.94], [3.6, 0.86], [3.7, 1.23], [3.8, 1.08], [3.9, 1.21], [4.0, 1.28],
  [4.1, 1.16], [4.2, 1.13], [4.3, 1.20], [4.4, 1.13], [4.5, 1.23], [4.6, 1.19], [4.7, 1.14], [4.8, 1.23],
  [4.9, 0.99], [5.0, 0.98], [5.1, 1.15], [5.2, 1.19], [5.3, 1.31], [5.4, 1.13], [5.5, 1.09], [5.6, 1.15],
  [5.7, 1.15], [5.8, 1.10], [5.9, 1.17], [6.0, 1.19], [6.1, 1.04], [6.2, 1.32], [6.3, 1.21], [6.4, 0.95],
  [6.5, 1.47], [6.6, 1.20], [6.7, 1.13], [6.8, 1.22], [6.9, 1.12], [7.0, 1.25], [7.1, 1.16], [7.2, 1.11],
  [7.3, 1.19], [7.4, 1.03], [7.5, 1.19], [7.7, 1.03], [7.8, 1.07], [7.9, 11.16], [8.0, 1.02], [8.1, 0.60],
  [8.2, 1.23], [8.3, 1.20], [8.4, 4.22], [8.5, 0.98], [8.6, 1.21], [8.7, 0.99], [8.8, 1.08], [8.9, 1.01],
  [9.0, 0.99], [9.1, 0.71], [9.2, 1.02], [9.3, 1.01], [9.4, 1.15], [9.5, 0.94], [9.6, 1.07], [9.7, 1.04],
  [9.8, 0.98], [9.9, 0.97], [10.0, 0.96], [10.1, 1.04], [10.2, 1.14], [10.3, 1.03], [10.4, 1.03], [10.5, 0.88],
  [10.6, 0.93], [10.7, 1.17], [10.8, 1.06], [10.9, 1.02], [11.0, 0.96], [11.1, 1.05], [11.2, 0.89], [11.3, 1.08],
  [11.4, 1.12], [11.5, 1.18], [11.6, 1.06], [11.7, 1.00], [11.8, 1.07], [11.9, 1.09], [12.0, 1.12], [12.1, 1.25],
  [12.2, 1.12], [12.3, 0.96], [12.4, 1.67], [12.5, 0.99], [12.6, 1.30], [12.7, 1.08], [12.8, 1.06], [12.9, 1.04],
  [13.0, 1.03], [13.1, 1.88], [13.2, 0.95], [13.3, 0.97], [13.4, 0.98], [13.6, 0.91], [13.7, 1.05], [13.8, 0.99],
  [13.8, 0.96], [13.9, 0.85], [14.1, 0.91], [14.2, 1.22], [14.3, 1.05], [14.4, 0.81], [14.5, 0.77], [14.6, 1.06],
  [14.7, 0.94], [14.8, 1.03], [14.9, 0.96], [15.0, 0.91], [15.1, 0.89], [15.2, 0.87], [15.3, 0.75], [15.4, 0.84],
  [15.5, 0.91], [15.6, 0.88], [15.7, 1.00], [15.8, 1.00], [15.9, 0.95], [16.0, 0.82], [16.1, 0.64], [16.2, 0.84],
  [16.3, 0.84], [16.4, 0.81], [16.5, 0.85], [16.6, 0.89], [16.7, 0.81], [16.8, 0.82], [16.9, 0.83], [17.0, 1.00],
  [17.1, 0.58], [17.2, 0.95], [17.3, 0.80], [17.4, 0.84], [17.5, 0.79], [17.6, 0.92], [17.7, 0.90], [17.8, 0.93],
  [17.9, 0.73], [18.0, 0.99], [18.1, 0.66], [18.2, 0.75], [18.3, 0.83], [18.4, 1.32], [18.5, 0.75], [18.6, 1.64],
  [18.7, 0.82], [18.8, 0.91], [18.9, 1.01], [19.0, 0.85], [19.1, 1.03], [19.2, 1.05], [19.3, 0.89], [19.4, 0.74],
  [19.5, 0.91], [19.6, 0.87], [19.7, 0.88], [19.8, 1.26], [19.9, 3.55], [20.0, 9.66], [20.1, 1.07], [20.2, 0.95],
  [20.4, 1.64], [20.4, 0.88], [20.6, 1.12], [20.6, 1.27], [20.8, 1.14], [20.9, 0.99], [20.9, 0.98], [21.1, 1.28],
  [21.2, 1.26], [21.3, 1.34], [21.4, 1.04], [21.5, 1.08], [21.6, 1.10], [21.7, 1.03], [21.8, 1.75], [21.9, 2.48],
  [22.0, 1.44], [22.1, 1.10], [22.2, 1.33], [22.3, 1.47], [22.4, 1.08], [22.5, 1.03], [22.6, 1.18], [22.7, 0.85],
  [22.8, 0.98], [22.9, 0.92], [23.0, 1.07], [23.1, 0.88], [23.2, 0.90], [23.3, 1.05], [23.4, 1.12], [23.5, 1.07],
  [23.6, 1.07], [23.7, 1.13], [23.8, 1.02], [23.9, 1.05], [24.0, 1.13], [24.1, 3.43], [24.2, 1.06], [24.3, 0.98],
  [24.4, 1.06], [24.5, 1.10], [24.6, 0.75], [24.7, 1.15], [24.8, 0.97], [24.9, 1.03], [25.0, 0.77], [25.1, 1.16],
  [25.2, 1.36], [25.3, 1.31], [25.4, 1.26], [25.5, 1.30], [25.6, 1.00], [25.7, 0.87], [25.8, 0.95], [25.9, 0.82],
  [26.0, 1.20], [26.1, 0.95], [26.2, 1.34], [26.3, 1.41], [26.4, 0.91], [26.5, 1.01], [26.6, 1.02], [26.8, 1.06],
  [26.9, 1.09], [26.9, 1.40], [27.1, 1.69], [27.1, 0.86], [27.3, 1.29], [27.4, 0.79], [27.5, 1.18], [27.6, 1.30],
  [27.7, 1.16], [27.8, 1.58], [27.9, 1.14], [28.0, 3.38], [28.1, 1.57], [28.2, 1.34], [28.3, 1.12], [28.4, 0.98],
  [28.5, 0.98], [28.6, 1.06], [28.7, 0.81], [28.8, 1.04], [28.9, 0.94], [29.0, 1.32], [29.1, 0.83], [29.2, 1.02],
  [29.3, 0.98], [29.4, 1.06], [29.5, 1.02], [29.6, 1.12], [29.7, 1.31], [29.8, 0.97], [29.9, 1.17], [30.0, 0.87],
  [30.1, 1.23], [30.2, 1.05], [30.3, 1.03], [30.4, 0.99], [30.5, 1.08], [30.6, 1.16], [30.7, 1.08], [30.8, 1.01],
  [30.9, 1.05], [31.0, 1.03], [31.1, 1.01], [31.2, 0.88], [31.3, 0.84], [31.4, 1.04], [31.5, 1.20], [31.6, 1.68],
  [31.7, 1.41], [31.8, 0.97], [31.9, 1.44], [32.0, 1.08], [32.1, 1.04], [32.2, 1.57], [32.3, 1.15], [32.4, 0.86],
  [32.5, 1.08], [32.6, 0.90], [32.7, 4.73], [32.9, 26.45], [33.0, 0.45], [33.1, 0.60], [33.2, 0.45],
  [33.3, 0.42], [33.4, 0.77], [33.5, 0.53], [33.6, 0.80], [33.7, 0.52], [33.8, 0.48], [33.9, 0.48], [34.0, 0.52],
  [34.1, 0.53], [34.2, 0.61], [34.3, 0.51], [34.4, 0.49], [34.5, 0.64], [34.6, 0.60], [34.7, 0.77], [34.8, 0.53],
  [34.9, 0.62], [35.0, 0.55], [35.1, 0.67], [35.2, 0.42], [35.3, 0.59], [35.4, 0.62], [35.5, 0.75], [35.6, 0.67],
  [35.7, 3.01], [35.8, 0.83], [35.9, 0.60]
];
const END = 36;
const Y_MAX = 30;
const LOAD_START = 2.0;
const CGI_END = 7.9;
const SLOW_END = 32.9;
const LANES = [
  { label: '10 CGI isteği', note: 'betik hiç yanıt vermiyor', from: LOAD_START, to: CGI_END, end: '5 sn sınırında sonlandırıldı' },
  { label: '200 yavaş istemci', note: 'saniyede 1 bayt başlık', from: LOAD_START, to: SLOW_END, end: '30 sn sınırında kapatıldı' },
];
const X_TICKS = [0, 6, 12, 18, 24, 30, 36];
const Y_TICKS = [0, 10, 20, 30];
const SPIKES = SAMPLES.filter(([, ms]) => ms > 10);
const pctX = (t) => `${(t / END) * 100}%`;
const pctY = (ms) => `${(Math.min(ms, Y_MAX) / Y_MAX) * 100}%`;
const fmt = (n) => n.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};
const BEFORE = median(SAMPLES.filter(([t]) => t < LOAD_START).map(([, ms]) => ms));
const DURING = median(SAMPLES.filter(([t]) => t >= LOAD_START && t < SLOW_END).map(([, ms]) => ms));

const STATS = [
  { value: `${fmt(BEFORE)} → ${fmt(DURING)} ms`, label: 'ortanca yanıt süresi, yük öncesi → yük altında' },
  { value: '0', label: `${SAMPLES.length} hızlı istekte hata ya da zaman aşımı` },
  { value: '5', label: 'test sonunda açık dosya tanımlayıcısı; başlangıçtakiyle aynı' },
];

export function LoadFigure() {
  return (
    <figure className="fig">
      <div className="wf-chart" aria-hidden="true">
        <div className="wf-lanes">
          {LANES.map((l) => (
            <div className="wf-lane" key={l.label}>
              <span className="wf-lane__label">
                {l.label}
                <em>{l.note}</em>
              </span>
              <span className="wf-lane__track">
                <span className="wf-lane__bar" style={{ left: pctX(l.from), width: pctX(l.to - l.from) }} />
                {l.to > END / 2 ? (
                  <span className="wf-lane__end wf-lane__end--right" style={{ left: pctX(l.to) }}>{l.end}</span>
                ) : (
                  <span className="wf-lane__end" style={{ left: pctX(l.from) }}>{l.end}</span>
                )}
              </span>
            </div>
          ))}
        </div>
        <div className="wf-plot">
          <span className="wf-plot__label">Hızlı istek yanıt süresi</span>
          <div className="wf-plot__area">
            {Y_TICKS.map((y) => (
              <span key={y} className="wf-plot__grid" style={{ bottom: pctY(y) }}>
                <i>{y === Y_MAX ? `${y} ms` : y}</i>
              </span>
            ))}
            {[LOAD_START, CGI_END, SLOW_END].map((t) => (
              <span key={t} className="wf-plot__event" style={{ left: pctX(t) }} />
            ))}
            {SAMPLES.map(([t, ms], i) => (
              <span key={i} className="wf-plot__dot" style={{ left: pctX(t), bottom: pctY(ms) }} />
            ))}
            {SPIKES.map(([t, ms]) => (
              <span
                key={t}
                className={`wf-plot__spike${t > END * 0.8 ? ' wf-plot__spike--end' : t > CGI_END - 1 ? ' wf-plot__spike--above' : ''}`}
                style={{ left: pctX(t), bottom: pctY(ms) }}
              >
                {fmt(ms)} ms
              </span>
            ))}
          </div>
          <div className="wf-plot__axis">
            {X_TICKS.map((t) => (
              <span key={t} className={t % 12 ? 'wf-plot__tick--minor' : undefined} style={{ left: pctX(t) }}>
                {t === END ? `${t} sn` : t}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="sr-only">
        <table>
          <caption>Yavaş istemciler ve takılan CGI betikleri varken hızlı isteklerin yanıt süresi</caption>
          <tbody>
            <tr><th>Yük öncesi ortanca</th><td>{fmt(BEFORE)} ms</td></tr>
            <tr><th>Yük altında ortanca</th><td>{fmt(DURING)} ms</td></tr>
            <tr><th>En yüksek</th><td>{fmt(Math.max(...SAMPLES.map(([, ms]) => ms)))} ms, 200 bağlantı kapatılırken</td></tr>
            <tr><th>CGI istekleri</th><td>5 saniye sınırında sonlandırıldı</td></tr>
            <tr><th>Yavaş istemciler</th><td>30 saniye sınırında kapatıldı</td></tr>
          </tbody>
        </table>
      </div>
      <ul className="wf-stats">
        {STATS.map((s) => (
          <li key={s.label}>
            <strong>{s.value}</strong>
            <span>{s.label}</span>
          </li>
        ))}
      </ul>
      <figcaption>
        Sunucuya 2. saniyede başlıklarını saniyede bir bayt gönderen 200 istemci ve hiç yanıt vermeyen bir betiğe 10 CGI
        isteği bağlandı; bu sırada başka bir istemci her 100 ms’de bir sayfa istedi. Tek iş parçacığına rağmen hızlı
        istekler beklemedi; kısa sıçramalar yalnızca 210 bağlantının açıldığı, CGI süreçlerinin öldürüldüğü ve 200
        bağlantının aynı anda kapatıldığı anlarda. CGI istekleri 5 saniye sınırında, yavaş istemciler 30 saniye sınırında
        sunucu tarafından temizlendi (üstteki çubuklar).
      </figcaption>
    </figure>
  );
}
