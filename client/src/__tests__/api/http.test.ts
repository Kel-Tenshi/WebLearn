import { ApiError, request } from '../../api/http';

function jsonResponse(status: number, body: unknown) {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: jest.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe('http request', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  // Успешный ответ 200 разбирается как JSON.
  test('возвращает JSON успешного ответа', async () => {
    global.fetch = jest.fn().mockResolvedValue(jsonResponse(200, { ok: true }));

    await expect(request('/api/test')).resolves.toEqual({ ok: true });
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  // Ответ 204 не имеет тела и возвращает undefined.
  test('204 возвращает undefined', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 204,
      ok: true,
      json: jest.fn(),
    } as unknown as Response);

    await expect(request('/api/test', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  // Ошибка 4xx превращается в ApiError с сообщением сервера.
  test('4xx превращается в ApiError с сообщением сервера', async () => {
    global.fetch = jest.fn().mockResolvedValue(
      jsonResponse(409, { message: 'Заказ уже существует' })
    );

    await expect(request('/api/orders')).rejects.toMatchObject({
      name: 'ApiError',
      status: 409,
      message: 'Заказ уже существует',
    });
  });

  // Если тело ошибки не JSON, используется запасное сообщение.
  test('битый JSON ошибки заменяется запасным сообщением', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 500,
      ok: false,
      json: jest.fn().mockRejectedValue(new Error('not json')),
    } as unknown as Response);

    await expect(request('/api/test')).rejects.toMatchObject({
      status: 500,
      message: 'Внутренняя ошибка сервера (500)',
    });
  });

  // На 401 токен обновляется через /auth/refresh и запрос повторяется.
  test('401 обновляет токен и повторяет запрос', async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(jsonResponse(401, { message: 'Нет доступа' }))
      .mockResolvedValueOnce(jsonResponse(200, { ok: true }))
      .mockResolvedValueOnce(jsonResponse(200, { items: [1, 2] }));

    global.fetch = fetchMock as unknown as typeof fetch;

    await expect(request('/api/equipment')).resolves.toEqual({ items: [1, 2] });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(String(fetchMock.mock.calls[1][0])).toBe('/auth/refresh');
    expect(String(fetchMock.mock.calls[2][0])).toBe('/api/equipment');
  });

  // Неудачный refresh отклоняет запрос и шлёт событие auth:expired.
  test('неудачный refresh сообщает приложению об истечении сессии', async () => {
    const expired = jest.fn();
    window.addEventListener('auth:expired', expired);

    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(jsonResponse(401, { message: 'Нет доступа' }))
      .mockResolvedValueOnce(jsonResponse(401, { message: 'Истекла' })) as unknown as typeof fetch;

    await expect(request('/api/equipment')).rejects.toBeInstanceOf(ApiError);
    expect(expired).toHaveBeenCalledTimes(1);

    window.removeEventListener('auth:expired', expired);
  });

  // Сетевая ошибка fetch превращается в ApiError со статусом 0.
  test('сетевая ошибка превращается в ApiError(0)', async () => {
    global.fetch = jest.fn().mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(request('/api/test')).rejects.toMatchObject({
      status: 0,
      message: 'Сервер недоступен. Проверьте соединение с сетью',
    });
  });

  // Таймаут запроса распознаётся отдельно.
  test('таймаут распознаётся отдельно', async () => {
    const abortError = Object.assign(new Error('aborted'), { name: 'AbortError' });
    global.fetch = jest.fn().mockRejectedValue(abortError);

    await expect(request('/api/test')).rejects.toMatchObject({
      status: 0,
      message: 'Сервер не отвечает. Превышено время ожидания',
    });
  });

  // Для каждого HTTP-статуса без message подставляется запасной текст.
  test('запасные сообщения для всех HTTP-статусов без тела message', async () => {
    const codes = [400, 401, 403, 404, 409, 413, 422, 429, 500, 502, 503, 504, 418];
    for (const status of codes) {
      global.fetch = jest.fn().mockResolvedValue(jsonResponse(status, {}));
      await expect(request('/auth/login')).rejects.toMatchObject({ status });
    }
  });

  // Падение сети во время refresh тоже шлёт событие auth:expired.
  test('при падении сети во время refresh срабатывает auth:expired', async () => {
    const expired = jest.fn();
    window.addEventListener('auth:expired', expired);

    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(jsonResponse(401, {}))
      .mockRejectedValueOnce(new Error('refresh network fail')) as unknown as typeof fetch;

    await expect(request('/api/orders')).rejects.toBeInstanceOf(ApiError);
    expect(expired).toHaveBeenCalledTimes(1);
    window.removeEventListener('auth:expired', expired);
  });
});
