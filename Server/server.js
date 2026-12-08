// .env должен загрузиться до require('./app'): конфиг читает секреты JWT
// на этапе загрузки модулей. Существующие переменные окружения имеют приоритет.
require('dotenv').config({
  path: require('path').join(__dirname, '.env'),
  quiet: true
});

const app = require('./app');
const { initDb } = require('./db/db');

const port = process.env.PORT || 5000;

(async () => {
  try {
    await initDb();
    app.listen(port, () => {
      console.log(`Сервер запущен на http://localhost:${port}`);
    });
  } catch (error) {
    console.error('Ошибка при запуске сервера:', error);
    process.exitCode = 1;
  }
})();
