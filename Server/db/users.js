const { getDb } = require('./db');
const { hashPassword } = require('../utils/passwords');

const TABLE_NAME = 'users';

module.exports = {
  TABLE_NAME,

  // Создать пользователя (пароль сохраняется в виде хэша с солью).
  // Роль по умолчанию — сотрудник.
  addUser: async (login, password, role = 'employee', fullName = null) => {
    try {
      const hashedPassword = hashPassword(password);
      const result = await getDb().run(
        `INSERT INTO ${TABLE_NAME} (login, password, role, fullName, createdAt) VALUES (?, ?, ?, ?, datetime('now', 'localtime'))`,
        login,
        hashedPassword,
        role,
        fullName
      );
      return { id: result.lastID, login, role, fullName };
    } catch (error) {
      console.error('db/users addUser:', error);
      throw error;
    }
  },

  // Удалить пользователя по ID (возвращает количество удалённых строк)
  deleteUser: async (id) => {
    try {
      // Удаляем активные токены пользователя
      await getDb().run(`DELETE FROM tokens WHERE userId = ?`, id);
      // Удаляем самого пользователя
      const result = await getDb().run(`DELETE FROM ${TABLE_NAME} WHERE id = ?`, id);
      return result.changes;
    } catch (error) {
      console.error('db/users deleteUser:', error);
      throw error;
    }
  },

  // Список пользователей (без паролей)
  getUsers: async () => {
    try {
      return await getDb().all(
        `SELECT u.id, u.login, u.role, u.fullName, u.departmentId, d.name AS departmentName, u.createdAt
         FROM ${TABLE_NAME} u
         LEFT JOIN departments d ON u.departmentId = d.id
         ORDER BY u.id`
      );
    } catch (error) {
      console.error('db/users getUsers:', error);
      throw error;
    }
  },

  // Найти пользователя по логину (вместе с хэшем пароля — нужен для входа)
  getUserByLogin: async (login) => {
    try {
      return await getDb().get(`SELECT * FROM ${TABLE_NAME} WHERE login = ?`, login);
    } catch (error) {
      console.error('db/users getUserByLogin:', error);
      throw error;
    }
  },

  // Найти пользователя по id вместе с хэшем пароля (для смены пароля)
  getUserWithPasswordById: async (id) => {
    try {
      return await getDb().get(`SELECT * FROM ${TABLE_NAME} WHERE id = ?`, id);
    } catch (error) {
      console.error('db/users getUserWithPasswordById:', error);
      throw error;
    }
  },

  // Обновить собственный профиль (ФИО и подразделение)
  updateUserProfile: async (id, { fullName, departmentId }) => {
    try {
      const result = await getDb().run(
        `UPDATE ${TABLE_NAME} SET fullName = ?, departmentId = ? WHERE id = ?`,
        fullName || null,
        departmentId || null,
        id
      );

      if (!result.changes) return null;
      return await getDb().get(
        `SELECT id, login, role, fullName, departmentId, mustChangePassword FROM ${TABLE_NAME} WHERE id = ?`,
        id
      );
    } catch (error) {
      console.error('db/users updateUserProfile:', error);
      throw error;
    }
  },

  // Найти пользователя по id (без пароля)
  getUserById: async (id) => {
    try {
      return await getDb().get(
        `SELECT id, login, role, fullName, departmentId, mustChangePassword FROM ${TABLE_NAME} WHERE id = ?`,
        id
      );
    } catch (error) {
      console.error('db/users getUserById:', error);
      throw error;
    }
  },

  // Перехешировать пароль (например, при входе со старым хэшем без соли)
  updateUserPassword: async (id, password) => {
    try {
      const result = await getDb().run(
        `UPDATE ${TABLE_NAME} SET password = ? WHERE id = ?`,
        hashPassword(password),
        id
      );
      return result.changes;
    } catch (error) {
      console.error('db/users updateUserPassword:', error);
      throw error;
    }
  },

  // Снять флаг принудительной смены пароля (после успешной смены)
  clearMustChangePassword: async (id) => {
    try {
      const result = await getDb().run(
        `UPDATE ${TABLE_NAME} SET mustChangePassword = 0 WHERE id = ?`,
        id
      );
      return result.changes;
    } catch (error) {
      console.error('db/users clearMustChangePassword:', error);
      throw error;
    }
  },

  // Сменить роль пользователя. Возвращает количество изменённых строк (0 — пользователя нет)
  updateUserRole: async (id, role) => {
    try {
      const result = await getDb().run(
        `UPDATE ${TABLE_NAME} SET role = ? WHERE id = ?`,
        role,
        id
      );
      return result.changes;
    } catch (error) {
      console.error('db/users updateUserRole:', error);
      throw error;
    }
  }
};
