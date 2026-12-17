import { formatDate, formatDateTime } from '../../utils/dates';

describe('formatDate', () => {
  // formatDate преобразует ISO-дату в ДД.ММ.ГГГГ.
  test('ISO-дата → день.месяц.год', () => {
    expect(formatDate('2024-04-15')).toBe('15.04.2024');
    expect(formatDate('2026-12-08')).toBe('08.12.2026');
  });

  // formatDate отбрасывает время (пробел или T).
  test('отбрасывает время, если оно есть', () => {
    expect(formatDate('2026-12-08 22:41:05')).toBe('08.12.2026');
    expect(formatDate('2026-12-08T22:41')).toBe('08.12.2026');
  });

  // null и пустая строка дают «—», невалидная строка возвращается как есть.
  test('пустое и невалидное значение не ломает вывод', () => {
    expect(formatDate(null)).toBe('—');
    expect(formatDate('')).toBe('—');
    expect(formatDate('не дата')).toBe('не дата');
  });
});

describe('formatDateTime', () => {
  // formatDateTime выводит дату и время ЧЧ:ММ.
  test('ISO-дата со временем → день.месяц.год, часы:минуты', () => {
    expect(formatDateTime('2026-12-08 22:41:05')).toBe('08.12.2026, 22:41');
    expect(formatDateTime('2026-12-08T09:05')).toBe('08.12.2026, 09:05');
  });

  // formatDateTime без времени выводит только дату.
  test('без времени выводит только дату', () => {
    expect(formatDateTime('2024-04-15')).toBe('15.04.2024');
  });

  // formatDateTime для пустого значения даёт «—».
  test('пустое значение даёт прочерк', () => {
    expect(formatDateTime(undefined)).toBe('—');
    expect(formatDateTime('')).toBe('—');
  });
});
