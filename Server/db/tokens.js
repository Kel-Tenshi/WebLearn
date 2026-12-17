const crypto = require('crypto');
const { getDb } = require('./db');

const TABLE_NAME = 'tokens';

// В БД храним только SHA-256 refresh-токена
function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

// exp берём из payload JWT без проверки подписи: токен уже проверен в роуте/middleware
function getExpiresAt(token) {
  try {
    const payloadPart = String(token).split('.')[1];
    if (!payloadPart) return null;
    const payload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'));
    return Number.isFinite(payload.exp) ? payload.exp : null;
  } catch {
    return null;
  }
}

async function cleanupExpired() {
  const now = Math.floor(Date.now() / 1000);
  await getDb().run(`DELETE FROM ${TABLE_NAME} WHERE expiresAt <= ?`, now);
}

module.exports = {
  TABLE_NAME,
  hashToken,

  // Найти id пользователя по refresh-токену (сессия существует и не истекла)
  getUserIdByToken: async (token) => {
    try {
      if (!token) return null;
      const now = Math.floor(Date.now() / 1000);
      const result = await getDb().get(
        `SELECT userId FROM ${TABLE_NAME} WHERE tokenHash = ? AND expiresAt > ?`,
        hashToken(token),
        now
      );
      return result?.userId || null;
    } catch (error) {
      console.error('db/tokens getUserIdByToken:', error);
      throw error;
    }
  },

  // Удалить конкретную сессию при логауте
  deleteByToken: async (token) => {
    try {
      if (!token) return;
      await getDb().run(`DELETE FROM ${TABLE_NAME} WHERE tokenHash = ?`, hashToken(token));
    } catch (error) {
      console.error('db/tokens deleteByToken:', error);
      throw error;
    }
  },

  // Удалить все сессии пользователя (например, при смене пароля или удалении пользователя)
  deleteByUserId: async (userId) => {
    try {
      await getDb().run(`DELETE FROM ${TABLE_NAME} WHERE userId = ?`, userId);
    } catch (error) {
      console.error('db/tokens deleteByUserId:', error);
      throw error;
    }
  },

  // Создать новую сессию (не затрагивая сессии других устройств и вкладок)
  saveRefreshToken: async (userId, token) => {
    try {
      const expiresAt = getExpiresAt(token);
      if (!expiresAt) return token;

      await cleanupExpired();

      const now = Math.floor(Date.now() / 1000);
      if (expiresAt <= now) return token;

      await getDb().run(
        `INSERT OR REPLACE INTO ${TABLE_NAME} (userId, tokenHash, createdAt, expiresAt)
         VALUES (?, ?, datetime('now', 'localtime'), ?)`,
        userId,
        hashToken(token),
        expiresAt
      );
      return token;
    } catch (error) {
      console.error('db/tokens saveRefreshToken:', error);
      throw error;
    }
  },

  // Отозвать access-токен по jti (при выходе). expiresAt — unix-время в секундах.
  revokeAccessToken: async (jti, expiresAt) => {
    try {
      if (!jti || !expiresAt) return;

      // Попутно чистим уже истёкшие записи, чтобы таблица не росла бесконечно
      const now = Math.floor(Date.now() / 1000);
      await getDb().run('DELETE FROM revoked_access_tokens WHERE expiresAt <= ?', now);

      await getDb().run(
        'INSERT OR REPLACE INTO revoked_access_tokens (jti, expiresAt) VALUES (?, ?)',
        jti,
        expiresAt
      );
    } catch (error) {
      console.error('db/tokens revokeAccessToken:', error);
      throw error;
    }
  },

  // Проверить, отозван ли access-токен
  isAccessTokenRevoked: async (jti) => {
    try {
      if (!jti) return false;
      const row = await getDb().get(
        'SELECT jti FROM revoked_access_tokens WHERE jti = ?',
        jti
      );
      return Boolean(row);
    } catch (error) {
      console.error('db/tokens isAccessTokenRevoked:', error);
      throw error;
    }
  }
};
