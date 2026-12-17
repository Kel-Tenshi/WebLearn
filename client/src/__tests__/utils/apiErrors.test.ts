import { ApiError } from '../../api/http';
import { describeError, describeStatus } from '../../utils/apiErrors';

describe('apiErrors', () => {
  // describeStatus возвращает заголовок, тон и код для известных и неизвестных статусов.
  test('describeStatus знает распространённые коды', () => {
    expect(describeStatus(401).title).toBe('Требуется авторизация');
    expect(describeStatus(403).tone).toBe('warning');
    expect(describeStatus(404).title).toBe('Не найдено');
    expect(describeStatus(999).status).toBe(999);
  });

  // Для 4xx показывается сообщение сервера и предупреждающий тон.
  test('4xx показывает сообщение сервера', () => {
    const error = new ApiError(409, 'Заказ с таким номером уже существует');
    const described = describeError(error);

    expect(described.title).toBe('Конфликт данных');
    expect(described.message).toBe('Заказ с таким номером уже существует');
    expect(described.tone).toBe('warning');
  });

  // Для 5xx детали сервера скрываются, тон danger.
  test('5xx прячет детали сервера', () => {
    const error = new ApiError(500, 'SQLITE ошибка');
    const described = describeError(error);

    expect(described.message).not.toContain('SQLITE');
    expect(described.tone).toBe('danger');
  });

  // Обычная ошибка трактуется как 500, отсутствие ошибки — как 0.
  test('неизвестная ошибка и отсутствие ошибки', () => {
    expect(describeError(new Error('boom')).status).toBe(500);
    expect(describeError(null).status).toBe(0);
  });

  // statusOverride имеет приоритет над статусом из ошибки.
  test('statusOverride важнее статуса ошибки', () => {
    expect(describeError(new ApiError(500, 'boom'), 404).status).toBe(404);
  });
});
