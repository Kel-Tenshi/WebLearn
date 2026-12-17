const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { startTestServer, createClient, loginAs } = require('./helpers');

let server;
let baseUrl;

before(async () => {
  server = await startTestServer();
  baseUrl = server.baseUrl;
});

after(async () => {
  await server.close();
});

// Неизвестный маршрут даёт 404, битый JSON в теле — 400.
test('app: неизвестный маршрут возвращает 404, битый JSON — 400', async () => {
  const res404 = await fetch(`${baseUrl}/api/non-existent-route`);
  assert.equal(res404.status, 404);
  const data404 = await res404.json();
  assert.match(data404.message, /не найден/);

  const res400 = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{bad-json',
  });
  assert.equal(res400.status, 400);
  const data400 = await res400.json();
  assert.match(data400.message, /Некорректный JSON/);
});

// Middleware сам обновляет access по refresh-cookie и отклоняет битый/отозванный refresh.
test('authMiddleware: перевыпускает accessToken по refreshToken и отклоняет битый/отозванный refresh', async () => {
  const { client } = await loginAs(baseUrl, 'employee');
  const refreshCookie = client.cookies
    .split('; ')
    .find((pair) => pair.startsWith('refreshToken='));
  assert.ok(refreshCookie);

  // Запрос только с refreshToken (без accessToken) должен перевыпустить accessToken
  const refreshedRes = await fetch(`${baseUrl}/user/me`, {
    headers: { cookie: refreshCookie },
  });
  assert.equal(refreshedRes.status, 200);
  const setCookie = refreshedRes.headers.getSetCookie ? refreshedRes.headers.getSetCookie() : [];
  assert.ok(setCookie.some((c) => c.startsWith('accessToken=')));

  // Битый refreshToken возвращает 401
  const badRes = await fetch(`${baseUrl}/user/me`, {
    headers: { cookie: 'refreshToken=invalid.token.value' },
  });
  assert.equal(badRes.status, 401);

  // Отозванный (через logout) refreshToken возвращает 401
  await client.request('DELETE', '/auth/logout');
  const revokedRes = await fetch(`${baseUrl}/user/me`, {
    headers: { cookie: refreshCookie },
  });
  assert.equal(revokedRes.status, 401);
});

// При mustChangePassword API отвечает 403 с кодом, но /user/me доступен.
test('authMiddleware: mustChangePassword блокирует /api/* с 403, но пускает на /user/me', async () => {
  const { getDb } = require('../db/connection');
  const db = getDb();
  const { client, user } = await loginAs(baseUrl, 'employee');

  await db.run('UPDATE users SET mustChangePassword = 1 WHERE id = ?', user.id);
  try {
    const blocked = await client.get('/api/equipment');
    assert.equal(blocked.status, 403);
    assert.equal(blocked.data.code, 'PASSWORD_CHANGE_REQUIRED');

    const me = await client.get('/user/me');
    assert.equal(me.status, 200);

    // И через ветку refreshToken (без accessToken)
    const refreshCookie = client.cookies
      .split('; ')
      .find((pair) => pair.startsWith('refreshToken='));
    const blockedRefresh = await fetch(`${baseUrl}/api/equipment`, {
      headers: { cookie: refreshCookie },
    });
    assert.equal(blockedRefresh.status, 403);
  } finally {
    await db.run('UPDATE users SET mustChangePassword = 0 WHERE id = ?', user.id);
  }
});

// В production без JWT-секретов модуль секретов падает, с секретами читает env.
test('secrets: в production без секретов JWT выбрасывает ошибку, с секретами запускается', () => {
  const secretsPath = path.join(__dirname, '..', 'config', 'secrets.js');
  assert.throws(() => {
    execFileSync(process.execPath, ['-e', `require(${JSON.stringify(secretsPath)})`], {
      env: { ...process.env, NODE_ENV: 'production', JWT_ACCESS_SECRET: '', JWT_REFRESH_SECRET: '' },
      stdio: 'pipe',
    });
  });

  const out = execFileSync(
    process.execPath,
    ['-e', `const s = require(${JSON.stringify(secretsPath)}); console.log(s.JWT_ACCESS_SECRET, s.JWT_REFRESH_SECRET)`],
    {
      env: { ...process.env, NODE_ENV: 'production', JWT_ACCESS_SECRET: 'sec1', JWT_REFRESH_SECRET: 'sec2' },
      encoding: 'utf8',
    }
  );
  assert.equal(out.trim(), 'sec1 sec2');
});

// Несуществующие и неверные id дают 400/404 для оборудования, заявок, операций, справочников и пользователей.
test('routes: граничные ошибки 400/404 для оборудования, заявок, операций, справочников и пользователей', async () => {
  const { client: manager } = await loginAs(baseUrl, 'manager');
  const { client: admin } = await loginAs(baseUrl, 'admin');

  assert.equal((await manager.get('/api/equipment/999999')).status, 404);
  assert.equal((await manager.get('/api/equipment/abc')).status, 404);
  assert.equal((await manager.delete('/api/equipment/999999')).status, 404);

  assert.equal((await manager.patch('/api/requests/999999', { status: 'В работе' })).status, 404);
  assert.equal((await manager.patch('/api/requests/abc', { status: 'В работе' })).status, 404);

  assert.equal((await manager.patch('/api/operations/maintenance/999999/status', { status: 'В процессе' })).status, 404);
  assert.equal((await manager.patch('/api/operations/transfers/999999/status', { status: 'Принято' })).status, 404);
  assert.equal((await manager.patch('/api/operations/orders/999999/status', { status: 'Согласован' })).status, 404);

  assert.equal((await manager.delete('/api/directory/departments/999999')).status, 404);
  assert.equal((await manager.delete('/api/directory/locations/999999')).status, 404);
  assert.equal((await manager.delete('/api/directory/categories/999999')).status, 404);
  assert.equal((await manager.delete('/api/directory/suppliers/999999')).status, 404);
  assert.equal((await manager.patch('/api/directory/audits/999999', { status: 'В процессе' })).status, 404);

  assert.equal((await admin.delete('/user/999999')).status, 404);
  assert.equal((await admin.patch('/user/999999/role', { role: 'manager' })).status, 404);
});
