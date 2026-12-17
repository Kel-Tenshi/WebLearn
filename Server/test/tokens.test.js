const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer, loginAs, createClient } = require('./helpers');

let server;
let baseUrl;
let root;

before(async () => {
  server = await startTestServer();
  baseUrl = server.baseUrl;
  root = await loginAs(baseUrl, 'root');
});

after(async () => {
  await server.close();
});

// Смена роли действует сразу: access-token теряет/получает права без перелогина.
test('смена роли действует сразу, без ожидания истечения access-token', async () => {
  const registration = createClient(baseUrl);
  const registered = await registration.post('/user/register', {
    login: 'token_admin',
    password: 'secret123',
    fullName: 'Временный Админ',
  });
  assert.equal(registered.status, 201);

  const targetId = registered.data.id;

  const promoted = await root.client.patch(`/user/${targetId}/role`, { role: 'admin' });
  assert.equal(promoted.status, 200);

  // Входим уже с ролью admin — в access-token записана роль admin
  const target = createClient(baseUrl);
  const login = await target.login('token_admin', 'secret123');
  assert.equal(login.status, 200);
  assert.equal(login.data.user.role, 'admin');

  assert.equal((await target.get('/user')).status, 200);

  const demoted = await root.client.patch(`/user/${targetId}/role`, { role: 'manager' });
  assert.equal(demoted.status, 200);

  // Токен тот же, но роль уже manager — доступа к пользователям быть не должно
  assert.equal((await target.get('/user')).status, 403);

  const me = await target.get('/user/me');
  assert.equal(me.status, 200);
  assert.equal(me.data.role, 'manager');
});

// Удаление пользователя сразу отзывает его access-token (401).
test('удаление пользователя сразу отзывает его access-token', async () => {
  const registration = createClient(baseUrl);
  const registered = await registration.post('/user/register', {
    login: 'token_deleted',
    password: 'secret123',
  });
  assert.equal(registered.status, 201);

  const target = createClient(baseUrl);
  await target.login('token_deleted', 'secret123');
  assert.equal((await target.get('/user/me')).status, 200);

  const removed = await root.client.delete(`/user/${registered.data.id}`);
  assert.equal(removed.status, 200);

  assert.equal((await target.get('/user/me')).status, 401);
});

// Два устройства/вкладки в одном аккаунте: сессии независимы.
test('вход с двух устройств: обе сессии живут, logout одной не трогает другую', async () => {
  const registration = createClient(baseUrl);
  const registered = await registration.post('/user/register', {
    login: 'token_multi',
    password: 'secret123',
  });
  assert.equal(registered.status, 201);

  const deviceA = createClient(baseUrl);
  const deviceB = createClient(baseUrl);
  assert.equal((await deviceA.login('token_multi', 'secret123')).status, 200);
  assert.equal((await deviceB.login('token_multi', 'secret123')).status, 200);

  // Обе сессии работают, в том числе после обновления по refresh
  assert.equal((await deviceA.get('/user/me')).status, 200);
  assert.equal((await deviceB.get('/user/me')).status, 200);
  assert.equal((await deviceA.post('/auth/refresh')).status, 200);
  assert.equal((await deviceB.post('/auth/refresh')).status, 200);

  // Выход на одном устройстве не завершает сессию на другом
  assert.equal((await deviceA.delete('/auth/logout')).status, 200);
  assert.equal((await deviceA.post('/auth/refresh')).status, 401);
  assert.equal((await deviceB.get('/user/me')).status, 200);
  assert.equal((await deviceB.post('/auth/refresh')).status, 200);
});

// Параллельные и повторные refresh одним токеном не сжигают сессию.
test('повторный refresh одним refresh-токеном не отзывает сессию', async () => {
  const client = createClient(baseUrl);
  assert.equal((await client.login('manager', 'manager123')).status, 200);

  const [first, second] = await Promise.all([
    client.post('/auth/refresh'),
    client.post('/auth/refresh'),
  ]);
  assert.equal(first.status, 200);
  assert.equal(second.status, 200);

  const third = await client.post('/auth/refresh');
  assert.equal(third.status, 200);
  assert.equal((await client.get('/user/me')).status, 200);
});

// Смена пароля оставляет текущую сессию и отзывает refresh остальных устройств.
test('смена пароля: текущая сессия остаётся, остальные устройства отзываются', async () => {
  const registration = createClient(baseUrl);
  const registered = await registration.post('/user/register', {
    login: 'token_password',
    password: 'secret123',
  });
  assert.equal(registered.status, 201);

  const current = createClient(baseUrl);
  const other = createClient(baseUrl);
  assert.equal((await current.login('token_password', 'secret123')).status, 200);
  assert.equal((await other.login('token_password', 'secret123')).status, 200);

  const changed = await current.patch('/user/me/password', {
    currentPassword: 'secret123',
    newPassword: 'secret456',
  });
  assert.equal(changed.status, 200);

  // Текущая сессия продолжает работать
  assert.equal((await current.post('/auth/refresh')).status, 200);
  assert.equal((await current.get('/user/me')).status, 200);

  // Refresh второго устройства отозван
  assert.equal((await other.post('/auth/refresh')).status, 401);
});
