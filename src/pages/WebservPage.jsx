import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Webserv, CgiUnsupported, HEADER_RECEIVE_TIMEOUT_SECONDS } from '../demos/webserv/server.js';
import { loadVfs, runCgi } from '../demos/webserv/browserEnv.js';
import { binToUtf8 } from '../demos/webserv/http.js';
import {
  LOCALHOST, buildRequest, isTextType, parseResponses, prepareHtml, rawTextToBin, resolveHref, toDataUrl,
} from '../demos/webserv/client.js';
import defaultConf from '../demos/webserv/default.conf?raw';
import Icon from '../components/Icon';
import { usePageTitle } from '../lib/usePageTitle';

const browserPresets = [
  { label: 'Ana sayfa', method: 'GET', port: 8080, path: '/' },
  { label: 'Ekip sayfası', method: 'GET', port: 8080, path: '/crew/' },
  { label: 'Dizin listesi', method: 'GET', port: 8080, path: '/gallery/' },
  { label: '301 yönlendirme', method: 'GET', port: 8080, path: '/old' },
  { label: 'Özel 404', method: 'GET', port: 8080, path: '/boyle-bir-sayfa-yok' },
  { label: 'CGI', method: 'GET', port: 8080, path: '/cgi-bin/hello.js?ad=ziyaretci' },
  { label: 'Dosya yükle', method: 'POST', port: 8080, path: '/uploads/not.txt', body: 'Merhaba webserv!' },
  { label: 'Dosyayı sil', method: 'DELETE', port: 8080, path: '/uploads/not.txt' },
  { label: '405', method: 'DELETE', port: 8080, path: '/index.html' },
  { label: 'İkinci site :8081', method: 'GET', port: 8081, path: '/' },
];

const rawPresets = [
  {
    label: 'Pipelining',
    port: 8080,
    text: 'GET /old HTTP/1.1\nHost: localhost\n\nGET /gallery/note1.txt HTTP/1.1\nHost: localhost\n\nGET /yok HTTP/1.1\nHost: localhost\n\n',
  },
  {
    label: 'Chunked yükleme',
    port: 8080,
    text: 'POST /uploads/parca.txt HTTP/1.1\nHost: localhost\nTransfer-Encoding: chunked\nConnection: close\n\n7\nMerhaba\n8\n, dunya!\n0\n\n',
  },
  { label: 'Path traversal', port: 8080, text: 'GET /gallery/../../etc/passwd HTTP/1.1\nHost: localhost\nConnection: close\n\n' },
  { label: 'Null bayt', port: 8080, text: 'GET /index.html%00.jpg HTTP/1.1\nHost: localhost\n\n' },
  { label: '413 büyük gövde', port: 8080, text: 'POST / HTTP/1.1\nHost: localhost\nContent-Length: 2000000\n\n' },
  { label: 'Host başlığı yok', port: 8080, text: 'GET / HTTP/1.1\nConnection: close\n\n' },
  { label: 'HTTP/2.0', port: 8080, text: 'GET / HTTP/2.0\nHost: localhost\n\n' },
  { label: 'Yarım istek', port: 8080, text: 'GET / HTTP/1.1\nHost: localhost\n' },
];

