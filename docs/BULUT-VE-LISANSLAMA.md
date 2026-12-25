# Bulut yedekleme ve lisanslama: öneri

> Güncel durum: üyelik ve lisans 1.1.0 ile, hesaba yedekleme 1.2.0 ile kendi sunucumuzda (Yol 2'nin kişisel hesaplı hâli) eklendi; bkz. README. Aşağıdaki metin o karardan önceki öneridir.
 Fiyatlar sağlayıcıya göre değişir; karar anında güncel fiyat sayfasına bakılmalı.

## Bugün ne var

Kayıtlar yalnız telefonda. Kulüp menüsündeki "Yedek al" bütün tahtaları, seansları, kadroyu ve kulüp bilgisini tek dosyaya çıkarır; "Yedekten yükle" başka telefonda geri getirir. Bu elle yapılan bir yedektir, eşitleme değildir.

## Buluta yedekleme ve cihazlar arası eşitleme

### Yol 1: Hocanın kendi Google Drive'ı (en ucuz)

- Hoca Google hesabıyla girer; uygulama yedek dosyasını o hesabın Drive'ındaki gizli uygulama klasörüne yazar ve oradan okur.
- Sunucu yok, aylık maliyet yok. Veriler kulübün değil hocanın hesabında durur.
- İş: Google girişi, yükleme ve indirme, çakışma kuralı (yeni olan kalır; mevcut "kopya aç" mantığı kullanılır). Yaklaşık 1-2 haftalık geliştirme.
- Kısıt: Google'ın uygulama doğrulama süreci gerekir. Hocalar arası ortak kütüphane bu yolla olmaz.

### Yol 2: Kendi sunucu (kulüp hesabı, tam eşitleme)

- Kulüp başına hesap; hocalar aynı kulübe bağlanır. Tahtalar otomatik eşitlenir, ortak kütüphane ve oyuncuya bağlantı gönderme geri gelebilir.
- Hazır bir arka uç hizmeti (Firebase ya da Supabase gibi) ile: giriş, veritabanı, dosya saklama. Küçük ölçekte (onlarca kulüp) ücretsiz ya da aylık düşük bir sabit ücretle çalışır; yük arttıkça kullanım kadar ödenir. En çok yer tutan şey fotoğraflar ve oyuncu resimleridir.
- İş: hesap ve kulüp yönetimi, eşitleme, yetki kuralları, veri taşıma. Yaklaşık 4-6 haftalık geliştirme, ardından sürekli bakım.
- Sorumluluk: oyuncu adları ve fotoğrafları (çoğu 18 yaş altı) sunucuda duracağı için KVKK kapsamında veri sorumlusu olursun: aydınlatma metni, veli onayı, silme talepleri, sunucunun yeri.

### Öneri

Önce Yol 1. Sunucu maliyeti ve kişisel veri yükü olmadan "Bulut" adının karşılığını verir. Ortak kütüphane ve oyuncuya bağlantı isteyen kulüp sayısı artınca Yol 2'ye geçilir; kayıt biçimi ikisine de uygundur.

## Lisanslama

### Öneri: kulüp başına imzalı lisans anahtarı (sunucusuz)

- Her kulübe bir anahtar verilir. Anahtarın içinde kulübün adı ve bitiş tarihi vardır ve senin özel anahtarınla imzalanmıştır (Ed25519).
- Uygulama imzayı içine gömülü açık anahtarla doğrular; internet ve sunucu gerekmez.
- Anahtar kulüp adına bağlıdır: uygulama çıktıların hepsine o adı basar. Anahtarı başka kulübe veren, kendi kulübünün adıyla çıktı aldırmış olur; bu kopyalamayı kendiliğinden caydırır.
- Deneme: anahtarsız 14 gün tam kullanım, sonra yeni tahta açılamaz ama eskiler görüntülenir ve yedek alınır.
- İş: anahtar üretme aracı (bilgisayarında çalışır), uygulamada anahtar girme ekranı ve doğrulama. Yaklaşık 3-4 günlük geliştirme.
- Kısıt: sunucu olmadığı için verilmiş bir anahtar süresi dolmadan iptal edilemez. Yıllık anahtar vermek bunu sınırlar.

### Seçenek: Play Store üzerinden satış

Ücretli uygulama ya da uygulama içi abonelik. Ödemeyi ve lisansı Google yönetir, komisyon alır. Kulüp başına değil Google hesabı başına satılır; kuruma fatura kesmek zordur.

### Öneri

Kulüplere doğrudan satış için imzalı anahtar. Bireysel hocalara da satılacaksa buna ek olarak Play Store sürümü.
