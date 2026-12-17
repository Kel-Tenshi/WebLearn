const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer } = require('./helpers');

let server;

before(async () => {
  server = await startTestServer();
});

after(async () => {
  await server.close();
});

// Сбои SQLite должны доходить до catch во всех функциях слоя БД.
test('db: ошибки БД покрывают catch во всех модулях', async () => {
  const { getDb } = require('../db/db');
  const db = getDb();

  const original = { get: db.get, all: db.all, run: db.run };
  const originalError = console.error;
  console.error = () => {};

  const future = Math.floor(Date.now() / 1000) + 3600;
  const fakeRefresh = `x.${Buffer.from(JSON.stringify({ exp: future })).toString('base64url')}.y`;
  const overrides = {
    'tokens.saveRefreshToken': [1, fakeRefresh],
  };

  db.get = async () => { throw new Error('boom'); };
  db.all = async () => { throw new Error('boom'); };
  db.run = async () => { throw new Error('boom'); };

  try {
    const modules = [
      'audits', 'categories', 'departments', 'equipment', 'locations',
      'maintenance', 'orders', 'requests', 'suppliers', 'tokens', 'transfers', 'users',
    ];

    for (const name of modules) {
      const mod = require(`../db/${name}`);
      for (const [fnName, fn] of Object.entries(mod)) {
        if (typeof fn !== 'function') continue;

        const key = `${name}.${fnName}`;
        const args =
          overrides[key] ||
          (fn.length === 0 ? [] : fn.length === 1 ? [1] : fn.length === 2 ? [1, 1] : fn.length === 3 ? [1, 1, 1] : [1, 1, 1, 1]);

        let result;
        try {
          result = fn(...args);
        } catch {
          continue;
        }
        if (result && typeof result.then === 'function') {
          await assert.rejects(result, /boom/, `${key} должен пробросить ошибку`);
        }
      }
    }
  } finally {
    db.get = original.get;
    db.all = original.all;
    db.run = original.run;
    console.error = originalError;
  }
});

// Ветки значений по умолчанию и «запись не найдена» в слое БД.
test('db: значения по умолчанию и отсутствующие записи', async () => {
  const locationsDb = require('../db/locations');
  const suppliersDb = require('../db/suppliers');
  const categoriesDb = require('../db/categories');
  const equipmentDb = require('../db/equipment');
  const maintenanceDb = require('../db/maintenance');
  const ordersDb = require('../db/orders');
  const transfersDb = require('../db/transfers');
  const usersDb = require('../db/users');
  const auditsDb = require('../db/audits');
  const requestsDb = require('../db/requests');

  const loc = await locationsDb.addLocation({ name: 'Склад Тест', building: 'Корпус 9' });
  assert.ok(loc.id);
  assert.equal(await locationsDb.updateLocation(999999, { name: 'Нет', building: 'Нет' }), null);

  const sup = await suppliersDb.addSupplier({ name: 'ООО Тест Поставщик' });
  assert.ok(sup.id);
  assert.equal(await suppliersDb.updateSupplier(999999, { name: 'Нет' }), null);

  const cat = await categoriesDb.addCategory({ name: 'Категория Тест', code: 'KT-T' });
  assert.ok(cat.id);
  assert.equal(await categoriesDb.updateCategory(999999, { name: 'Нет', code: 'NT' }), null);

  const eq = await equipmentDb.addEquipment({ invNumber: 'TST-000123', name: 'Станок Тест' });
  assert.ok(eq.id);
  await equipmentDb.updateEquipment(eq.id, {
    invNumber: 'TST-000123',
    name: 'Станок Тест 2',
    status: 'Работает',
  });
  await equipmentDb.deleteEquipment(eq.id);

  const log = await maintenanceDb.addMaintenanceLog({
    equipmentId: 1,
    maintenanceType: 'Плановое ТО',
    performer: 'Иванов Иван',
  });
  assert.ok(log.id);
  assert.equal(await maintenanceDb.updateMaintenanceStatus(999999, 'Завершено'), 0);

  const order = await ordersDb.addOrder({
    orderNumber: 'ORD-TST-1',
    title: 'Тестовый заказ',
    createdBy: 'manager',
  });
  assert.ok(order.id);

  assert.equal(await transfersDb.updateTransferStatus(999999, 'Принято'), 0);
  await assert.rejects(() =>
    transfersDb.addTransfer({
      equipmentId: 999999,
      toLocationId: 1,
      transferredBy: 'manager',
    })
  );

  const audit = await auditsDb.addAudit({
    locationId: 1,
    auditor: 'manager',
  });
  assert.ok(audit.id);

  const request = await requestsDb.addRequest({
    type: 'Ремонт',
    title: 'Тестовая заявка',
    applicant: 'manager',
    priority: 'Средний',
  });
  assert.ok(request.id);

  assert.equal(
    await usersDb.updateUserProfile(999999, { fullName: null, departmentId: null }),
    null
  );
});
