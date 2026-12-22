# Hüseyin Sarpkaya — Portfolyo

**🔗 [huseyinsarpkaya.github.io](https://huseyinsarpkaya.github.io)**

42 Kocaeli'de yazdığım projelerin portfolyo sitesi. Fract-ol, Push_swap ve Webserv projelerimin C/C++
kodunu satır satır JavaScript'e taşıdım; üçü de tarayıcıda canlı demo olarak çalışıyor.

[![Site önizlemesi](public/og.png)](https://huseyinsarpkaya.github.io)

## Canlı demolar

| Demo | Ne yapıyor |
|---|---|
| [Fract-ol](https://huseyinsarpkaya.github.io/demo/fractol) | Mandelbrot ve Julia kümeleri; yakınlaştırma, kaydırma, renk paletleri |
| [Push_swap](https://huseyinsarpkaya.github.io/demo/push-swap) | Sıralama algoritmasını adım adım iki yığın üzerinde gösteriyor |
| [Webserv](https://huseyinsarpkaya.github.io/demo/webserv) | HTTP/1.1 sunucusuna istek gönderip yanıtı ham ve sayfa olarak görme |

### Demolar orijinal koda sadık mı?

Üç port da orijinal kodla karşılaştırılarak test edildi:

- **Push_swap:** 1.676 girdide (tüm 2–5 elemanlı permütasyonlar, 500 elemana kadar rastgele girdiler,
  hatalı girdiler) C binary'siyle birebir aynı hamle dizisi ve aynı `Error` çıktıları.
- **Fract-ol:** Orijinal `mandelbrot.c`, `julia.c`, `color.c` ve `utils.c` sahte bir `mlx.h` ile derlenip
  zoom dizilerinden sonra 31.088 pikselde renk değerleri karşılaştırıldı; fark yok.
- **Webserv:** Gerçek sunucu ve JS portu aynı 88 isteği (statik dosyalar, yükleme/silme, chunked gövde,
  pipelining, CGI, hata durumları, path traversal ve null bayt denemeleri) bayt bayt aynı yanıtladı.
  Soketler ve `poll()` döngüsü port edilmedi; Python CGI yerine `hello.js` bir Web Worker'da çalışıyor.

## Teknik

- **React 19 + Vite**, sunucu ya da veritabanı yok; GitHub Pages'te statik olarak yayınlanıyor.
- Ağır hesaplar (fraktal çizimi, CGI) **Web Worker**'larda; demolar yalnızca açıldıklarında yükleniyor.
- GitHub verisi (repo tarihleri, dil oranları) site çalışırken değil, **build sırasında** çekiliyor.
  GitHub Actions her push'ta ve her gün bu veriyi yenileyip siteyi yeniden yayınlıyor.
- Her sayfa için ayrı HTML üretiliyor (arama motorları ve paylaşım önizlemesi için).
- Lighthouse: erişilebilirlik, en iyi uygulamalar ve SEO'da 100.

## Yerelde çalıştırma

```bash
npm install
npm run dev     # http://localhost:5173
npm run build   # dist/ klasörüne üretim çıktısı
```
