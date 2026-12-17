const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer, loginAs } = require('./helpers');

let server;
let baseUrl;
let manager;

before(async () => {
  server = await startTestServer();
  baseUrl = server.baseUrl;
  manager = await loginAs(baseUrl, 'manager');
});

after(async () => {
  await server.close();
});

// Тема заявки с эмодзи отклоняется с 400.
test('заявка: тема с эмодзи отклоняется', async () => {
  const response = await manager.client.post('/api/requests', {
    type: 'Ремонт',
    title: 'Проверить станок 😀',
  });
  assert.equal(response.status, 400);
  assert.match(response.data.message, /Тема/);
});

// Номер заказа проверяется по формату, дубликат без учёта регистра — 409.
test('заказ: формат номера и уникальность без учёта регистра', async () => {
  const bad = await manager.client.post('/api/operations/orders', {
    orderNumber: 'заказ 1',
    title: 'Проверка номера',
  });
  assert.equal(bad.status, 400);
  assert.match(bad.data.message, /Номер заказа/);

  const created = await manager.client.post('/api/operations/orders', {
    orderNumber: 'ORD-2024-950',
    title: 'Проверка уникальности',
  });
  assert.equal(created.status, 201);

  const duplicate = await manager.client.post('/api/operations/orders', {
    orderNumber: 'ord-2024-950',
    title: 'Дубликат',
  });
  assert.equal(duplicate.status, 409);
});

// Отрицательная стоимость и эмодзи в описании ТО отклоняются.
test('ТО: отрицательная стоимость и эмодзи в описании отклоняются', async () => {
  const badCost = await manager.client.post('/api/operations/maintenance', {
    equipmentId: 1,
    maintenanceType: 'Плановое ТО',
    cost: -1,
  });
  assert.equal(badCost.status, 400);
  assert.match(badCost.data.message, /Стоимость/);

  const badDescription = await manager.client.post('/api/operations/maintenance', {
    equipmentId: 1,
    maintenanceType: 'Плановое ТО',
    description: 'Починить 😀',
  });
  assert.equal(badDescription.status, 400);
  assert.match(badDescription.data.message, /Описание/);
});

// Стоимость ТО больше 1 000 000 000 000 отклоняется, граничное значение проходит.
test('ТО: стоимость ограничена 1 000 000 000 000', async () => {
  const tooBig = await manager.client.post('/api/operations/maintenance', {
    equipmentId: 1,
    maintenanceType: 'Плановое ТО',
    cost: 1000000000001,
  });
  assert.equal(tooBig.status, 400);
  assert.match(tooBig.data.message, /Стоимость/);

  const max = await manager.client.post('/api/operations/maintenance', {
    equipmentId: 1,
    maintenanceType: 'Плановое ТО',
    cost: 1000000000000,
  });
  assert.equal(max.status, 201);
});

// Эмодзи в причине перемещения отклоняются (400).
test('перемещение: эмодзи в причине отклоняются', async () => {
  const response = await manager.client.post('/api/operations/transfers', {
    equipmentId: 1,
    toLocationId: 3,
    reason: 'Перевозка 😀',
  });
  assert.equal(response.status, 400);
  assert.match(response.data.message, /Причина/);
});

// Справочники валидируют код, помещение, ИНН, телефон и email.
test('справочники: коды, помещение, ИНН, телефон и email проверяются', async () => {
  const badCode = await manager.client.post('/api/directory/departments', {
    name: 'Тестовое подразделение',
    code: 'A--B',
  });
  assert.equal(badCode.status, 400);
  assert.match(badCode.data.message, /Код/);

  const badRoom = await manager.client.post('/api/directory/locations', {
    name: 'Тестовая локация',
    building: 'Корпус Т',
    room: '!!',
  });
  assert.equal(badRoom.status, 400);
  assert.match(badRoom.data.message, /Помещение/);

  const badInn = await manager.client.post('/api/directory/suppliers', {
    name: 'ООО Плохой ИНН',
    inn: '123',
  });
  assert.equal(badInn.status, 400);
  assert.match(badInn.data.message, /ИНН/);

  const badPhone = await manager.client.post('/api/directory/suppliers', {
    name: 'ООО Плохой Телефон',
    phone: '123',
  });
  assert.equal(badPhone.status, 400);
  assert.match(badPhone.data.message, /Телефон/);

  const badEmail = await manager.client.post('/api/directory/suppliers', {
    name: 'ООО Плохой Email',
    email: 'sales@',
  });
  assert.equal(badEmail.status, 400);
  assert.match(badEmail.data.message, /email/i);
});

// Телефон поставщика, введённый с 8, приводится к +7.
test('поставщик: телефон с 8 приводится к +7', async () => {
  const created = await manager.client.post('/api/directory/suppliers', {
    name: 'ООО Нормализация Телефона',
    phone: '8 (900) 123-45-67',
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.phone, '+7 (900) 123-45-67');
});

// Эмодзи в ФИО профиля отклоняются (400).
test('профиль: эмодзи в ФИО отклоняются', async () => {
  const response = await manager.client.patch('/user/me', {
    fullName: 'Иванов 😀',
  });
  assert.equal(response.status, 400);
  assert.match(response.data.message, /ФИО/);
});

// ФИО, руководитель и контактное лицо допускают только один алфавит.
test('ФИО, руководитель и контактное лицо: только буквы одного алфавита', async () => {
  const badName = await manager.client.patch('/user/me', {
    fullName: 'Иванов Иван 123',
  });
  assert.equal(badName.status, 400);
  assert.match(badName.data.message, /ФИО/);

  const mixedName = await manager.client.patch('/user/me', {
    fullName: 'Ivanov Иван',
  });
  assert.equal(mixedName.status, 400);

  const badHead = await manager.client.post('/api/directory/departments', {
    name: 'Подразделение с плохим руководителем',
    code: 'DEP-BADHD',
    headName: 'Кузнецов 42',
  });
  assert.equal(badHead.status, 400);
  assert.match(badHead.data.message, /руководителя/i);

  const badContact = await manager.client.post('/api/directory/suppliers', {
    name: 'ООО Плохое Контактное Лицо',
    contactPerson: 'Васильев Олег 2',
  });
  assert.equal(badContact.status, 400);
  assert.match(badContact.data.message, /Контактное лицо/);

  const goodHead = await manager.client.post('/api/directory/departments', {
    name: 'Подразделение с нормальным руководителем',
    code: 'DEP-OKHEAD',
    headName: 'Кузнецов В.А.',
  });
  assert.equal(goodHead.status, 201);
  assert.equal(goodHead.data.headName, 'Кузнецов В.А.');
});
