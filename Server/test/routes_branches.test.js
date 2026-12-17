const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { startTestServer, loginAs, createClient } = require('./helpers');

let server;
let baseUrl;
let manager;
let admin;
let root;
let employee;

before(async () => {
  server = await startTestServer();
  baseUrl = server.baseUrl;
  manager = await loginAs(baseUrl, 'manager');
  admin = await loginAs(baseUrl, 'admin');
  root = await loginAs(baseUrl, 'root');
  employee = await loginAs(baseUrl, 'employee');
});

after(async () => {
  await server.close();
});

// Временная подмена методов БД для проверки catch-веток роутов.
async function withDb(action, fn) {
  const { getDb } = require('../db/db');
  const db = getDb();
  const original = { get: db.get, all: db.all, run: db.run, exec: db.exec };
  const originalError = console.error;
  console.error = () => {};

  const counts = new Map();
  const wrap = (method) => async (sql, ...args) => {
    const text = String(sql);
    const key = `${method}:${text}`;
    counts.set(key, (counts.get(key) || 0) + 1);
    const result = action({ method, sql: text, count: counts.get(key) });
    if (result && result.throw) throw new Error('boom');
    if (result && Object.prototype.hasOwnProperty.call(result, 'value')) {
      return result.value;
    }
    return original[method].call(db, sql, ...args);
  };

  for (const method of ['get', 'all', 'run', 'exec']) {
    db[method] = wrap(method);
  }

  try {
    return await fn();
  } finally {
    for (const method of ['get', 'all', 'run', 'exec']) {
      db[method] = original[method];
    }
    console.error = originalError;
  }
}

const failOn = (re) => ({ sql }) => (re.test(sql) ? { throw: true } : null);

const failNth = (re, n) => {
  let seen = 0;
  return ({ sql }) => {
    if (!re.test(sql)) return null;
    seen += 1;
    return seen === n ? { throw: true } : null;
  };
};

const returnOn = (re, value) => ({ sql }) => (re.test(sql) ? { value } : null);

test('routes: валидация справочников покрывает ветки ошибок', async () => {
  const c = manager.client;

  // Локации
  assert.equal((await c.post('/api/directory/locations')).status, 400);
  assert.equal((await c.post('/api/directory/locations', { name: '', building: 'Корпус' })).status, 400);
  assert.equal((await c.post('/api/directory/locations', { name: 'A', building: 'Корпус' })).status, 400);
  assert.equal((await c.post('/api/directory/locations', { name: 'Зал', building: '😀' })).status, 400);
  assert.equal((await c.post('/api/directory/locations', { name: 'Зал', building: 'Корпус', room: '😀' })).status, 400);
  assert.equal(
    (await c.post('/api/directory/locations', { name: 'Зал', building: 'Корпус', departmentId: 999999 })).status,
    400
  );
  const loc = await c.post('/api/directory/locations', { name: 'Зал QA', building: 'Корпус QA' });
  assert.equal(loc.status, 201);
  assert.equal(
    (await c.put('/api/directory/locations/abc', { name: 'Зал QA', building: 'Корпус QA' })).status,
    400
  );
  assert.equal(
    (await c.put('/api/directory/locations/1', { name: 'Зал QA', building: 'Корпус QA', departmentId: 999999 })).status,
    400
  );
  assert.equal((await c.put(`/api/directory/locations/${loc.data.id}`, {})).status, 400);
  assert.equal(
    (await c.put('/api/directory/locations/999999', { name: 'Зал QA', building: 'Корпус QA' })).status,
    404
  );
  assert.equal((await c.delete('/api/directory/locations/abc')).status, 400);

  // Категории
  assert.equal((await c.post('/api/directory/categories')).status, 400);
  assert.equal((await c.post('/api/directory/categories', { name: 'A', code: 'AB' })).status, 400);
  assert.equal((await c.post('/api/directory/categories', { name: 'Кат QA', code: '' })).status, 400);
  assert.equal((await c.post('/api/directory/categories', { name: 'Кат QA', code: 'A' })).status, 400);
  assert.equal(
    (await c.post('/api/directory/categories', { name: 'Кат QA', code: 'CQA1', description: '😀' })).status,
    400
  );
  const cat = await c.post('/api/directory/categories', { name: 'Кат QA', code: 'CQA1' });
  assert.equal(cat.status, 201);
  assert.equal((await c.put('/api/directory/categories/abc', { name: 'Кат QA', code: 'CQA1' })).status, 400);
  assert.equal((await c.put('/api/directory/categories/1', {})).status, 400);
  assert.equal((await c.put('/api/directory/categories/999999', { name: 'Кат QA', code: 'CQA1' })).status, 404);
  assert.equal((await c.delete('/api/directory/categories/abc')).status, 400);

  // Подразделения
  assert.equal((await c.post('/api/directory/departments')).status, 400);
  assert.equal((await c.post('/api/directory/departments', { name: 'A', code: 'DP' })).status, 400);
  assert.equal((await c.post('/api/directory/departments', { name: 'Отдел QA', code: '' })).status, 400);
  assert.equal((await c.put('/api/directory/departments/abc', { name: 'Отдел QA', code: 'DPQA' })).status, 400);
  assert.equal((await c.put('/api/directory/departments/999999', { name: 'Отдел QA', code: 'DPQA' })).status, 404);
  assert.equal((await c.delete('/api/directory/departments/abc')).status, 400);

  // Поставщики
  assert.equal((await c.post('/api/directory/suppliers')).status, 400);
  assert.equal((await c.post('/api/directory/suppliers', { name: '' })).status, 400);
  assert.equal((await c.post('/api/directory/suppliers', { name: 'A' })).status, 400);
  assert.equal((await c.put('/api/directory/suppliers/abc', { name: 'ООО QA' })).status, 400);
  assert.equal((await c.put('/api/directory/suppliers/1', {})).status, 400);
  assert.equal((await c.put('/api/directory/suppliers/999999', { name: 'ООО QA' })).status, 404);
  assert.equal((await c.delete('/api/directory/suppliers/abc')).status, 400);

  // Инвентаризации
  assert.equal((await c.post('/api/directory/audits')).status, 400);
  const audit = await c.post('/api/directory/audits', { locationId: 1 });
  assert.equal(audit.status, 201);
  assert.equal((await c.post('/api/directory/audits', { locationId: 1, auditor: 'a' })).status, 400);
  assert.equal((await c.post('/api/directory/audits', { locationId: 1, notes: '😀' })).status, 400);
  assert.equal((await c.patch(`/api/directory/audits/${audit.data.id}`)).status, 400);
  assert.equal(
    (await c.patch(`/api/directory/audits/${audit.data.id}`, { status: 'Завершена', notes: '😀' })).status,
    400
  );
  assert.equal(
    (await c.patch(`/api/directory/audits/${audit.data.id}`, { status: 'Завершена' })).status,
    200
  );
});

