/* Uygulamanın altındaki "… tarafından üretilmiştir" bandı. Tek ayar burasıdır.
 * Banda basınca Android'de playUrl, iPhone'da appStoreUrl açılır; ikisi de boşsa webUrl. Hepsi boşsa bant yalnız yazı olarak görünür.
 * name boş bırakılırsa bant hiç görünmez. Logo: img/maker.png */
window.BTT_MAKER = {
  name: 'WebFabrik',
  playUrl: '',
  appStoreUrl: '',
  webUrl: '',
  // Üyelik ve lisans merkezi. api boş bırakılırsa uygulama üyeliksiz (yalnız cihazda) çalışır.
  api: 'https://webfabrik.com.tr/api',
  slug: 'bulut-taktik-tahtam',      // merkezdeki uygulamanın kısa adı
  support: 'bilgi@webfabrik.com.tr'  // lisans ve destek için yazılacak adres
};
