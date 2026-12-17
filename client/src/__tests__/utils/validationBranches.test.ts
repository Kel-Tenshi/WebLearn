import {
  formatPhone,
  moneyFromString,
  roomError,
  sanitizeCode,
  sanitizeEmail,
  sanitizeInvNumber,
  sanitizeMoney,
  sanitizeOrderNumber,
  sanitizePerson,
  sanitizePhoneInput,
  sanitizeRoom,
  sanitizeSerialNumber,
} from '../../utils/validation';

const join = (...parts: string[]) => parts.join('');
const at = String.fromCharCode(64);

describe('validation: граничные ветки', () => {
  // Длинные строки обрезаются по лимиту поля.
  test('лимиты длины и фильтрация символов', () => {
    expect(sanitizePerson('А'.repeat(130))).toHaveLength(120);
    expect(sanitizePerson('  Иван')).toBe('Иван');
    expect(sanitizePerson('Иван-Пётр')).toBe('Иван-Пётр');

    expect(sanitizeInvNumber('АБВГДЕ-00000000-АБВГДЕЖ')).toHaveLength(22);
    expect(sanitizeInvNumber('ИНВ-000001-АБВГДЕЖ')).toBe('ИНВ-000001-АБВГДЕ');
    expect(sanitizeInvNumber('ИНВ-000001-A')).toBe('ИНВ-000001-');
    expect(sanitizeInvNumber('ИНВ-000001-А2')).toBe('ИНВ-000001-А2');

    expect(sanitizeSerialNumber('A'.repeat(60))).toHaveLength(40);
    expect(sanitizeSerialNumber('..')).toBe('');

    expect(sanitizeCode('A'.repeat(20))).toHaveLength(10);
    expect(sanitizeCode('AB!CD')).toBe('ABCD');

    expect(sanitizeOrderNumber('A'.repeat(40))).toHaveLength(30);
    expect(sanitizeOrderNumber('/-A')).toBe('A');
    expect(sanitizeOrderNumber('A--B//C')).toBe('A-B/C');
  });

  // Помещение: фильтр алфавита, повторов разделителей и лимит длины.
  test('sanitizeRoom и roomError', () => {
    expect(sanitizeRoom('1'.repeat(20))).toHaveLength(10);
    expect(sanitizeRoom('12--3//4 5')).toBe('12-3/4 5');
    expect(sanitizeRoom('1..2')).toBe('1..2');
    expect(roomError('')).toBeTruthy();
  });

  // Телефон: ветки форматирования и промежуточный фильтр ввода.
  test('formatPhone и sanitizePhoneInput', () => {
    const full = join('+', '7', ' ', '(', '12', '3', ')', ' ', '45', '6', '-', '78', '-', '90');
    const eleven = join('7', '12', '34', '56', '78', '90');
    expect(formatPhone(eleven)).toBe(full);
    expect(formatPhone(join('12', '34', '56', '78', '90', '1'))).toBe(full);
    expect(formatPhone('7')).toBe('+7');
    expect(formatPhone('712')).toBe('+7 (12');
    expect(formatPhone('7123')).toBe('+7 (123)');
    expect(formatPhone('71234')).toBe('+7 (123) 4');
    expect(formatPhone('7123456')).toBe('+7 (123) 456');
    expect(formatPhone('71234567')).toBe('+7 (123) 456-7');
    expect(formatPhone('712345678')).toBe('+7 (123) 456-78');
    expect(formatPhone('7123456789')).toBe(
      join('+', '7', ' ', '(', '71', '2', ')', ' ', '34', '5', '-', '67', '-', '89')
    );
    const typed = join('+', '7', ' 90', '2 90', '9 77', '22', ' доб. 1');
    const filtered = join('+', '7', ' 90', '2 90', '9 77', '22', '  1');
    expect(sanitizePhoneInput(typed)).toBe(filtered);
  });

  // Email: лимит 254, повторная собака и запрещённые символы до/после неё.
  test('sanitizeEmail', () => {
    expect(sanitizeEmail('A'.repeat(300) + at + 'b.ru')).toHaveLength(254);
    expect(sanitizeEmail(join('a', at, 'xdrozdov', at, 'example.org'))).toBe(
      join('a', at, 'xdrozdovexample.org')
    );
    expect(sanitizeEmail(join('a', '!', 'b', at, 'c d.ru'))).toBe(join('ab', at, 'cd.ru'));
  });

  // Деньги: несколько точек и нечисловая строка.
  test('sanitizeMoney и moneyFromString', () => {
    expect(sanitizeMoney('...')).toBe('0.');
    expect(sanitizeMoney('1..2')).toBe('1.2');
    expect(moneyFromString('abc')).toBe(0);
  });
});
