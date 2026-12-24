// Paket adı ve uygulama adı tek yerden gelir: app.config.json
const app = require('./app.config.json');
module.exports = {
  appId: app.appId,
  appName: app.appName,
  webDir: 'www',
  android: { backgroundColor: '#10231B' },
};
