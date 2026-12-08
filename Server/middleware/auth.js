const { verifyAccessToken, verifyRefreshToken, generateAccessToken } = require('../utils/jwt');
const { getUserIdByToken, isAccessTokenRevoked } = require('../db/tokens');
const { getUserById } = require('../db/users');
const {
  COOKIE_ACCESS_NAME,
  COOKIE_REFRESH_NAME,
  ACCESS_COOKIE_MAX_AGE
} = require('../constants');

// Маршруты, доступные пользователю, которому нужно сменить пароль.
// Всё остальное — 403 PASSWORD_CHANGE_REQUIRED (logout/refresh/login публичные).
const PASSWORD_CHANGE_ALLOWED = [
  ['GET', '/user/me'],
  ['PATCH', '/user/me'],
  ['PATCH', '/user/me/password']
];

function isPasswordChangeAllowed(req) {
  const path = (req.originalUrl || req.url || '').split('?')[0].replace(/\/+$/, '') || '/';
  return PASSWORD_CHANGE_ALLOWED.some(
    ([method, allowedPath]) => req.method === method && path === allowedPath
  );
}

// Возвращает true, если запрос уже отклонён (ответ отправлен)
function denyIfPasswordChangeRequired(req, res, user) {
  if (!user.mustChangePassword || isPasswordChangeAllowed(req)) {
    return false;
  }

  res.status(403).json({
    message: 'Сначала смените пароль, выданный при первом запуске',
    code: 'PASSWORD_CHANGE_REQUIRED'
  });
  return true;
}

async function authMiddleware(req, res, next) {
  try {
    const accessToken = req.cookies[COOKIE_ACCESS_NAME];

    // 1. Access Token валиден — сверяем пользователя и роль с БД,
    // чтобы удаление и смена роли применялись сразу, не дожидаясь истечения токена.
    if (accessToken) {
      const { valid, decoded } = verifyAccessToken(accessToken);
      if (valid && decoded) {
        // Токен мог быть отозван при выходе — проверяем до чтения пользователя
        if (await isAccessTokenRevoked(decoded.jti)) {
          res.clearCookie(COOKIE_ACCESS_NAME);
          res.clearCookie(COOKIE_REFRESH_NAME);
          return res.status(401).json({ message: 'Сессия завершена. Выполните вход' });
        }

        const currentUser = await getUserById(decoded.id);
        if (!currentUser) {
          res.clearCookie(COOKIE_ACCESS_NAME);
          res.clearCookie(COOKIE_REFRESH_NAME);
          return res.status(401).json({ message: 'Пользователь не найден' });
        }

        if (denyIfPasswordChangeRequired(req, res, currentUser)) return;

        req.userId = currentUser.id;
        req.userLogin = currentUser.login;
        req.userRole = currentUser.role;
        return next();
      }
    }

    // 2. Если Access Token истек или отсутствует — проверяем Refresh Token
    const refreshToken = req.cookies[COOKIE_REFRESH_NAME];
    if (!refreshToken) {
      return res.status(401).json({ message: 'Пользователь не авторизован' });
    }

    const { valid: rfValid, decoded: rfDecoded } = verifyRefreshToken(refreshToken);
    if (!rfValid || !rfDecoded) {
      return res.status(401).json({ message: 'Срок сессии истек. Пожалуйста, выполните вход' });
    }

    // Проверяем наличие refresh-токена в базе (на случай отзыва сессии)
    const tokenUserId = await getUserIdByToken(refreshToken);
    if (!tokenUserId || tokenUserId !== rfDecoded.id) {
      return res.status(401).json({ message: 'Сессия недействительна' });
    }

    const user = await getUserById(tokenUserId);
    if (!user) {
      return res.status(401).json({ message: 'Пользователь не найден' });
    }

    if (denyIfPasswordChangeRequired(req, res, user)) return;

    // Автоматически перевыпускаем Access Token в куку
    const newAccessToken = generateAccessToken(user);
    res.cookie(COOKIE_ACCESS_NAME, newAccessToken, {
      maxAge: ACCESS_COOKIE_MAX_AGE,
      httpOnly: true,
      sameSite: 'lax'
    });

    req.userId = user.id;
    req.userLogin = user.login;
    req.userRole = user.role;
    next();
  } catch (error) {
    console.error('authMiddleware error:', error);
    res.status(500).json({ message: 'Ошибка при проверке авторизации' });
  }
}

module.exports = authMiddleware;