test('routes: валидация оборудования, операций и заявок', async () => {
  const c = manager.client;

  // Оборудование
  assert.equal((await c.post('/api/equipment')).status, 400);
  assert.equal((await c.put('/api/equipment/1', {})).status, 400);
  assert.equal(
    (await c.put('/api/equipment/1', {
      invNumber: 'QA-123456',
      name: 'Станок QA',
      categoryId: 999999,
    })).status,
    400
  );
  assert.equal(
    (await c.put('/api/equipment/999999', { invNumber: 'QA-123456', name: 'Станок QA' })).status,
    404
  );

  const list = await c.get('/api/equipment');
  assert.equal(list.status, 200);
  const first = list.data[0];
  const second = list.data[1];

  assert.equal(
    (await c.put(`/api/equipment/${first.id}`, {
      invNumber: second.invNumber,
      name: first.name,
      status: first.status,
    })).status,
    409
  );

  assert.equal(
    (await c.put(`/api/equipment/${first.id}`, {
      invNumber: first.invNumber,
      name: first.name,
      status: first.status,
      commissioningDate: null,
    })).status,
    200
  );

  assert.equal((await c.delete('/api/equipment/999999')).status, 404);

  // ТО
  assert.equal((await c.post('/api/operations/maintenance')).status, 400);
  const maintenance = await c.post('/api/operations/maintenance', {
    equipmentId: 1,
    maintenanceType: 'Плановое ТО',
  });
  assert.equal(maintenance.status, 201);
  assert.equal(
    (await c.post('/api/operations/maintenance', {
      equipmentId: 1,
      maintenanceType: 'Плановое ТО',
      performer: 'a',
    })).status,
    400
  );
  assert.equal((await c.patch('/api/operations/maintenance/1/status')).status, 400);
  assert.equal(
    (await c.patch('/api/operations/maintenance/1/status', { status: 'bad' })).status,
    400
  );
  assert.equal(
    (await c.patch('/api/operations/maintenance/999999/status', { status: 'Завершено' })).status,
    404
  );

  // Заказы
  assert.equal((await c.post('/api/operations/orders')).status, 400);
  assert.equal((await c.post('/api/operations/orders', { orderNumber: 'ORD-QA-9' })).status, 400);
  assert.equal(
    (await c.post('/api/operations/orders', { orderNumber: 'ORD-QA-9', title: 'x' })).status,
    400
  );
  assert.equal(
    (await c.post('/api/operations/orders', {
      orderNumber: 'ORD-QA-9',
      title: 'Тестовый заказ',
      totalAmount: 'abc',
    })).status,
    400
  );
  assert.equal((await c.patch('/api/operations/orders/1/status')).status, 400);
  assert.equal((await c.patch('/api/operations/orders/1/status', { status: 'bad' })).status, 400);
  assert.equal(
    (await c.patch('/api/operations/orders/999999/status', { status: 'Согласован' })).status,
    404
  );

  // Перемещения
  assert.equal((await c.post('/api/operations/transfers')).status, 400);
  const created = await c.post('/api/equipment', {
    invNumber: 'QA-900001',
    name: 'Списанный станок QA',
    status: 'Работает',
  });
  assert.equal(created.status, 201);
  const writtenOff = await c.put(`/api/equipment/${created.data.id}`, {
    invNumber: 'QA-900001',
    name: 'Списанный станок QA',
    status: 'Списано',
  });
  assert.equal(writtenOff.status, 200);
  assert.equal(
    (await c.post('/api/operations/transfers', {
      equipmentId: created.data.id,
      toLocationId: 1,
    })).status,
    409
  );
  assert.equal((await c.patch('/api/operations/transfers/1/status')).status, 400);
  assert.equal(
    (await c.patch('/api/operations/transfers/1/status', { status: 'bad' })).status,
    400
  );
  assert.equal(
    (await c.patch('/api/operations/transfers/999999/status', { status: 'Принято' })).status,
    404
  );

  // Заявки
  assert.equal((await c.post('/api/requests')).status, 400);
  assert.equal((await c.patch('/api/requests/1')).status, 400);
  assert.equal((await c.patch('/api/requests/1', { status: 'bad' })).status, 400);
});

