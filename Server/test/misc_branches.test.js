const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { startTestServer } = require('./helpers');

let server;
let baseUrl;

before(async () => {
  server = await startTestServer();
  baseUrl = server.baseUrl;
});

after(async () => {
  await server.close();
});

test('utils: validation, passwords, jwt, dbErrors и stateMachine', () => {
  const validation = require('../utils/validation');
  const passwords = require('../utils/passwords');
  const jwt = require('../utils/jwt');
  const dbErrors = require('../utils/dbErrors');
  const stateMachine = require('../stateMachine');

  // validation: границы isFreeText и телефон из 10 цифр
  assert.equal(validation.isFreeText('abc', { min: 4 }), false);
  assert.equal(validation.isFreeText('abcd', { max: 3 }), false);
  assert.equal(validation.isFreeText('abc', { min: 1, max: 5 }), true);
  assert.equal(validation.isPhone('123'), false);
  assert.equal(validation.normalizePhone('9161234567'), '+7 (916) 123-45-67');

  // passwords: пустой/битый хэш, разная длина, старый формат без соли
  assert.equal(passwords.verifyPassword('x', ''), false);
  assert.equal(passwords.verifyPassword('x', 'sha256$salt'), false);
  assert.equal(passwords.verifyPassword('x', 'sha256$salt$short'), false);

  const legacyHash = crypto.createHash('sha256').update('legacy-pass').digest('hex');
  assert.equal(passwords.verifyPassword('legacy-pass', legacyHash), true);
  assert.equal(passwords.verifyPassword('wrong-pass', legacyHash), false);
  assert.equal(passwords.isLegacyPasswordHash(legacyHash), true);
  assert.equal(passwords.isLegacyPasswordHash(passwords.hashPassword('x')), false);

  // jwt: битый токен даёт catch
  assert.equal(jwt.verifyAccessToken('not-a-token').valid, false);
  assert.equal(jwt.verifyRefreshToken('not-a-token').valid, false);

  // dbErrors
  assert.equal(
    dbErrors.uniqueMessage(new Error('UNIQUE constraint failed: suppliers.inn'), 'Поставщик'),
    'Поставщик с таким ИНН уже существует'
  );
  assert.equal(
    dbErrors.uniqueMessage(null, 'Объект'),
    'Объект с такими данными уже существует'
  );

  // stateMachine: неизвестный вид/статус
  assert.deepEqual(stateMachine.getNextStatuses('unknown', 'x'), []);
  assert.deepEqual(stateMachine.getNextStatuses('equipment', 'unknown'), []);
  assert.equal(stateMachine.canTransition('equipment', 'Работает', 'Работает'), true);
});

test('migrations: ветки инициализации tokens и существующих колонок', async () => {
  const { runMigrations } = require('../db/migrations');

  const columns = [
    'fullName', 'departmentId', 'mustChangePassword', 'createdAt',
    'serialNumber', 'categoryId', 'locationId', 'purchaseCost',
    'commissioningDate', 'equipmentId',
  ];

  const makeDb = (tokenColumns) => ({
    all: async (sql) => {
      if (sql.includes('table_info(tokens)')) return tokenColumns;
      return columns.map((name) => ({ name }));
    },
    exec: async () => {},
    run: async () => {},
  });

  // Таблицы tokens нет, затем новая схема уже есть, затем старая схема
  await runMigrations(makeDb([]));
  await runMigrations(makeDb([{ name: 'tokenHash' }]));
  await runMigrations(makeDb([{ name: 'token' }]));
});

test('seed: повторный запуск не дублирует данные', async () => {
  const { seedDemoData } = require('../db/seed');
  const { getDb } = require('../db/db');

  await seedDemoData(getDb());
  const users = await getDb().get("SELECT COUNT(*) AS count FROM users WHERE login = 'admin'");
  assert.equal(users.count, 1);
});

test('app: слишком большое тело запроса возвращает 413', async () => {
  const body = JSON.stringify({ login: 'a'.repeat(1100000), password: 'x' });
  const response = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
  });
  assert.equal(response.status, 413);
  const data = await response.json();
  assert.equal(data.message, 'Слишком большой размер запроса');
});