const statusClass = (s) => (s >= 400 ? 'is-error' : s >= 300 ? 'is-redirect' : s >= 200 ? 'is-ok' : 'is-info');
const fmtSize = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`);

const confForDisplay = defaultConf
  .split('\n')
  .filter((l) => !l.trim().startsWith('#'))
  .join('\n')
  .replace(/\n{3,}/g, '\n\n')
  .trim();

function bodyAsText(msg) {
  if (!msg.body.length) return '';
  if (!isTextType(msg.contentType)) return `[ikili veri · ${fmtSize(msg.body.length)}]`;
  const text = binToUtf8(msg.body);
  return text.length > 6000 ? `${text.slice(0, 6000)}\n… (${fmtSize(msg.body.length)})` : text;
}

export default function WebservPage() {
  usePageTitle('Webserv demosu');
  const [env, setEnv] = useState(null);
  const [mode, setMode] = useState('browser');
  const [form, setForm] = useState({ method: 'GET', port: 8080, path: '/', body: '' });
  const [raw, setRaw] = useState({ port: 8080, text: rawPresets[0].text });
  const [result, setResult] = useState(null);
  const [tab, setTab] = useState('preview');
  const [busy, setBusy] = useState(false);
  const [fsVersion, setFsVersion] = useState(0);
  const cookie = useRef('');
  const frameRef = useRef(null);

  const boot = useCallback(async () => {
    const vfs = await loadVfs();
    cookie.current = '';
    setEnv({ vfs, server: new Webserv(defaultConf, vfs, { runCgi }) });
    setFsVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    boot();
  }, [boot]);

  const exchange = useCallback(
    async (bin, port) => {
      const conn = env.server.connect(LOCALHOST, port);
      if (!conn) return { refused: true, messages: [], trace: [] };
      await conn.send(bin);
      return {
        messages: parseResponses(conn.output.join('')),
        trace: conn.trace,
        state: conn.closed ? 'closed' : conn.waiting ? 'waiting' : 'open',
      };
    },
    [env],
  );

  const run = useCallback(
    async (spec) => {
      if (!env || busy) return;
      setBusy(true);
      const port = spec.port;
      const requestBin = spec.mode === 'raw' ? rawTextToBin(spec.text) : buildRequest({ ...spec, cookie: cookie.current });
      const currentPath = spec.mode === 'raw' ? (spec.text.split(/\s+/)[1] ?? '/') : spec.path;
      const next = { id: Date.now(), requestBin, port, path: currentPath, messages: [], trace: [], subrequests: [], preview: { kind: 'empty' } };

      try {
        Object.assign(next, await exchange(requestBin, port));
        const last = next.messages[next.messages.length - 1];

        if (spec.mode !== 'raw') {
          const sid = /sid=[0-9a-f]+/.exec(last?.header('Set-Cookie') ?? '');
          if (sid) cookie.current = sid[0];
        }

        if (next.refused) next.preview = { kind: 'refused' };
        else if (!last) next.preview = { kind: 'empty' };
        else if (last.status >= 300 && last.status < 400 && last.header('Location'))
          next.preview = { kind: 'redirect', location: last.header('Location'), status: last.status };
        else if (last.contentType.startsWith('text/html')) {
          const fetchSub = async (path) => {
            const sub = await exchange(buildRequest({ method: 'GET', path, port, cookie: cookie.current }), port);
            return sub.messages[sub.messages.length - 1] ?? null;
          };
          const { html, subrequests } = await prepareHtml(last.body, currentPath.split('?')[0], fetchSub);
          next.preview = { kind: 'html', html };
          next.subrequests = subrequests;
        } else if (last.contentType.startsWith('image/')) next.preview = { kind: 'image', url: toDataUrl(last.body, last.contentType) };
        else next.preview = { kind: 'text', text: bodyAsText(last) };
      } catch (e) {
        if (!(e instanceof CgiUnsupported)) throw e;
        next.preview = { kind: 'unsupported', interpreter: e.interpreter };
      } finally {
        setBusy(false);
      }
      setResult(next);
      setFsVersion((v) => v + 1);
      setTab((t) => (spec.mode === 'raw' && next.messages.length !== 1 ? 'raw' : t === 'request' ? 'preview' : t));
    },
    [env, busy, exchange],
  );

  const booted = useRef(false);
  useEffect(() => {
    if (env && !booted.current) {
      booted.current = true;
      run({ mode: 'browser', ...form });
    }
  }, [env]);

  const navigate = (path, port = result?.port ?? 8080) => {
    const spec = { method: 'GET', port, path, body: '' };
    setMode('browser');
    setForm(spec);
    run({ mode: 'browser', ...spec });
  };

  const onFrameLoad = () => {
    const doc = frameRef.current?.contentDocument;
    if (!doc) return;
    doc.addEventListener('click', (e) => {
      const a = e.target.closest?.('a[href]');
      if (!a) return;
      e.preventDefault();
      const path = resolveHref(a.getAttribute('href'), result.path.split('?')[0]);
      if (path) navigate(path);
    });
  };

  const tree = useMemo(() => (env ? env.vfs.tree('./www') : []), [env, fsVersion]);
  const startup = useMemo(() => (env ? env.server.startupLog() : []), [env]);
  const last = result?.messages[result.messages.length - 1];
  const preview = result?.preview;

  return (
    <section className="page container demo-page">
      <Link to="/proje/webserv" className="back-link">
        <Icon name="arrowLeft" size={14} /> Webserv projesi
      </Link>
      <header className="page__head page__head--compact">
        <h1>Webserv <span className="chip">C++ → JS</span></h1>
        <p className="page__lead">
          C++98 ile yazdığımız HTTP/1.1 sunucusunun istek işleme çekirdeği burada, tarayıcının içinde çalışıyor. Bir istek
          gönder; sunucunun ürettiği ham yanıtı, sayfayı ve verdiği kararları gör. Yanıtlar, derlenmiş gerçek sunucuyla 88
          istekte bayt bayt karşılaştırılarak doğrulandı.
        </p>
      </header>

      <div className="demo-layout">
        <div className="demo-main">
          <div className="ws-compose card">
            <div className="ws-compose__head">
              <div className="segmented segmented--flush ws-mode" role="tablist" aria-label="İstek türü">
                {[['browser', 'Tarayıcı'], ['raw', 'Ham HTTP']].map(([m, label]) => (
                  <button key={m} role="tab" aria-selected={mode === m} className={mode === m ? 'is-active' : ''} onClick={() => setMode(m)}>
                    {label}
                  </button>
                ))}
              </div>
              <span className="ws-compose__hint">
                {mode === 'browser' ? 'Adres çubuğu gibi: yöntem, port ve yol seç.' : 'İsteği bayt bayt kendin yaz. Satır sonları CRLF olarak gönderilir.'}
              </span>
            </div>

            {mode === 'browser' ? (
              <form
                className="ws-url"
                onSubmit={(e) => {
                  e.preventDefault();
                  run({ mode: 'browser', ...form });
                }}
              >
                <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} aria-label="Yöntem">
                  {['GET', 'POST', 'DELETE'].map((m) => <option key={m}>{m}</option>)}
                </select>
                <span className="ws-url__host">
                  http://127.0.0.1:
                  <select value={form.port} onChange={(e) => setForm({ ...form, port: Number(e.target.value) })} aria-label="Port">
                    <option>8080</option>
                    <option>8081</option>
                  </select>
                </span>
                <input
                  className="ws-url__path"
                  value={form.path}
                  onChange={(e) => setForm({ ...form, path: e.target.value })}
                  spellCheck="false"
                  autoComplete="off"
                  aria-label="Yol"
                />
                <button className="btn btn--primary btn--sm" type="submit" disabled={!env || busy}>
                  <Icon name="play" size={11} /> Gönder
                </button>
                {form.method === 'POST' && (
                  <textarea
                    className="ws-textarea ws-url__body"
                    rows={3}
                    value={form.body}
                    onChange={(e) => setForm({ ...form, body: e.target.value })}
                    placeholder="İstek gövdesi (dosyanın içeriği)"
                    spellCheck="false"
                    aria-label="İstek gövdesi"
                  />
                )}
              </form>
            ) : (
              <form
                className="ws-rawform"
                onSubmit={(e) => {
                  e.preventDefault();
                  run({ mode: 'raw', ...raw });
                }}
              >
                <textarea
                  className="ws-textarea"
                  rows={9}
                  value={raw.text}
                  onChange={(e) => setRaw({ ...raw, text: e.target.value })}
                  spellCheck="false"
                  aria-label="Ham HTTP isteği"
                />
                <div className="ws-rawform__foot">
                  <label>
                    Port
                    <select value={raw.port} onChange={(e) => setRaw({ ...raw, port: Number(e.target.value) })}>
                      <option>8080</option>
                      <option>8081</option>
                      <option>9090</option>
                    </select>
                  </label>
                  <button className="btn btn--primary btn--sm" type="submit" disabled={!env || busy}>
                    <Icon name="play" size={11} /> Gönder
                  </button>
                </div>
              </form>
            )}

            <div className="presets">
              {(mode === 'browser' ? browserPresets : rawPresets).map((p) => (
                <button
                  key={p.label}
                  className="filter"
                  disabled={!env || busy}
                  onClick={() => {
                    if (mode === 'browser') {
                      const spec = { method: p.method, port: p.port, path: p.path, body: p.body ?? '' };
                      setForm(spec);
                      run({ mode: 'browser', ...spec });
                    } else {
                      setRaw({ port: p.port, text: p.text });
                      run({ mode: 'raw', port: p.port, text: p.text });
                    }
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="ws-response card">
            <div className="ws-response__head">
              <div className="ws-statuses">
                {!result && <span className="ws-status is-info">{env ? 'hazır' : 'www/ yükleniyor…'}</span>}
                {result?.refused && <span className="ws-status is-error">Connection refused</span>}
                {result?.messages.map((m, i) => (
                  <span key={i} className={`ws-status ${statusClass(m.status)}`}>{m.statusLine.replace('HTTP/1.1 ', '')}</span>
                ))}
                {result && !result.refused && !result.messages.length && preview?.kind !== 'unsupported' && (
                  <span className="ws-status is-info">yanıt yok</span>
                )}
              </div>
              <div className="segmented segmented--flush" role="tablist" aria-label="Görünüm">
                {[['preview', 'Önizleme'], ['raw', 'Ham yanıt'], ['request', 'İstek']].map(([t, label]) => (
                  <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'is-active' : ''} onClick={() => setTab(t)}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="ws-response__body">
              {tab === 'preview' && preview?.kind === 'html' && (
                <iframe
                  ref={frameRef}
                  key={result.id}
                  className="ws-frame"
                  title="Sunucunun döndürdüğü sayfa"
                  sandbox="allow-same-origin"
                  srcDoc={preview.html}
                  onLoad={onFrameLoad}
                />
              )}
              {tab === 'preview' && preview?.kind === 'image' && (
                <div className="ws-center"><img src={preview.url} alt="Sunucunun döndürdüğü resim" /></div>
              )}
              {tab === 'preview' && preview?.kind === 'text' && <pre className="ws-pre">{preview.text || '(boş gövde)'}</pre>}
              {tab === 'preview' && preview?.kind === 'redirect' && (
                <div className="ws-center ws-note">
                  <p>
                    Sunucu <strong>{preview.status}</strong> ile <code>{preview.location}</code> adresine yönlendiriyor. Gerçek bir
                    tarayıcı bu adrese kendiliğinden yeni bir istek gönderir.
                  </p>
                  {resolveHref(preview.location, result.path) && (
                    <button className="btn btn--ghost btn--sm" onClick={() => navigate(resolveHref(preview.location, result.path))}>
                      Yönlendirmeyi takip et <Icon name="arrowRight" size={13} />
                    </button>
                  )}
                </div>
              )}
              {tab === 'preview' && preview?.kind === 'unsupported' && (
                <div className="ws-center ws-note">
                  <p>
                    Bu istek <code>{preview.interpreter}</code> ile bir CGI betiği çalıştırır. Gerçek sunucu bunu <code>fork</code> ve{' '}
                    <code>execve</code> ile yapar; tarayıcıda Python yorumlayıcısı olmadığı için demo bu betiği çalıştıramıyor.
                  </p>
                  <button className="btn btn--ghost btn--sm" onClick={() => navigate('/cgi-bin/hello.js?ad=ziyaretci')}>
                    Aynı betiğin JavaScript sürümünü dene <Icon name="arrowRight" size={13} />
                  </button>
                </div>
              )}
              {tab === 'preview' && preview?.kind === 'refused' && (
                <div className="ws-center ws-note">
                  <p>Bu portu dinleyen bir soket yok. Yapılandırmada yalnızca 8080 ve 8081 tanımlı.</p>
                </div>
              )}
              {tab === 'preview' && preview?.kind === 'empty' && (
                <div className="ws-center ws-note">
                  <p>
                    {result?.state === 'waiting'
                      ? `İstek tamamlanmadı. Sunucu verinin devamını bekliyor; ${HEADER_RECEIVE_TIMEOUT_SECONDS} saniye içinde gelmezse bağlantıyı kapatır.`
                      : 'Sunucu bir yanıt göndermedi.'}
                  </p>
                </div>
              )}
              {tab === 'preview' && !result && <div className="ws-center ws-note"><p>Sunucu başlatılıyor…</p></div>}

              {tab === 'raw' && (
                <pre className="ws-pre ws-pre--http">
                  {result?.messages.length
                    ? result.messages.map((m, i) => (
                        <span key={i} className="ws-msg">
                          <b className={statusClass(m.status)}>{m.statusLine}</b>
                          {'\n'}
                          {m.headers.map(([k, v]) => (
                            <span key={k + v}><i>{k}:</i> {v}{'\n'}</span>
                          ))}
                          {m.body.length > 0 && `\n${bodyAsText(m)}`}
                          {i < result.messages.length - 1 ? '\n\n' : ''}
                        </span>
                      ))
                    : '(yanıt yok)'}
                </pre>
              )}
              {tab === 'request' && (
                <pre className="ws-pre ws-pre--http">
                  {result ? binToUtf8(result.requestBin).replace(/\r\n/g, '↵\n') : ''}
                </pre>
              )}
            </div>

            {result && (
              <div className="ws-response__foot">
                <span>
                  Bağlantı:{' '}
                  {result.refused
                    ? 'kurulamadı'
                    : result.state === 'closed'
                      ? 'sunucu kapattı'
                      : result.state === 'waiting'
                        ? 'açık, veri bekleniyor'
                        : 'açık (keep-alive)'}
                </span>
                {last && <span>{fmtSize(last.raw.length)} · {last.contentType || 'gövde yok'}</span>}
              </div>
            )}
          </div>

          {result && (result.trace.length > 0 || result.subrequests.length > 0) && (
            <div className="card ws-trace">
              <h2 className="card-title">Sunucu ne yaptı?</h2>
              <ol>
                {result.trace.map((t, i) => <li key={i}>{t}</li>)}
                {result.subrequests.map((s, i) => (
                  <li key={`s${i}`} className="is-sub">
                    tarayıcı sayfadaki kaynağı istedi: GET {s.path} → {s.status || 'yanıt yok'}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        <aside className="demo-side">
          <div className="card">
            <h2 className="card-title">./webserv</h2>
            <pre className="ws-log">
              <span className="hl-prompt">$</span> ./webserv configs/default.conf{'\n'}
              {startup.join('\n')}
            </pre>
          </div>

          <div className="card">
            <h2 className="card-title ws-tree__title">
              Dosya sistemi
              <button className="ws-reset" onClick={boot} title="Yüklenen dosyaları sil, www/ klasörünü ilk haline getir">
                <Icon name="reset" size={12} /> sıfırla
              </button>
            </h2>
            <ul className="ws-tree">
              <li className="is-dir">www/</li>
              {tree.map((f) => (
                <li key={f.path} className={f.isDir ? 'is-dir' : ''} style={{ paddingLeft: 14 + f.depth * 14 }}>
                  {f.isDir ? (
                    `${f.name}/`
                  ) : (
                    <button onClick={() => navigate('/' + f.path.replace(/^www\//, ''), 8080)} title="Bu dosyayı GET ile iste">
                      {f.name}
                    </button>
                  )}
                  {!f.isDir && <span>{fmtSize(f.size)}</span>}
                </li>
              ))}
            </ul>
          </div>

          <details className="card source">
            <summary>configs/default.conf</summary>
            <pre className="code"><code>{confForDisplay}</code></pre>
          </details>

          <details className="card source">
            <summary>Neler port edildi?</summary>
            <ul className="bullets ws-scope">
              <li>İstek ayrıştırma, chunked çözme, keep-alive ve pipelining</li>
              <li>Yapılandırma ayrıştırıcısı, sanal sunucu ve location seçimi</li>
              <li>GET, POST, DELETE, autoindex, yönlendirme, hata sayfaları</li>
              <li>CGI ortam değişkenleri ve çıktı ayrıştırma; hello.js bir Web Worker’da çalışır</li>
              <li>Port edilmeyen: soketler ve poll() döngüsü; yerine bellek içi bağlantı var</li>
              <li>Python CGI tarayıcıda çalıştırılamaz</li>
            </ul>
          </details>
        </aside>
      </div>
    </section>
  );
}
