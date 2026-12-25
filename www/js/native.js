/* Telefon tarafı: geri tuşu. Tarayıcıda açılırsa hiçbir şey yapmaz. */
(function () {
  'use strict';
  var c = window.Capacitor, app = c && c.Plugins && c.Plugins.App;
  if (!app || !c.isNativePlatform || !c.isNativePlatform()) return;
  app.addListener('backButton', function () {
    var u = window.bttUye;
    if (u && u.blocking()) { if (!u.back()) app.exitApp(); return; }      // üyelik ekranı açıkken arkadaki tahtaya dokunulmaz
    if (!(window.bttBack && window.bttBack())) app.exitApp();
  });
})();
