# Hüseyin Sarpkaya — Portfolyo

React + Vite ile yazılmış statik portfolyo sitesi. Backend ya da veritabanı yok; GitHub Pages'te çalışır.

## Geliştirme

```bash
npm install
npm run dev            # http://localhost:5173
npm run fetch-github   # public/github-data.json dosyasını yeniler
npm run build          # dist/ klasörüne üretim çıktısı
```

## Yapı

| Yol | İçerik |
|---|---|
| `src/data/profile.js` | İsim, hakkında metni, iletişim bağlantıları. Boş alanlar sitede gizlenir. |
| `src/data/projects.js` | Proje kartları ve detay sayfalarının metinleri |
| `src/demos/fractol/` | Fractol'un C → JS portu (çizim bir Web Worker'da yapılır) |
| `src/demos/pushswap/` | Push_swap'ın C → JS portu ve yığın görselleştirmesi |
| `src/demos/webserv/` | Webserv'in C++ → JS portu, repodaki `www/` klasörü ve `default.conf` |
| `scripts/fetch-github.mjs` | GitHub API'den repo tarihleri, dosya sayıları ve dil oranlarını çeker |
| `scripts/prerender.mjs` | Build sonrası her sayfaya ayrı HTML (başlık, açıklama, paylaşım etiketleri) ve `sitemap.xml` yazar |
| `scripts/og/og-image.html` | Paylaşım önizleme görselinin kaynağı; `public/og.png` buradan üretilir (komut aşağıda) |
| `.github/workflows/deploy.yml` | Her push'ta ve her gün veriyi yenileyip GitHub Pages'e yayınlar |

Site çalışırken GitHub API'ye istek atmaz; tüm GitHub verisi build sırasında
`public/github-data.json` dosyasına yazılır. Bu yüzden API'nin saatlik istek sınırına takılmaz.

Paylaşım görselini değiştirdikten sonra yeniden üretmek için:

```bash
google-chrome --headless=new --hide-scrollbars --window-size=1200,630 \
  --screenshot=public/og.png scripts/og/og-image.html
```

## Yayınlama (GitHub Pages)

1. Bu klasörü `huseyinsarpkaya.github.io` adlı bir GitHub reposuna gönder. Site kök adreste çalışacak şekilde
   kurulu (`base: '/'`, adreslerde `#` yok); başka bir repo adı ya da alan adı kullanılırsa `vite.config.js`
   içindeki `base`, `profile.siteUrl` ve `public/robots.txt` güncellenmeli.
2. Repo ayarlarında **Settings → Pages → Source: GitHub Actions** seç.
3. `main` dalına her push'ta site otomatik olarak yayınlanır.

## Demoların doğruluğu

Üç port da orijinal kodla karşılaştırılarak test edildi:

- **Push_swap:** 1.676 girdide (tüm 2–5 elemanlı permütasyonlar, 500 elemana kadar rastgele girdiler,
  hatalı girdiler) C binary'siyle birebir aynı hamle dizisi ve aynı `Error` çıktıları.
- **Fract-ol:** Orijinal `mandelbrot.c`, `julia.c`, `color.c` ve `utils.c` sahte bir `mlx.h` ile derlenip
  zoom dizilerinden sonra 31.088 pikselde renk değerleri karşılaştırıldı; fark yok. (Demodaki "Mavi" palet
  web için eklendi; "Orijinal C" paleti bu doğrulanmış hesabı kullanır.)
- **Webserv:** Repo `make` ile derlenip `configs/default.conf` ile çalıştırıldı. 88 istek (statik dosyalar,
  618 KB'lık ikili dosya, yükleme/silme, chunked gövde, pipelining, `Expect: 100-continue`, CGI, hata
  durumları, path traversal ve null bayt denemeleri) hem gerçek sunucuya hem JS portuna gönderildi; yanıtlar
  bayt bayt aynı ve test sonunda `www/uploads/` içeriği iki tarafta da aynı. Karşılaştırmada yalnızca
  rastgele üretilen `sid` çerezi ve dosya sistemine bağlı olan dizin listeleme sırası eşitlendi.
  Repodan tek fark: `www/crew/` sayfasında takım arkadaşlarının fotoğrafları yerine baş harfleri var.
  Port edilmeyenler: soketler ve `poll()` döngüsü. Python CGI tarayıcıda çalıştırılamaz; `hello.js`
  bir Web Worker içinde çalışır.