test('routes: профиль, пользователи и вход покрывают ветки валидации', async () => {
  const c = manager.client;

  // Регистрация: пустое тело и недопустимое ФИО
  assert.equal((await c.post('/user/register')).status, 400);
  assert.equal(
    (await c.post('/user/register', {
      login: 'prof_qa_bad',
      password: 'secret123',
      fullName: '😀',
    })).status,
    400
  );

  const registration = createClient(baseUrl);
  const reg = await registration.post('/user/register', {
    login: 'prof_qa',
    password: 'secret123',
  });
  assert.equal(reg.status, 201);

  const userClient = createClient(baseUrl);
  assert.equal((await userClient.login('prof_qa', 'secret123')).status, 200);

  // Профиль без тела запроса и смена пароля без полей
  assert.equal((await userClient.patch('/user/me')).status, 200);
  assert.equal((await userClient.patch('/user/me/password')).status, 400);
  assert.equal(
    (await userClient.patch('/user/me/password', {
      currentPassword: 'secret123',
      newPassword: '',
    })).status,
    400
  );

  // Старый пароль без соли: вход должен перехешировать его
  const { getDb } = require('../db/db');
  const legacyHash = crypto.createHash('sha256').update('legacy123').digest('hex');
  await getDb().run('UPDATE users SET password = ? WHERE id = ?', legacyHash, reg.data.id);
  const legacyClient = createClient(baseUrl);
  assert.equal((await legacyClient.login('prof_qa', 'legacy123')).status, 200);

  // Проверки админских роутов
  assert.equal((await admin.client.patch('/user/abc/role', { role: 'employee' })).status, 400);
  assert.equal((await admin.client.patch(`/user/${reg.data.id}/role`)).status, 400);
  assert.equal((await admin.client.patch(`/user/${reg.data.id}/role`, { role: 'bad' })).status, 400);
  assert.equal((await admin.client.delete('/user/abc')).status, 400);

  const users = await admin.client.get('/user');
  const rootUser = users.data.find((u) => u.login === 'root');
  assert.ok(rootUser);
  assert.equal((await admin.client.delete(`/user/${rootUser.id}`)).status, 403);

  // updateUserRole вернул 0 изменённых строк
  const zeroChanged = await withDb(
    returnOn(/UPDATE users SET role = \?/, { changes: 0 }),
    () => admin.client.patch(`/user/${reg.data.id}/role`, { role: 'employee' })
  );
  assert.equal(zeroChanged.status, 404);

  // Аутентификация: пустое тело, битый refresh, пользователь не найден
  assert.equal((await c.post('/auth/login')).status, 400);

  const badRefresh = await fetch(`${baseUrl}/auth/refresh`, {
    method: 'POST',
    headers: { cookie: 'refreshToken=bad-token' },
  });
  assert.equal(badRefresh.status, 401);

  const refreshClient = createClient(baseUrl);
  assert.equal((await refreshClient.login('prof_qa', 'legacy123')).status, 200);
  const noUser = await withDb(
    returnOn(
      /SELECT id, login, role, fullName, departmentId, mustChangePassword FROM users WHERE id = \?/,
      undefined
    ),
    () => refreshClient.post('/auth/refresh')
  );
  assert.equal(noUser.status, 401);
});

