const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer, createClient } = require('./helpers');
const { getDb } = require('../db/db');

let server;
let baseUrl;

before(async () => {
  server = await startTestServer();
  baseUrl = server.baseUrl;
});

after(async () => {
  await server.close();
});

// При ROOT_PASSWORD root входит без флага mustChangePassword и имеет доступ к API.
test('root из ROOT_PASSWORD входит без принудительной смены', async () => {
  const client = createClient(baseUrl);
  const login = await client.login('root', 'root123');

  assert.equal(login.status, 200);
  assert.equal(login.data.user.mustChangePassword, false);

  const me = await client.get('/user/me');
  assert.equal(me.status, 200);
  assert.equal(me.data.mustChangePassword, false);

  const equipment = await client.get('/api/equipment');
  assert.equal(equipment.status, 200);
});

// Сгенерированный временный пароль ставит флаг, блокирует API (403) и снимается после смены пароля.
test('временный пароль: флаг блокирует API, смена пароля снимает флаг', async () => {
  const db = getDb();
  await db.run('UPDATE users SET mustChangePassword = 1 WHERE login = ?', 'root');

  // Вход и refresh разрешены, флаг приходит клиенту
  const client = createClient(baseUrl);
  const login = await client.login('root', 'root123');
  assert.equal(login.status, 200);
  assert.equal(login.data.user.mustChangePassword, true);

  const refreshed = await client.post('/auth/refresh');
  assert.equal(refreshed.status, 200);
  assert.equal(refreshed.data.user.mustChangePassword, true);

  // Профиль доступен, остальные маршруты — 403 с кодом
  const me = await client.get('/user/me');
  assert.equal(me.status, 200);
  assert.equal(me.data.mustChangePassword, true);

  const blocked = await client.get('/api/equipment');
  assert.equal(blocked.status, 403);
  assert.equal(blocked.data.code, 'PASSWORD_CHANGE_REQUIRED');

  const resetBlocked = await client.post('/user/reset-db');
  assert.equal(resetBlocked.status, 403);
  assert.equal(resetBlocked.data.code, 'PASSWORD_CHANGE_REQUIRED');

  // Смена пароля собственного профиля разрешена и снимает флаг
  const changed = await client.patch('/user/me/password', {
    currentPassword: 'root123',
    newPassword: 'root-new-123',
  });
  assert.equal(changed.status, 200);

  const after = await client.get('/user/me');
  assert.equal(after.status, 200);
  assert.equal(after.data.mustChangePassword, false);

  const allowed = await client.get('/api/equipment');
  assert.equal(allowed.status, 200);
});

// reset-db с ROOT_PASSWORD пересоздаёт root без флага и отзывает старый пароль.
test('reset-db пересоздаёт root с паролем из ROOT_PASSWORD и без флага', async () => {
  const client = createClient(baseUrl);
  assert.equal((await client.login('root', 'root-new-123')).status, 200);

  const reset = await client.post('/user/reset-db');
  assert.equal(reset.status, 200);

  // После сброса сессия завершена, старый пароль не подходит
  const oldPassword = createClient(baseUrl);
  assert.equal((await oldPassword.login('root', 'root-new-123')).status, 401);

  const fresh = createClient(baseUrl);
  const freshLogin = await fresh.login('root', 'root123');
  assert.equal(freshLogin.status, 200);
  assert.equal(freshLogin.data.user.mustChangePassword, false);
});

// reset-db без ROOT_PASSWORD генерирует новый пароль, ставит флаг и хранит hash.
test('reset-db без ROOT_PASSWORD генерирует пароль и ставит флаг', async () => {
  const client = createClient(baseUrl);
  assert.equal((await client.login('root', 'root123')).status, 200);

  const savedPassword = process.env.ROOT_PASSWORD;
  delete process.env.ROOT_PASSWORD;

  try {
    const reset = await client.post('/user/reset-db');
    assert.equal(reset.status, 200);

    const row = await getDb().get(
      'SELECT password, mustChangePassword FROM users WHERE login = ?',
      'root'
    );
    assert.ok(row);
    assert.equal(row.mustChangePassword, 1);
    assert.match(row.password, /^sha256\$/);

    // Прежний пароль больше не действует — вход только с новым из консоли
    const oldPassword = createClient(baseUrl);
    assert.equal((await oldPassword.login('root', 'root123')).status, 401);
  } finally {
    process.env.ROOT_PASSWORD = savedPassword;
  }
});
