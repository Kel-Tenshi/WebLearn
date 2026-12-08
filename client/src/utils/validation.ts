// Функции валидации и нормализации полей, чтобы формы не повторяли одни и те же
// проверки. Структурированные поля сначала фильтруются на вводе, затем
// проверяются по формату на blur/submit.

export type FieldError = string | undefined;
export type FormErrors = Record<string, string>;

export function requiredText(value: string, message = 'Заполните поле'): FieldError {
  return value.trim() ? undefined : message;
}

export function minTextLength(
  value: string,
  min: number,
  message: string
): FieldError {
  return value.trim().length >= min ? undefined : message;
}

export function maxTextLength(
  value: string,
  max: number,
  message: string
): FieldError {
  return value.trim().length <= max ? undefined : message;
}

export function nonNegativeNumber(
  value: number,
  message = 'Значение не может быть меньше 0'
): FieldError {
  return Number.isFinite(value) && value >= 0 ? undefined : message;
}

export function collect(errors: Record<string, FieldError>): FormErrors {
  return Object.entries(errors).reduce<FormErrors>((acc, [field, error]) => {
    if (error) acc[field] = error;
    return acc;
  }, {});
}

// ---------------------------------------------------------------------------
// Общие помощники

const MIXED_ALPHABETS_MESSAGE = 'Смешивать кириллицу и латиницу нельзя';

/** Есть ли в строке буквы обоих алфавитов одновременно. */
export function hasMixedAlphabets(value: string): boolean {
  return /[А-ЯЁ]/i.test(value) && /[A-Z]/i.test(value);
}

