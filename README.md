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
| `www/js/out.js`, `show.js`, `plan.js` | Çıktılar, sunum (sesli anlatım ve taktik sorusu dahil), seans planı |
| `www/js/view3d.js`, `figur.js`, `beden.js`, `three.js` | 3D sahne: stat, kamera, oyuncu bedeni ve vuruş hareketleri |
| `www/js/hazir.js`, `ai.js`, `soru.js`, `olcu.js` | 54 hazır çalışma, yazarak hazırlama (telefonda, internetsiz), taktik sorusu, analiz çizgileri |
| `www/js/sezon.js`, `yoklama.js`, `kadro.js` | Sezon planı ve oyuncu hedefleri, idman yoklaması, yalnız gelenlerle diziliş |
| `www/js/ozet.js`, `video.js` | 3D maç özeti videosu, maç videosu üstüne çizim |
| `android/` | Capacitor Android projesi |
| `tests/` | Çekirdek ve arayüz testleri |
| `docs/` | Lisans kontrolü, bulut ve lisanslama önerisi |

## Paket adını değiştirmek

`app.config.json` içindeki `appId` değerini değiştir, sonra yeniden derle. Başka dosyaya dokunmak gerekmez.
Telefon, paket adı farklı olan uygulamayı ayrı bir uygulama sayar; eski kayıtlar yeni pakete geçmez (önce "Yedek al").

## Derleme

Node 22, JDK 21 ve Android SDK (platform 36) gerekir.

```
npm ci
npx cap sync android
cd android && ./gradlew assembleRelease   # telefona elle kurulan APK
./gradlew bundleRelease                    # Play Console için AAB (app/build/outputs/bundle/release)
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
node tests/motor.test.cjs
npx http-server www -p 8765 &
BTT_BASE=http://127.0.0.1:8765 node tests/ui.cjs
```

Uzun sürerse parçalara bölüp aynı anda çalıştır: `BTT_DILIM=1/3`, `2/3`, `3/3`.

Arayüz testleri Playwright ile telefon boyutunda, dokunmatik olarak çalışır (`npm i -D playwright` ve `npx playwright install chromium` gerekir).

## Ödev ve canlı ortak tahta (1.8.0)

- **Ödev** (`www/js/odev.js`): tahta gruba gönderilir. Oyuncu üyeliksiz, grubun bağlantısından izler; hoca kimin izlediğini ve bildiğini görür. Yalnız kısa ad gider, veli izni onaylanmadan gönderilmez.
- **Oyuncu sayfası** webfabrik-yonetim deposunda `site/izle/` klasöründedir ve buradaki tahta ile 3D dosyalarını kullanır. `core`, `orders`, `olcu`, `show`, `view3d`, `figur`, `beden`, `lang` ya da `css` değişip sürüm artınca `araclar/izle-paketi.sh ../webfabrik-yonetim` çalıştırılır, sunucu paketi yeniden hazırlanır.
- **Canlı tahta** (`www/js/canli.js`): tahta parçalara ayrılır, yalnız değişenler gidip gelir. Karşıdan gelen metin `core.clean` ile temizlenir. Katılanın telefonuna tahta yazılmaz (`E.guest`).
- **Android:** telefonun genel bulut yedeği kapalıdır (`allowBackup=false`); oyuncu bilgisi ve oturum anahtarı oraya karışmaz.
- Test: `tests/ekip.cjs` (iki telefon ve oyuncu tarayıcısı, gerçek API).

## Yeni özellikler (1.7.0)

