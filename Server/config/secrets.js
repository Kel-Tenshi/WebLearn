// Секреты для подписи JWT берутся только из переменных окружения.
// - production: обе переменные обязательны, иначе — ошибка старта.
// - development/test: при отсутствии переменной генерируется случайный секрет
//   на процесс (сессии сбрасываются после перезапуска), в консоль — предупреждение.
const crypto = require('crypto');

const isProduction = process.env.NODE_ENV === 'production';
const isTest = process.env.NODE_ENV === 'test';

function readSecret(name) {
  const value = process.env[name];

  if (typeof value === 'string' && value.trim() !== '') {
    return value.trim();
  }

  if (isProduction) {
    throw new Error(
      `Не задана переменная окружения ${name}. В production секреты JWT обязательны: ` +
        'создайте .env на основе .env.example или передайте переменные окружения.'
    );
  }

  if (!isTest) {
    console.warn(
      `[secrets] ${name} не задана: сгенерирован случайный секрет на этот запуск. ` +
        'Сессии сбросятся после перезапуска; задайте секреты в .env (см. .env.example).'
    );
  }

  return crypto.randomBytes(32).toString('hex');
}

module.exports = {
  JWT_ACCESS_SECRET: readSecret('JWT_ACCESS_SECRET'),
  JWT_REFRESH_SECRET: readSecret('JWT_REFRESH_SECRET')
};
