# Bulut Taktik Tahtam

Antrenörler için Android taktik tahtası. Kulüpten bağımsızdır: uygulamayı alan kulüp ilk açılışta adını, logosunu ve iki rengini girer; saha ortası, 3D panolar, görsel, video, PDF ve maç günü kartı bu bilgilerle çıkar. Her şey telefonda saklanır, internet gerekmez (yalnız YouTube videosu açmak internet ister).

## Yapı

| Yer | Ne |
| --- | --- |
| `app.config.json` | **Paket adı, uygulama adı ve sürüm. Tek ayar burasıdır.** |
| `www/` | Uygulamanın kendisi (düz JavaScript, derleme adımı yok) |
| `www/lang/tr.js` | Bütün arayüz metinleri. Yeni dil: dosyayı kopyala, çevir, `index.html` içindeki satırı değiştir |
| `www/js/core.js` | Saha, diziliş, çizim hesapları |
| `www/js/board.js` | Liste ve çizim ekranı |
| `www/js/club.js` | Kulüp kurulumu, kadro ve gruplar, yedek, hakkında |
| `www/js/store.js` | Cihazdaki kayıt (IndexedDB) |
| `www/js/out.js`, `show.js`, `plan.js`, `view3d.js` | Çıktılar, sunum, seans planı, 3D |
| `android/` | Capacitor Android projesi |
| `tests/` | Çekirdek ve arayüz testleri |
| `docs/` | Lisans kontrolü, bulut ve lisanslama önerisi |

## Paket adını değiştirmek

`app.config.json` içindeki `appId` değerini değiştir, sonra yeniden derle. Başka dosyaya dokunmak gerekmez.
Telefon, paket adı farklı olan uygulamayı ayrı bir uygulama sayar; eski kayıtlar yeni pakete geçmez (önce "Yedek al").

## Derleme

Node 22, JDK 21 ve Android SDK (platform 35) gerekir.

```
npm ci
npx cap sync android
cd android && ./gradlew assembleRelease
```

İmza için `android/keystore.properties` dosyası gerekir (depoya girmez):

```
storeFile=/tam/yol/anahtar.jks
storePassword=...
keyAlias=...
keyPassword=...
```

Bu dosya yoksa imzasız APK çıkar. **İmza anahtarını kaybetme:** telefon, başka anahtarla imzalanmış güncellemeyi kurmaz.

## Testler

```
node tests/core.test.cjs
npx http-server www -p 8765 &
BTT_BASE=http://127.0.0.1:8765 node tests/ui.cjs
```

Arayüz testleri Playwright ile telefon boyutunda, dokunmatik olarak çalışır (`npm i -D playwright` ve `npx playwright install chromium` gerekir).
