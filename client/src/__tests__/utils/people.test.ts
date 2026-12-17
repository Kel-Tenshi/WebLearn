import { displayPerson } from '../../utils/people';

describe('displayPerson', () => {
  // displayPerson возвращает ФИО, если оно есть.
  test('предпочитает ФИО', () => {
    expect(displayPerson('Иванов Иван Иванович', 'manager')).toBe('Иванов Иван Иванович');
  });

  // При отсутствии ФИО подставляется логин или исходный текст.
  test('откатывается к логину или исходному тексту', () => {
    expect(displayPerson(null, 'manager')).toBe('manager');
    expect(displayPerson(undefined, 'АО ЛабСервис')).toBe('АО ЛабСервис');
  });

  // Если оба значения пустые, возвращается прочерк.
  test('пустые значения дают прочерк', () => {
    expect(displayPerson(null, null)).toBe('—');
    expect(displayPerson('', '')).toBe('—');
  });
});