test('routes: сбои БД покрывают catch-ветки всех роутов', async () => {
  const c = manager.client;

  // Справочники: GET/POST/PUT/DELETE
  const directoryCases = [
    ['/api/directory/locations', '/api/directory/locations', { name: 'Зал Fail', building: 'Корпус Fail' }, /FROM locations l/, /INSERT INTO locations/, /UPDATE locations/, /DELETE FROM locations/, '1'],
    ['/api/directory/categories', '/api/directory/categories', { name: 'Кат Fail', code: 'CF1' }, /FROM categories/, /INSERT INTO categories/, /UPDATE categories/, /DELETE FROM categories/, '1'],
    ['/api/directory/departments', '/api/directory/departments', { name: 'Отдел Fail', code: 'DF1' }, /FROM departments/, /INSERT INTO departments/, /UPDATE departments/, /DELETE FROM departments/, '1'],
    ['/api/directory/suppliers', '/api/directory/suppliers', { name: 'ООО Fail' }, /FROM suppliers/, /INSERT INTO suppliers/, /UPDATE suppliers/, /DELETE FROM suppliers/, '1'],
    ['/api/directory/audits', '/api/directory/audits', { locationId: 1 }, /FROM inventory_audits a/, /INSERT INTO inventory_audits/, /inventory_audits/, /inventory_audits/, '1'],
  ];

  for (const [listPath, base, body, reGet, rePost, rePut, reDelete, id] of directoryCases) {
    assert.equal(
      (await withDb(failOn(reGet), () => c.get(listPath))).status,
      500,
      `GET ${listPath}`
    );
    assert.equal(
      (await withDb(failOn(rePost), () => c.post(base, body))).status,
      500,
      `POST ${base}`
    );
    if (base === '/api/directory/audits') {
      assert.equal(
        (await withDb(failOn(/inventory_audits/), () => c.patch(`/api/directory/audits/${id}`, { status: 'Завершена' }))).status,
        500,
        'PATCH audits'
      );
    } else {
      assert.equal(
        (await withDb(failOn(rePut), () => c.put(`${base}/${id}`, body))).status,
        500,
        `PUT ${base}`
      );
      assert.equal(
        (await withDb(failOn(reDelete), () => c.delete(`${base}/999999`))).status,
        500,
        `DELETE ${base}`
      );
    }
  }

  // Оборудование
  const eqList = await c.get('/api/equipment');
  const eq =
    eqList.data.find((item) => item.status !== 'Списано' && item.locationId) ||
    eqList.data[0];
  assert.equal((await withDb(failOn(/FROM equipment e/), () => c.get('/api/equipment'))).status, 500);
  assert.equal((await withDb(failOn(/FROM equipment e/), () => c.get('/api/equipment/1'))).status, 500);
  assert.equal(
    (await withDb(failOn(/INSERT INTO equipment/), () =>
      c.post('/api/equipment', { invNumber: 'QA-888888', name: 'Станок Fail' })
    )).status,
    500
  );
  assert.equal(
    (await withDb(failOn(/UPDATE equipment/), () =>
      c.put(`/api/equipment/${eq.id}`, {
        invNumber: eq.invNumber,
        name: eq.name,
        status: eq.status,
      })
    )).status,
    500
  );
  assert.equal(
    (await withDb(failOn(/DELETE FROM equipment/), () => c.delete('/api/equipment/999999'))).status,
    500
  );

  // Операции
  assert.equal(
    (await withDb(failOn(/FROM maintenance_logs m/), () =>
      c.get('/api/operations/maintenance')
    )).status,
    500
  );
  assert.equal(
    (await withDb(failOn(/INSERT INTO maintenance_logs/), () =>
      c.post('/api/operations/maintenance', { equipmentId: 1, maintenanceType: 'Плановое ТО' })
    )).status,
    500
  );
  assert.equal(
    (await withDb(failOn(/FROM maintenance_logs WHERE id/), () =>
      c.patch('/api/operations/maintenance/1/status', { status: 'Завершено' })
    )).status,
    500
  );

  assert.equal(
    (await withDb(failOn(/FROM orders o/), () => c.get('/api/operations/orders'))).status,
    500
  );
  assert.equal(
    (await withDb(failOn(/INSERT INTO orders/), () =>
      c.post('/api/operations/orders', {
        orderNumber: 'ORD-FAIL-1',
        title: 'Тестовый заказ',
        totalAmount: 10,
      })
    )).status,
    500
  );
  assert.equal(
    (await withDb(failOn(/FROM orders WHERE id/), () =>
      c.patch('/api/operations/orders/1/status', { status: 'Согласован' })
    )).status,
    500
  );

  assert.equal(
    (await withDb(failOn(/FROM transfers t/), () => c.get('/api/operations/transfers'))).status,
    500
  );
  const locations = await c.get('/api/directory/locations');
  const otherLocation = locations.data.find((l) => l.id !== eq.locationId) || locations.data[0];
  assert.equal(
    (await withDb(failOn(/INSERT INTO transfers/), () =>
      c.post('/api/operations/transfers', {
        equipmentId: eq.id,
        toLocationId: otherLocation.id,
      })
    )).status,
    500
  );
  assert.equal(
    (await withDb(failOn(/FROM transfers WHERE id/), () =>
      c.patch('/api/operations/transfers/1/status', { status: 'Принято' })
    )).status,
    500
  );

  // Заявки
  assert.equal(
    (await withDb(failOn(/FROM requests r/), () => c.get('/api/requests'))).status,
    500
  );
  assert.equal(
    (await withDb(failOn(/INSERT INTO requests/), () =>
      c.post('/api/requests', { type: 'Ремонт', title: 'Тестовая заявка' })
    )).status,
    500
  );
  assert.equal(
    (await withDb(failOn(/FROM requests WHERE id/), () =>
      c.patch('/api/requests/1', { status: 'Отменено' })
    )).status,
    500
  );

  // Профиль
  assert.equal(
    (await withDb(
      failNth(/SELECT id, login, role, fullName, departmentId, mustChangePassword FROM users WHERE id = \?/, 2),
      () => c.get('/user/me')
    )).status,
    500
  );
  assert.equal(
    (await withDb(failOn(/UPDATE users SET fullName/), () =>
      c.patch('/user/me', { fullName: 'Тест Тестович' })
    )).status,
    500
  );
  assert.equal(
    (await withDb(failOn(/SELECT \* FROM users WHERE id/), () =>
      c.patch('/user/me/password', { currentPassword: 'manager123', newPassword: 'secret123' })
    )).status,
    500
  );
  assert.equal(
    (await withDb(failOn(/INSERT INTO users/), () =>
      c.post('/user/register', { login: 'fail_user', password: 'secret123' })
    )).status,
    500
  );

  // Пользователи (admin/root)
  assert.equal(
    (await withDb(failOn(/FROM users u/), () => admin.client.get('/user'))).status,
    500
  );
  const temp = createClient(baseUrl);
  const tempReg = await temp.post('/user/register', {
    login: 'temp_fail_user',
    password: 'secret123',
  });
  assert.equal(tempReg.status, 201);
  assert.equal(
    (await withDb(failOn(/UPDATE users SET role/), () =>
      admin.client.patch(`/user/${tempReg.data.id}/role`, { role: 'manager' })
    )).status,
    500
  );
  assert.equal(
    (await withDb(failOn(/DELETE FROM users WHERE id/), () =>
      admin.client.delete(`/user/${tempReg.data.id}`)
    )).status,
    500
  );
  assert.equal(
    (await withDb(({ method }) => (method === 'exec' ? { throw: true } : null), () =>
      root.client.post('/user/reset-db')
    )).status,
    500
  );

  // Ошибки в middleware и auth
  assert.equal(
    (await withDb(failOn(/FROM revoked_access_tokens/), () => c.get('/user/me'))).status,
    500
  );

  const authClient = createClient(baseUrl);
  assert.equal((await authClient.login('manager', 'manager123')).status, 200);
  assert.equal(
    (await withDb(failOn(/FROM tokens WHERE tokenHash/), () => authClient.post('/auth/refresh'))).status,
    500
  );
  assert.equal(
    (await withDb(failOn(/DELETE FROM tokens WHERE tokenHash/), () => authClient.delete('/auth/logout'))).status,
    500
  );
  assert.equal(
    (await withDb(failOn(/FROM users WHERE login/), () =>
      createClient(baseUrl).login('manager', 'manager123')
    )).status,
    500
  );
});