- **Fotoğraftan tahta** (`www/js/foto.js`): kâğıttaki diziliş telefonda okunur, fotoğraf dışarı gitmez ve saklanmaz. Köşeler bulunur, saha düzeltilir, yuvarlaklar ve çarpılar aranır. Hoca köşeleri ve bulunanları onaylar. Oklar okunmaz. Görüntü işleme saf JavaScript'tir, `tests/yardim/kagit.cjs` yapay kâğıt fotoğrafı üretir.
- **Gelişim karnesi** (`www/js/karne.js`): yoklama, maç ve hedeflerden oyuncu başına bir A4 sayfa. Hocanın notu ve fotoğraf ancak işaretlenirse girer.
- **Tanıtım** (`www/js/tanitim.js`): ilk kurulumda bir kez açılır (`btt_tanitim`), kulüp menüsünden yeniden açılır.
- **WhatsApp'a gönder**: paylaş menüsünün ilk satırı. Android'de `PaylasPlugin.java` dosyayı doğrudan WhatsApp'a verir; yalnız önbellekteki `paylas/` klasöründen dosya kabul eder.

## Komutlar ve 3D'de çalışma (1.6.0)

- "Komut" aracında oyuncuya dokunup 41 komuttan biri verilir ya da oyuncudan sürüklenir; "Tümü" bütün komutları açar. "Takıma komut" bütün takıma verir. Çoklu seçimde aynı komut birkaç oyuncuya birden verilir.
- Bir adımdaki komutlar birlikte oynar. `k` karesinden sonrakine giden komut oyuncunun kendisindedir: `item.ac[k]` komut, `item.cn[k]` hoca notu. `frames[k].a = 1`: süre komutlardan hesaplanır. Yerler yine `item.tr` içindedir; eski sürüm, video, sunum ve hesaba yedekleme aynı kaydı okur.
- 1.3 ile 1.5 arasındaki kayıtlar (`frames[k].c`) açılırken yeni biçime çevrilir; yerler ve notlar aynı kalır.
- Vuruş ve top teması `T.ACTS` içindeki yükseklik ve uzvun hesabından gelir; kaydedilmez, oynarken hesaplanır.
- Tahtadaki "3D" düğmesi bütün araçları 3D sahnede açar. Üstteki saydam tuval dokunmayı alır; `view3d.js` içindeki `lens()` dünya ile ekran arasında çevirir, `pick()` dokunulan oyuncuyu bulur. Fotoğraf sahada 3D açılmaz.

## Yeni kayıt türleri (1.6.0)

- `kind: 'yoklama'` idman yoklaması, `kind: 'plan'` sezon planı, `kind: 'audio'` sesli anlatım. Hepsi hesaba yedeklenir; eski sürümler görmezden gelir.
- Maç videosu telefondan çıkmaz ve kaydedilmez; yalnız çizimli kısa video ya da görsel paylaşılır.
- Sesli anlatım için mikrofon izni ilk kullanımda sorulur.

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
- Mağaza üzerinden satın alma henüz yok. Google Play kuralı gereği uygulamada fiyat ve "Lisans al" görünmez (`maker.js` içinde `sell: false`).
- `maker.js` içinde `api` boş bırakılırsa uygulama üyeliksiz çalışır. Test: `tests/uyelik.cjs` (sahte Google ve Apple için `WF_SAHTE`, webfabrik-yonetim deposundaki `tests/sahte-kimlik.cjs`).

## Hesaba yedekleme (1.2.0)

Kod: `www/js/sync.js`; sunucu: webfabrik-yonetim deposunda `sunucu/api/src/btt.php` (`/api/btt/v1/...`, ayrı veritabanı).

- Üye onay vermeden hiçbir kayıt gitmez. Kulüp menüsü > "Hesaba yedekleme"den açılır, durdurulur, hesaptaki kopya silinir.
- Her kayıt önce cihaza yazılır. İnternet yokken biriken fark, bağlanınca gider; uygulama kapansa da unutulmaz.
- Aynı kayıt iki telefonda değiştiyse farklı alanlar birleştirilir, aynı alan değiştiyse iki hâl de saklanır (kopya). Bir telefonda silinip diğerinde çalışılan kayıt silinmez. Kulüp bilgisi farklıysa üyeye sorulur.
- Aynı telefonda her hesabın kayıtları ayrı veritabanındadır.
- Sunucuda yedek veritabanı kurulmamışsa uygulama eskisi gibi yalnız cihazda çalışır.
- Test: `tests/yedek.cjs` (iki ayrı telefon oturumu, gerçek API).
