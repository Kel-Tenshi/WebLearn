const { test } = require('node:test');
const assert = require('node:assert/strict');

// Отдельный процесс: проверяем ветки ошибок инициализации БД.
process.env.DB_FILE = '/nonexistent-dir-for-webka-tests/db.sqlite';

test('db: resetDb без инициализации и initDb с недоступным файлом', async () => {
  const { resetDb, initDb } = require('../db/db');

  await assert.rejects(() => resetDb(), /не инициализирована/);

  const originalError = console.error;
  console.error = () => {};
  try {
    await assert.rejects(() => initDb());
  } finally {
    console.error = originalError;
  }
});
