/* Uygulamanın altındaki "… tarafından üretilmiştir" bandı. Tek ayar burasıdır.
 * Banda basınca Android'de playUrl, iPhone'da appStoreUrl açılır; ikisi de boşsa webUrl. Hepsi boşsa bant yalnız yazı olarak görünür.
 * name boş bırakılırsa bant hiç görünmez. Logo: img/maker.png */
window.BTT_MAKER = {
  name: 'WebFabrik',
  playUrl: '',
  appStoreUrl: '',
  webUrl: '',
  privacyUrl: 'https://webfabrik.com.tr/sayfa/taktik-tahtam-gizlilik/',      // Google Play, gizlilik politikasının uygulamanın içinden de açılmasını ister
  // Üyelik ve lisans merkezi. api boş bırakılırsa uygulama üyeliksiz (yalnız cihazda) çalışır.
  api: 'https://webfabrik.com.tr/api',
  // Uygulamada fiyat ve "Lisans al" görünsün mü. Google Play, uygulama içinde kendi ödeme sistemi dışında satışa yönlendirmeye izin vermez; Play ödemesi eklenene kadar kapalı kalır.
  sell: false,
  slug: 'bulut-taktik-tahtam',      // merkezdeki uygulamanın kısa adı
  support: 'bilgi@webfabrik.com.tr'  // lisans ve destek için yazılacak adres
};
