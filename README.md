# Bulut Taktik Tahtam

Antrenörler için Android taktik tahtası. Kulüpten bağımsızdır: uygulamayı alan kulüp ilk açılışta adını, logosunu ve iki rengini girer; saha ortası, 3D panolar, görsel, video, PDF ve maç günü kartı bu bilgilerle çıkar. Her şey önce telefonda saklanır ve uygulama internetsiz çalışır; üye isterse kayıtları hesabına yedeklenir ve telefonları arasında eşitlenir.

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
| `www/js/sync.js` | Hesaba yedekleme ve eşitleme |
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

## Üyelik ve lisans (1.1.0)

Uygulama açılışta WebFabrik merkezine bağlanır (`www/js/uyelik.js`; adres ve kısa ad `www/js/maker.js` içinde).

- Giriş ya da üyelik (e-posta + şifre), e-posta kodu, üyelik formu (ad soyad, kulüp, şehir; görev ve telefon isteğe bağlı) ve KVKK onayı.
- Form tamamlanınca ücretsiz deneme başlar (süre merkezde ayarlanır, 24 saat). Süre dolunca kilit ekranı gelir; lisans yönetim uygulamasından açılır.
- Lisans kişiye verilir. Aynı telefonda ikinci hesap yeni deneme alamaz. Bağlantı yokken süresi dolmamış deneme ya da lisansla uygulama açılır.
- Mağaza üzerinden satın alma ve Google ile giriş henüz yok.
- `maker.js` içinde `api` boş bırakılırsa uygulama üyeliksiz çalışır. Test: `tests/uyelik.cjs`.

## Hesaba yedekleme (1.2.0)

Kod: `www/js/sync.js`; sunucu: webfabrik-yonetim deposunda `sunucu/api/src/btt.php` (`/api/btt/v1/...`, ayrı veritabanı).

- Üye onay vermeden hiçbir kayıt gitmez. Kulüp menüsü > "Hesaba yedekleme"den açılır, durdurulur, hesaptaki kopya silinir.
- Her kayıt önce cihaza yazılır. İnternet yokken biriken fark, bağlanınca gider; uygulama kapansa da unutulmaz.
- Aynı kayıt iki telefonda değiştiyse farklı alanlar birleştirilir, aynı alan değiştiyse iki hâl de saklanır (kopya). Bir telefonda silinip diğerinde çalışılan kayıt silinmez. Kulüp bilgisi farklıysa üyeye sorulur.
- Aynı telefonda her hesabın kayıtları ayrı veritabanındadır.
- Sunucuda yedek veritabanı kurulmamışsa uygulama eskisi gibi yalnız cihazda çalışır.
- Test: `tests/yedek.cjs` (iki ayrı telefon oturumu, gerçek API).