/** Убирает недопустимые символы из свободного текста. */
export function sanitizeFreeText(value: string): string {
  return cleanFreeText(value, /[^A-Za-zА-Яа-яЁё0-9 .,;:!?()«»"'—–\-+/№%°]/g);
}

/** Свободный текст для служебных полей: дополнительно . _ @ (логины). */
export function sanitizeServiceText(value: string): string {
  return cleanFreeText(value, /[^A-Za-zА-Яа-яЁё0-9 .,;:!?()«»"'—–\-+/№%°_@]/g);
}

/** ФИО: только буквы одного алфавита, пробел, дефис и точка. */
const PERSON = /^[A-ZА-ЯЁ][A-ZА-ЯЁ .-]*[A-ZА-ЯЁ.]$/i;

export function sanitizePerson(value: string): string {
  let out = '';
  let alphabet: 'cyr' | 'lat' | null = null;

  for (const raw of value) {
    if (out.length >= 120) break;
    const isCyr = /[А-ЯЁа-яё]/.test(raw);
    const isLat = /[A-Za-z]/.test(raw);

    if (isCyr || isLat) {
      if (alphabet === null) alphabet = isCyr ? 'cyr' : 'lat';
      if ((isCyr && alphabet !== 'cyr') || (isLat && alphabet !== 'lat')) continue;
      out += raw;
      continue;
    }

    if (!out) continue;

    if (raw === ' ') {
      if (!out.endsWith(' ')) out += ' ';
      continue;
    }
    if (raw === '-') {
      if (!out.endsWith('-')) out += '-';
      continue;
    }
    if (raw === '.') {
      if (!out.endsWith('.')) out += '.';
    }
  }

  return out;
}

export function isPerson(value: string): boolean {
  const trimmed = value.trim();
  return (
    trimmed.length >= 2 &&
    trimmed.length <= 120 &&
    PERSON.test(trimmed) &&
    !hasMixedAlphabets(trimmed)
  );
}

export function personError(value: string, label = 'ФИО'): FieldError {
  return isPerson(value)
    ? undefined
    : `${label}: 2–120 букв одного алфавита, пробел, дефис, точка`;
}

function cleanFreeText(value: string, disallowed: RegExp): string {
  return value
    .replace(/[\u0000-\u001F\u007F\u00A0]/g, ' ')
    .replace(disallowed, '')
    .replace(/\s+/g, ' ')
    .replace(/^\s+/, '')
    .replace(/([!?—–-])\1{2,}/g, '$1')
    .replace(/([,;:])\1{2,}/g, '$1');
}

// ---------------------------------------------------------------------------
// Инвентарный номер: 2–6 букв (один алфавит) - 4–8 цифр [- 1–6 букв/цифр]

const INV_NUMBER_CYR = /^[А-ЯЁ]{2,6}-\d{4,8}(?:-[А-ЯЁ0-9]{1,6})?$/;
const INV_NUMBER_LAT = /^[A-Z]{2,6}-\d{4,8}(?:-[A-Z0-9]{1,6})?$/;

export function sanitizeInvNumber(value: string): string {
  let out = '';
  let state: 'letters' | 'digits' | 'tail' = 'letters';
  let alphabet: 'cyr' | 'lat' | null = null;
  let letters = 0;
  let digits = 0;
  let tail = 0;

  for (const raw of value.toUpperCase()) {
    if (out.length >= 22) break;
    const isCyr = /[А-ЯЁ]/.test(raw);
    const isLat = /[A-Z]/.test(raw);
    const isDigit = /\d/.test(raw);

    if (state === 'letters') {
      if (isCyr || isLat) {
        if (alphabet === null) alphabet = isCyr ? 'cyr' : 'lat';
        if ((isCyr && alphabet !== 'cyr') || (isLat && alphabet !== 'lat')) continue;
        if (letters >= 6) continue;
        out += raw;
        letters += 1;
      } else if (raw === '-' && letters >= 2) {
        out += '-';
        state = 'digits';
      }
      continue;
    }

    if (state === 'digits') {
      if (isDigit) {
        if (digits >= 8) continue;
        out += raw;
        digits += 1;
      } else if (raw === '-' && digits >= 4) {
        out += '-';
        state = 'tail';
      }
      continue;
    }

    if (
      isDigit ||
      (alphabet === 'cyr' && isCyr) ||
      (alphabet === 'lat' && isLat)
    ) {
      if (tail >= 6) continue;
      out += raw;
      tail += 1;
    }
  }

  return out;
}

export function isInvNumber(value: string): boolean {
  const trimmed = value.trim();
  return INV_NUMBER_CYR.test(trimmed) || INV_NUMBER_LAT.test(trimmed);
}

export function invNumberError(value: string): FieldError {
  return isInvNumber(value)
    ? undefined
    : 'Формат: ИНВ-000001 (2–6 букв, дефис, 4–8 цифр, при необходимости -А)';
}

// ---------------------------------------------------------------------------
// Серийный номер: латиница, цифры, - . /

const SERIAL_NUMBER = /^[A-Z0-9][A-Z0-9./-]{2,39}$/;

export function sanitizeSerialNumber(value: string): string {
  let out = '';
  for (const raw of value.toUpperCase()) {
    if (out.length >= 40) break;
    if (!/[A-Z0-9./-]/.test(raw)) continue;
    if (!out && !/[A-Z0-9]/.test(raw)) continue;
    out += raw;
  }
  return out;
}

export function isSerialNumber(value: string): boolean {
  return SERIAL_NUMBER.test(value.trim());
}

export function serialNumberError(value: string): FieldError {
  return isSerialNumber(value)
    ? undefined
    : '3–40 символов: латиница, цифры и - . /';
}

// ---------------------------------------------------------------------------
// Коды справочников: 2–10 символов, один дефис, один алфавит

const CODE_CYR = /^[А-ЯЁ0-9]+(?:-[А-ЯЁ0-9]+)?$/;
const CODE_LAT = /^[A-Z0-9]+(?:-[A-Z0-9]+)?$/;

export function sanitizeCode(value: string): string {
  let out = '';
  let alphabet: 'cyr' | 'lat' | null = null;
  let hasHyphen = false;

  for (const raw of value.toUpperCase()) {
    if (out.length >= 10) break;
    if (raw === '-') {
      if (!out || hasHyphen) continue;
      hasHyphen = true;
      out += '-';
      continue;
    }

    const isCyr = /[А-ЯЁ]/.test(raw);
    const isLat = /[A-Z]/.test(raw);
    if (isCyr || isLat) {
      if (alphabet === null) alphabet = isCyr ? 'cyr' : 'lat';
      if ((isCyr && alphabet !== 'cyr') || (isLat && alphabet !== 'lat')) continue;
      out += raw;
      continue;
    }

    if (/\d/.test(raw)) out += raw;
  }

  return out;
}

export function isCode(value: string): boolean {
  const trimmed = value.trim();
  return (
    trimmed.length >= 2 &&
    trimmed.length <= 10 &&
    (CODE_CYR.test(trimmed) || CODE_LAT.test(trimmed))
  );
}

export function codeError(value: string): FieldError {
  return isCode(value)
    ? undefined
    : '2–10 символов: буквы одного алфавита, цифры и один дефис';
}

// ---------------------------------------------------------------------------
// Номер заказа: 3–30, латиница, цифры, - /

const ORDER_NUMBER = /^[A-Z0-9][A-Z0-9/-]{1,28}[A-Z0-9]$/;

export function sanitizeOrderNumber(value: string): string {
  let out = '';
  for (const raw of value.toUpperCase()) {
    if (out.length >= 30) break;
    if (!/[A-Z0-9/-]/.test(raw)) continue;
    if (!out && !/[A-Z0-9]/.test(raw)) continue;
    if ((raw === '-' && out.endsWith('-')) || (raw === '/' && out.endsWith('/'))) continue;
    out += raw;
  }
  return out;
}

export function isOrderNumber(value: string): boolean {
  return ORDER_NUMBER.test(value.trim());
}

export function orderNumberError(value: string): FieldError {
  return isOrderNumber(value)
    ? undefined
    : '3–30 символов: латиница, цифры, - /';
}

// ---------------------------------------------------------------------------
// Помещение: 1–10, буквы одного алфавита, цифры, пробел, . - /

const ROOM_CYR = /^[А-ЯЁ0-9](?:[А-ЯЁ0-9 .\/-]{0,8}[А-ЯЁ0-9])?$/;
const ROOM_LAT = /^[A-Z0-9](?:[A-Z0-9 .\/-]{0,8}[A-Z0-9])?$/;

export function sanitizeRoom(value: string): string {
  let out = '';
  let alphabet: 'cyr' | 'lat' | null = null;

  for (const raw of value.toUpperCase()) {
    if (out.length >= 10) break;
    const isCyr = /[А-ЯЁ]/.test(raw);
    const isLat = /[A-Z]/.test(raw);
    const isDigit = /\d/.test(raw);

    if (!out) {
      if (!(isCyr || isLat || isDigit)) continue;
    }

    if (isCyr || isLat) {
      if (alphabet === null) alphabet = isCyr ? 'cyr' : 'lat';
      if ((isCyr && alphabet !== 'cyr') || (isLat && alphabet !== 'lat')) continue;
      out += raw;
      continue;
    }

    if (isDigit) {
      out += raw;
      continue;
    }

    if (/[ ./ -]/.test(raw)) {
      if (raw === ' ' && out.endsWith(' ')) continue;
      if ((raw === '-' && out.endsWith('-')) || (raw === '/' && out.endsWith('/'))) continue;
      out += raw;
    }
  }

  return out;
}

export function isRoom(value: string): boolean {
  const trimmed = value.trim().toUpperCase();
  return ROOM_CYR.test(trimmed) || ROOM_LAT.test(trimmed);
}

export function roomError(value: string): FieldError {
  return isRoom(value)
    ? undefined
    : '1–10 символов: буквы одного алфавита, цифры, пробел, . - /';
}

// ---------------------------------------------------------------------------
// Телефон: +7 (XXX) XXX-XX-XX

/** Цифры телефона, приведённые к виду 7XXXXXXXXXX. */
export function phoneDigits(value: string): string {
  let digits = value.replace(/\D/g, '');
  if (digits.length === 11 && (digits[0] === '8' || digits[0] === '7')) {
    digits = `7${digits.slice(1)}`;
  }
  if (digits.length === 10) digits = `7${digits}`;
  return digits;
}

export function formatPhone(value: string): string {
  let digits = phoneDigits(value).slice(0, 11);
  if (!digits) return '';
  if (digits[0] !== '7') digits = `7${digits.slice(0, 10)}`;

  const rest = digits.slice(1);
  let result = '+7';
  if (rest.length > 0) result += ` (${rest.slice(0, 3)}`;
  if (rest.length >= 3) result += ')';
  if (rest.length > 3) result += ` ${rest.slice(3, 6)}`;
  if (rest.length > 6) result += `-${rest.slice(6, 8)}`;
  if (rest.length > 8) result += `-${rest.slice(8, 10)}`;
  return result;
}

export function isPhone(value: string): boolean {
  const digits = phoneDigits(value);
  return digits.length === 11 && digits[0] === '7';
}

/** Промежуточный фильтр ввода телефона до применения маски. */
export function sanitizePhoneInput(value: string): string {
  return value.replace(/[^\d+() -]/g, '').slice(0, 18);
}

export function phoneError(value: string): FieldError {
  return isPhone(value)
    ? undefined
    : 'Телефон в формате +7 (XXX) XXX-XX-XX';
}

// ---------------------------------------------------------------------------
// Email

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function sanitizeEmail(value: string): string {
  let out = '';
  let hasAt = false;

  for (const raw of value.toLowerCase()) {
    if (out.length >= 254) break;
    if (raw === '@') {
      if (hasAt) continue;
      hasAt = true;
      out += raw;
      continue;
    }
    if (hasAt) {
      if (/[a-z0-9.-]/.test(raw)) out += raw;
      continue;
    }
    if (/[a-z0-9._%+-]/.test(raw)) out += raw;
  }

  return out;
}

export function isEmail(value: string): boolean {
  return EMAIL.test(value.trim());
}

export function emailError(value: string): FieldError {
  return isEmail(value) ? undefined : 'Укажите корректный email';
}

// ---------------------------------------------------------------------------
// ИНН: 10 или 12 цифр + контрольная сумма ФНС

function innChecksum(digits: number[], weights: number[], position: number): boolean {
  const sum = weights.reduce((acc, weight, index) => acc + weight * digits[index], 0);
  return (sum % 11) % 10 === digits[position];
}

export function sanitizeInn(value: string): string {
  return value.replace(/\D/g, '').slice(0, 12);
}

export function isInn(value: string): boolean {
  const trimmed = value.trim();
  if (!/^\d{10}$|^\d{12}$/.test(trimmed)) return false;  const digits = trimmed.split('').map(Number);
  if (digits.length === 10) {
    return innChecksum(digits, [2, 4, 10, 3, 5, 9, 4, 6, 8], 9);
  }
  return (
    innChecksum(digits, [7, 2, 4, 10, 3, 5, 9, 4, 6, 8], 10) &&
    innChecksum(digits, [3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8], 11)
  );
}

export function innError(value: string): FieldError {
  return isInn(value)
    ? undefined
    : 'ИНН: 10 или 12 цифр с корректной контрольной суммой';
}

// ---------------------------------------------------------------------------
// Деньги: неотрицательное число, до 2 знаков после запятой

const MONEY = /^\d{1,13}(?:\.\d{1,2})?$/;
const MONEY_LIMIT = 1e12;

export function sanitizeMoney(value: string): string {
  const normalized = value.replace(/,/g, '.').replace(/[^\d.]/g, '');
  const dot = normalized.indexOf('.');
  const withoutExtraDots =
    dot === -1
      ? normalized
      : normalized.slice(0, dot + 1) + normalized.slice(dot + 1).replace(/\./g, '');

  const [integerPart = '', fractionPart] = withoutExtraDots.split('.');
  const integer = integerPart.replace(/^0+(?=\d)/, '').slice(0, 13);
  if (fractionPart === undefined) return integer;
  return `${integer || '0'}.${fractionPart.slice(0, 2)}`;
}

export function isMoney(value: string): boolean {
  const trimmed = value.trim();
  return MONEY.test(trimmed) && Number(trimmed) <= MONEY_LIMIT;
}

export function moneyError(value: string): FieldError {
  if (!value.trim()) return undefined;
  return isMoney(value)
    ? undefined
    : 'Сумма: неотрицательное число, не больше 2 знаков после запятой';
}

export function moneyFromString(value: string): number {
  return Number(value.replace(',', '.')) || 0;
}

export { MIXED_ALPHABETS_MESSAGE };
