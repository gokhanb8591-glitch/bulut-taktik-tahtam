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
| `www/js/orders.js`, `plays.js` | Oyuncu ve takım komutları, hazır idman ve maç hareketleri |
| `www/js/match.js`, `matchday.js` | Maç kaydının hesapları, maç günü ekranı |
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

Uzun sürerse parçalara bölüp aynı anda çalıştır: `BTT_DILIM=1/3`, `2/3`, `3/3`.

Arayüz testleri Playwright ile telefon boyutunda, dokunmatik olarak çalışır (`npm i -D playwright` ve `npx playwright install chromium` gerekir).

## Komutlar ve 3D'de çalışma (1.3.0)

- "Komut" aracında oyuncuya dokunup komut verilir (pas, havadan, top sür, şut, kafa, koş, depar, pres, adam tut, topu kap, kurtar, yerine dön, bekle) ya da oyuncudan sürüklenir. "Takıma komut" bütün takıma verir.
- Bir adımdaki komutlar birlikte oynar. Adım `k`'nin komutları `frames[k].c` içindedir: `{ id, k: komut, to: [x, y] | tg: oyuncu, n: not }`. `frames[k].a = 1`: süre komutlardan hesaplanır. Oyuncuların yerleri yine `item.tr` içindedir; bu yüzden eski sürüm, video, sunum ve hesaba yedekleme aynı kaydı okur.
- Komutlar `runOrders` ile yere ve süreye çevrilir; top uçuşu ve oyuncu hareketi (`live`) kaydedilmez, oynarken hesaplanır.
- Tahtadaki "3D" düğmesi bütün araçları 3D sahnede açar. Üstteki saydam tuval dokunmayı alır; `view3d.js` içindeki `lens()` dünya ile ekran arasında çevirir, `pick()` dokunulan oyuncuyu bulur. Fotoğraf sahada 3D açılmaz.

## Maç günü (1.4.0)

- "Maçlar" sekmesi. Kadro bir gruptan ya da tahtadan gelir; açık tahtada paylaş menüsündeki "Bu kadroyla maç aç" da aynı işi yapar.
- Maç, kadronun tahtasının kopyasıyla açılır. Oyuncu değişikliği ve kırmızı kart bu maç tahtasına da işlenir; asıl tahta değişmez.
- Kayıt `kind: 'match'`tır, biçimi `match.js` başında yazılıdır. Saat başlangıç anından hesaplanır; uygulama kapansa da doğru kalır. Skor, sahadakiler ve oynanan dakikalar her zaman olaylardan hesaplanır.
- Maç kaydı da diğerleri gibi hesaba yedeklenir. Eski sürümler bu kaydı görmezden gelir.

## Üyelik ve lisans (1.1.0)

Uygulama açılışta WebFabrik merkezine bağlanır (`www/js/uyelik.js`; adres ve kısa ad `www/js/maker.js` içinde).

- Giriş ya da üyelik (e-posta + şifre), e-posta kodu, üyelik formu (ad soyad, kulüp, şehir; görev ve telefon isteğe bağlı) ve KVKK onayı.
- Form tamamlanınca ücretsiz deneme başlar (1 hafta; süre merkezde ayarlanır: WebFabrik Yönetim > Uygulamalar > Düzenle > "Ücretsiz deneme süresi (saat)" = 168). Süre dolunca kilit ekranı gelir; lisans yönetim uygulamasından açılır.
- Lisans kişiye verilir. Aynı telefonda ikinci hesap yeni deneme alamaz. Bağlantı yokken süresi dolmamış deneme ya da lisansla uygulama açılır.
- Google ve Apple ile giriş (1.5.0): düğmeler sunucuda tanım yapılınca kendiliğinden görünür (`GET /v1/auth/options`), uygulamayı yenilemek gerekmez. Google telefondaki hesapla (Credential Manager, `GirisPlugin.java`), Apple tarayıcı sekmesiyle çalışır; dönüş adresi `PAKET_ADI://giris`. Aynı e-postadaki üyeliğe bağlanır, ikinci hesap açılmaz. Tanım adımları: webfabrik-yonetim deposu, `sunucu/KURULUM.md`.
- İmza anahtarı ya da paket adı değişirse Google Cloud'daki Android istemcisi de güncellenmelidir (SHA-1).
- Mağaza üzerinden satın alma henüz yok.
- `maker.js` içinde `api` boş bırakılırsa uygulama üyeliksiz çalışır. Test: `tests/uyelik.cjs` (sahte Google ve Apple için `WF_SAHTE`, webfabrik-yonetim deposundaki `tests/sahte-kimlik.cjs`).

## Hesaba yedekleme (1.2.0)

Kod: `www/js/sync.js`; sunucu: webfabrik-yonetim deposunda `sunucu/api/src/btt.php` (`/api/btt/v1/...`, ayrı veritabanı).

- Üye onay vermeden hiçbir kayıt gitmez. Kulüp menüsü > "Hesaba yedekleme"den açılır, durdurulur, hesaptaki kopya silinir.
- Her kayıt önce cihaza yazılır. İnternet yokken biriken fark, bağlanınca gider; uygulama kapansa da unutulmaz.
- Aynı kayıt iki telefonda değiştiyse farklı alanlar birleştirilir, aynı alan değiştiyse iki hâl de saklanır (kopya). Bir telefonda silinip diğerinde çalışılan kayıt silinmez. Kulüp bilgisi farklıysa üyeye sorulur.
- Aynı telefonda her hesabın kayıtları ayrı veritabanındadır.
- Sunucuda yedek veritabanı kurulmamışsa uygulama eskisi gibi yalnız cihazda çalışır.
- Test: `tests/yedek.cjs` (iki ayrı telefon oturumu, gerçek API).
