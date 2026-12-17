const { TOKENS_TABLE_SQL, TOKENS_USER_INDEX_SQL } = require('./schema');

// Старая таблица tokens хранила одну строку на пользователя и сам токен открытым
// текстом. Пересоздаём её под мультисессии; старые сессии при этом сбрасываются.
async function migrateTokensTable(db) {
  const columns = await db.all('PRAGMA table_info(tokens)');
  if (columns.length === 0) return;
  if (columns.some((column) => column.name === 'tokenHash')) return;

  await db.exec('DROP TABLE tokens');
  await db.exec(TOKENS_TABLE_SQL);
  await db.exec(TOKENS_USER_INDEX_SQL);
}

// Добавляет колонку в таблицу при необходимости (мягкая миграция)
async function addColumnIfMissing(db, table, column, definition) {
  const columns = await db.all(`PRAGMA table_info(${table})`);
  const exists = columns.some((c) => c.name === column);

  if (!exists) {
    await db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

async function runMigrations(db) {
  await migrateTokensTable(db);
  await addColumnIfMissing(db, 'users', 'fullName', 'TEXT');
  await addColumnIfMissing(
    db,
    'users',
    'departmentId',
    'INTEGER REFERENCES departments(id) ON DELETE SET NULL'
  );
  await addColumnIfMissing(
    db,
    'users',
    'mustChangePassword',
    'INTEGER NOT NULL DEFAULT 0'
  );
  await addColumnIfMissing(db, 'users', 'createdAt', 'TEXT');
  await db.exec(
    "UPDATE users SET createdAt = datetime('now', 'localtime') WHERE createdAt IS NULL"
  );
  await addColumnIfMissing(db, 'equipment', 'serialNumber', 'TEXT');
  await addColumnIfMissing(
    db,
    'equipment',
    'categoryId',
    'INTEGER REFERENCES categories(id) ON DELETE SET NULL'
  );
  await addColumnIfMissing(
    db,
    'equipment',
    'locationId',
    'INTEGER REFERENCES locations(id) ON DELETE SET NULL'
  );
  await addColumnIfMissing(db, 'equipment', 'purchaseCost', 'REAL DEFAULT 0');
  await addColumnIfMissing(db, 'equipment', 'commissioningDate', 'TEXT');
  await addColumnIfMissing(
    db,
    'requests',
    'equipmentId',
    'INTEGER REFERENCES equipment(id) ON DELETE SET NULL'
  );
}

module.exports = {
  runMigrations
};
