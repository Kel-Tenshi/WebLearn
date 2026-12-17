import {
  codeError,
  collect,
  emailError,
  formatPhone,
  hasMixedAlphabets,
  innError,
  invNumberError,
  isCode,
  isEmail,
  isInn,
  isInvNumber,
  isMoney,
  isOrderNumber,
  isPerson,
  isPhone,
  isRoom,
  isSerialNumber,
  maxTextLength,
  minTextLength,
  moneyError,
  moneyFromString,
  nonNegativeNumber,
  orderNumberError,
  personError,
  phoneError,
  requiredText,
  roomError,
  sanitizeCode,
  sanitizeEmail,
  sanitizeFreeText,
  sanitizeInvNumber,
  sanitizeMoney,
  sanitizeOrderNumber,
  sanitizePerson,
  sanitizeRoom,
  sanitizeSerialNumber,
  serialNumberError,
} from '../../utils/validation';

describe('validation', () => {
  // requiredText считает пробельную строку пустой и поддерживает своё сообщение.
  test('requiredText игнорирует пробелы', () => {
    expect(requiredText('')).toBe('Заполните поле');
    expect(requiredText('   ')).toBe('Заполните поле');
    expect(requiredText('ok')).toBeUndefined();
    expect(requiredText('', 'Своё сообщение')).toBe('Своё сообщение');
  });

  // minTextLength/maxTextLength считают длину без крайних пробелов.
  test('minTextLength и maxTextLength считают без крайних пробелов', () => {
    expect(minTextLength(' ab ', 3, 'мало')).toBe('мало');
    expect(minTextLength(' abc ', 3, 'мало')).toBeUndefined();
    expect(maxTextLength('abcd', 3, 'много')).toBe('много');
    expect(maxTextLength('abc', 3, 'много')).toBeUndefined();
  });

  // nonNegativeNumber пропускает 0 и положительные, отрицательные и NaN не принимает.
  test('nonNegativeNumber', () => {
    expect(nonNegativeNumber(0)).toBeUndefined();
    expect(nonNegativeNumber(10)).toBeUndefined();
    expect(nonNegativeNumber(-1)).toBe('Значение не может быть меньше 0');
    expect(nonNegativeNumber(Number.NaN)).toBe('Значение не может быть меньше 0');
  });

  // collect удаляет пустые ошибки и оставляет только заполненные.
  test('collect выбрасывает пустые ошибки', () => {
    expect(collect({ a: undefined, b: '', c: 'Ошибка' })).toEqual({ c: 'Ошибка' });
    expect(collect({ a: undefined })).toEqual({});
  });

  // sanitizeFreeText убирает эмодзи, управляющие символы, лишние пробелы и повторные знаки.
  test('sanitizeFreeText убирает эмодзи, управляющие символы и лишние пробелы', () => {
    expect(sanitizeFreeText('  Токарный   станок  ')).toBe('Токарный станок ');
    expect(sanitizeFreeText('Станок\u0000\t2')).toBe('Станок 2');
    expect(sanitizeFreeText('Привет 😀 мир')).toBe('Привет мир');
    expect(sanitizeFreeText('Ура!!!!')).toBe('Ура!');
    expect(sanitizeFreeText('Olympus BX53, цех №2')).toBe('Olympus BX53, цех №2');
  });

  // ФИО: isPerson/sanitizePerson/personError проверяют алфавит, символы и длину.
  test('ФИО: только буквы одного алфавита, пробел, дефис, точка', () => {
    expect(isPerson('Иванов Иван Иванович')).toBe(true);
    expect(isPerson('Петров-Водкин И.И.')).toBe(true);
    expect(isPerson('Ivanov Ivan')).toBe(true);
    expect(isPerson('И')).toBe(false);
    expect(isPerson('Иванов 123')).toBe(false);
    expect(isPerson('Ivanov Иван')).toBe(false);
    expect(isPerson('Иванов Иван 😀')).toBe(false);
    expect(sanitizePerson('  Иванов  Иван 123  ')).toBe('Иванов Иван ');
    expect(sanitizePerson('Иванов Иван 😀')).toBe('Иванов Иван ');
    expect(sanitizePerson('Ivanov Иван')).toBe('Ivanov ');
    expect(sanitizePerson('A--B..C')).toBe('A-B.C');
    expect(personError('Иванов Иван Иванович')).toBeUndefined();
    expect(personError('Иванов 123', 'ФИО руководителя')).toMatch(/ФИО руководителя/);
  });

  // hasMixedAlphabets находит смешение кириллицы и латиницы.
  test('hasMixedAlphabets замечает кириллицу и латиницу вместе', () => {
    expect(hasMixedAlphabets('ИНВ')).toBe(false);
    expect(hasMixedAlphabets('INV')).toBe(false);
    expect(hasMixedAlphabets('ИHB')).toBe(true);
  });

  // Инвентарный номер: формат, маска ввода, запрет смешения алфавитов и ошибки.
  test('инвентарный номер', () => {
    expect(isInvNumber('ИНВ-000001')).toBe(true);
    expect(isInvNumber('INV-00012345')).toBe(true);
    expect(isInvNumber('АКТ-2024-01')).toBe(true);
    expect(isInvNumber('ИНВ-000001-А')).toBe(true);
    expect(isInvNumber('ИНВ-0040FFAD')).toBe(false);
    expect(isInvNumber('ИНВ-0040ffad!!')).toBe(false);
    expect(isInvNumber('инв-1')).toBe(false);
    expect(sanitizeInvNumber(' инв-0040ffad!! ')).toBe('ИНВ-0040');
    expect(sanitizeInvNumber('ИНВ1')).toBe('ИНВ');
    expect(sanitizeInvNumber('АБВГДЕЖ')).toBe('АБВГДЕ');
    expect(sanitizeInvNumber('ИНВ-000000001')).toBe('ИНВ-00000000');
    expect(sanitizeInvNumber('ИНВ-000001-А2')).toBe('ИНВ-000001-А2');
    expect(sanitizeInvNumber('ИHB-000001')).toBe('И');
    expect(isInvNumber('ИHB-000001')).toBe(false);
    expect(invNumberError('ИНВ-000001')).toBeUndefined();
    expect(invNumberError('ИНВ-0040FFAD')).toBeTruthy();
  });

  // Серийный номер: допустимые символы, верхний регистр, обрезка краёв.
  test('серийный номер', () => {
    expect(isSerialNumber('SN-16K20-891')).toBe(true);
    expect(isSerialNumber('A.B/C-01')).toBe(true);
    expect(isSerialNumber('SN 16K20')).toBe(false);
    expect(isSerialNumber('КИРИЛЛИЦА')).toBe(false);
    expect(sanitizeSerialNumber(' sn-16k20-891 ')).toBe('SN-16K20-891');
    expect(sanitizeSerialNumber('.SN-01')).toBe('SN-01');
    expect(serialNumberError('SN-16K20-891')).toBeUndefined();
  });

  // Код справочника: длина, верхний регистр, один дефис, один алфавит.
  test('код справочника', () => {
    expect(isCode('IT')).toBe(true);
    expect(isCode('IT-OPS')).toBe(true);
    expect(isCode('ИТ-ОПС')).toBe(true);
    expect(isCode('A')).toBe(false);
    expect(isCode('-AB')).toBe(false);
    expect(isCode('A-B-C')).toBe(false);
    expect(sanitizeCode(' it-ops ')).toBe('IT-OPS');
    expect(sanitizeCode('a--b')).toBe('A-B');
    expect(sanitizeCode('ИHB')).toBe('И');
    expect(isCode('ИHB')).toBe(false);
    expect(codeError('IT-OPS')).toBeUndefined();
  });

  // Номер заказа и помещение: допустимые символы, маски и ошибки.
  test('номер заказа и помещение', () => {
    expect(isOrderNumber('ORD-2024-001')).toBe(true);
    expect(isOrderNumber('ORD/2024/001')).toBe(true);
    expect(isOrderNumber('ЗАКАЗ-1')).toBe(false);
    expect(isOrderNumber('--')).toBe(false);
    expect(isOrderNumber('AB')).toBe(false);
    expect(sanitizeOrderNumber(' ord-2024-001 ')).toBe('ORD-2024-001');
    expect(sanitizeOrderNumber(' заказ 1 ')).toBe('1');
    expect(sanitizeOrderNumber('--ORD--2024--')).toBe('ORD-2024-');
    expect(orderNumberError('ORD-2024-001')).toBeUndefined();
    expect(orderNumberError('ЗАКАЗ-1')).toBeDefined();

    expect(isRoom('12')).toBe(true);
    expect(isRoom('12А')).toBe(true);
    expect(isRoom('301-А')).toBe(true);
    expect(isRoom('2/15')).toBe(true);
    expect(isRoom('Каб. 5')).toBe(true);
    expect(isRoom('/2')).toBe(false);
    expect(sanitizeRoom(' 12а ')).toBe('12А ');
    expect(sanitizeRoom(' каб. 5 ').trim()).toBe('КАБ. 5');
    expect(roomError('12А')).toBeUndefined();
  });

  // Телефон: проверка, приведение к +7 и сообщения об ошибке.
  test('телефон', () => {
    expect(isPhone('+7 (495) 123-45-67')).toBe(true);
    expect(isPhone('8 (495) 123-45-67')).toBe(true);
    expect(isPhone('4951234567')).toBe(true);
    expect(isPhone('123')).toBe(false);
    expect(formatPhone('8 (495) 123-45-67')).toBe('+7 (495) 123-45-67');
    expect(formatPhone('4951234567')).toBe('+7 (495) 123-45-67');
    expect(formatPhone('')).toBe('');
    expect(phoneError('8 (495) 123-45-67')).toBeUndefined();
    expect(phoneError('123')).toBeTruthy();
  });

  // Email: формат, нормализация и сообщения об ошибке.
  test('email', () => {
    expect(isEmail('sales@promsnab.ru')).toBe(true);
    expect(isEmail('info@labservice.spb.ru')).toBe(true);
    expect(isEmail('нет-собаки')).toBe(false);
    expect(sanitizeEmail('  Sales@Promsnab.RU ')).toBe('sales@promsnab.ru');
    expect(sanitizeEmail('a@@b.ru')).toBe('a@b.ru');
    expect(sanitizeEmail('sales @promsnab.ru')).toBe('sales@promsnab.ru');
    expect(emailError('sales@promsnab.ru')).toBeUndefined();
    expect(emailError('sales@')).toBeTruthy();
  });

  // ИНН: 10/12 цифр и контрольная сумма ФНС.
  test('ИНН с контрольной суммой', () => {
    expect(isInn('7701123451')).toBe(true);
    expect(isInn('7812987658')).toBe(true);
    expect(isInn('500100732259')).toBe(true);
    expect(isInn('7701123456')).toBe(false);
    expect(isInn('770112345')).toBe(false);
    expect(innError('7701123451')).toBeUndefined();
    expect(innError('7701123456')).toBeTruthy();
  });

  // Деньги: неотрицательное число до 2 знаков и лимит 1 000 000 000 000.
  test('деньги', () => {
    expect(isMoney('0')).toBe(true);
    expect(isMoney('1234.56')).toBe(true);
    expect(isMoney('1000000000000')).toBe(true);
    expect(isMoney('1000000000001')).toBe(false);
    expect(isMoney('1234,56')).toBe(false);
    expect(isMoney('-5')).toBe(false);
    expect(isMoney('12.345')).toBe(false);
    expect(sanitizeMoney(' 1 234,567 ')).toBe('1234.56');
    expect(sanitizeMoney('10000000000001')).toBe('1000000000000');
    expect(sanitizeMoney('abc')).toBe('');
    expect(sanitizeMoney('.5')).toBe('0.5');
    expect(moneyError('1234.56')).toBeUndefined();
    expect(moneyError('12.345')).toBeTruthy();
    expect(moneyFromString('1234,56')).toBe(1234.56);
  });
});
