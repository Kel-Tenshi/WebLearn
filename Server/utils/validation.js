// Правила валидации сервера. Держать синхронизированными с
// client/src/utils/validation.ts: клиент фильтрует ввод для UX, сервер
// проверяет те же форматы как источник истины.

const INV_NUMBER_CYR = /^[А-ЯЁ]{2,6}-\d{4,8}(?:-[А-ЯЁ0-9]{1,6})?$/;
const INV_NUMBER_LAT = /^[A-Z]{2,6}-\d{4,8}(?:-[A-Z0-9]{1,6})?$/;
const SERIAL_NUMBER = /^[A-Z0-9][A-Z0-9./-]{2,39}$/;
const CODE_CYR = /^[А-ЯЁ0-9]+(?:-[А-ЯЁ0-9]+)?$/;
const CODE_LAT = /^[A-Z0-9]+(?:-[A-Z0-9]+)?$/;
const ORDER_NUMBER = /^[A-Z0-9][A-Z0-9/-]{1,28}[A-Z0-9]$/;
const PERSON = /^[A-ZА-ЯЁ][A-ZА-ЯЁ .-]*[A-ZА-ЯЁ.]$/i;
const ROOM_CYR = /^[А-ЯЁ0-9](?:[А-ЯЁ0-9 .\/-]{0,8}[А-ЯЁ0-9])?$/;
const ROOM_LAT = /^[A-Z0-9](?:[A-Z0-9 .\/-]{0,8}[A-Z0-9])?$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MONEY = /^\d{1,13}(?:\.\d{1,2})?$/;
const FREE_TEXT_ALLOWED = /[^A-Za-zА-Яа-яЁё0-9 .,;:!?()«»"'—–\-+/№%°]/;
const FREE_TEXT_LOGIN_ALLOWED = /[^A-Za-zА-Яа-яЁё0-9 .,;:!?()«»"'—–\-+/№%°_.@]/;
const REPEATED_PUNCTUATION = /([!?—–-])\1{2,}|([,;:])\1{2,}/;

function text(value) {
  return String(value === undefined || value === null ? '' : value);
}

function normalizeText(value) {
  return text(value)
    .replace(/[\u0000-\u001F\u007F\u00A0]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function checkPattern(value, cyrillic, latin) {
  const trimmed = normalizeText(value);
  return cyrillic.test(trimmed) || latin.test(trimmed);
}

function normalizeUpper(value) {
  return normalizeText(value).toUpperCase();
}

function hasMixedAlphabets(value) {
  return /[А-ЯЁ]/i.test(value) && /[A-Z]/i.test(value);
}

function isInvNumber(value) {
  return checkPattern(value, INV_NUMBER_CYR, INV_NUMBER_LAT);
}

function isSerialNumber(value) {
  return SERIAL_NUMBER.test(normalizeUpper(value));
}

function isCode(value) {
  const normalized = normalizeUpper(value);
  return (
    normalized.length >= 2 &&
    normalized.length <= 10 &&
    (CODE_CYR.test(normalized) || CODE_LAT.test(normalized))
  );
}

function isOrderNumber(value) {
  const normalized = normalizeUpper(value);
  return normalized.length >= 3 && ORDER_NUMBER.test(normalized);
}

function isPerson(value) {
  const normalized = normalizeText(value);
  return (
    normalized.length >= 2 &&
    normalized.length <= 120 &&
    PERSON.test(normalized) &&
    !hasMixedAlphabets(normalized)
  );
}

function isRoom(value) {
  const normalized = normalizeUpper(value);
  return normalized.length >= 1 && (ROOM_CYR.test(normalized) || ROOM_LAT.test(normalized));
}

function phoneDigits(value) {
  let digits = text(value).replace(/\D/g, '');
  if (digits.length === 11 && (digits[0] === '8' || digits[0] === '7')) {
    digits = `7${digits.slice(1)}`;
  }
  if (digits.length === 10) digits = `7${digits}`;
  return digits;
}

function isPhone(value) {
  const digits = phoneDigits(value);
  return digits.length === 11 && digits[0] === '7';
}

function normalizePhone(value) {
  const digits = phoneDigits(value);
  if (digits.length !== 11 || digits[0] !== '7') return normalizeText(value);
  return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`;
}

function isEmail(value) {
  return EMAIL.test(normalizeText(value).toLowerCase());
}

function normalizeEmail(value) {
  return normalizeText(value).toLowerCase();
}

function isInn(value) {
  const trimmed = normalizeText(value);
  if (!/^\d{10}$|^\d{12}$/.test(trimmed)) return false;

  const digits = trimmed.split('').map(Number);
  const checksum = (weights, position) => {
    const sum = weights.reduce((acc, weight, index) => acc + weight * digits[index], 0);
    return (sum % 11) % 10 === digits[position];
  };

  if (digits.length === 10) {
    return checksum([2, 4, 10, 3, 5, 9, 4, 6, 8], 9);
  }
  return (
    checksum([7, 2, 4, 10, 3, 5, 9, 4, 6, 8], 10) &&
    checksum([3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8], 11)
  );
}

function isMoneyValue(value) {
  if (value === undefined || value === null || value === '') return true;
  const normalized = text(value).trim().replace(',', '.');
  if (!MONEY.test(normalized)) return false;
  const number = Number(normalized);
  return Number.isFinite(number) && number >= 0 && number <= 1e12;
}

function isFreeText(value, { min = 0, max = Infinity, allowLogin = false } = {}) {
  const normalized = normalizeText(value);
  if (normalized.length < min || normalized.length > max) return false;
  if ((allowLogin ? FREE_TEXT_LOGIN_ALLOWED : FREE_TEXT_ALLOWED).test(normalized)) return false;
  return !REPEATED_PUNCTUATION.test(normalized);
}

module.exports = {
  hasMixedAlphabets,
  isCode,
  isEmail,
  isFreeText,
  isInn,
  isInvNumber,
  isMoneyValue,
  isOrderNumber,
  isPerson,
  isPhone,
  isRoom,
  isSerialNumber,
  normalizeEmail,
  normalizeInvNumber: normalizeUpper,
  normalizeOrderNumber: normalizeUpper,
  normalizePhone,
  normalizeText,
  normalizeUpper,
};
